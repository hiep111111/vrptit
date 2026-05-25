import crypto from 'crypto';
import { prisma } from '../lib/prisma';

// ─── VNPay helpers ────────────────────────────────────────────────────────────

const VNPAY_URL      = 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html';
const VNPAY_TMN_CODE = process.env.VNPAY_TMN_CODE ?? 'SANDBOX';
const VNPAY_HASH_KEY = process.env.VNPAY_HASH_SECRET ?? 'sandboxhashsecret';
const VNPAY_RETURN_URL = (process.env.CLIENT_URL ?? 'http://localhost:5173') + '/payment/return';

function dateStr(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    d.getFullYear().toString() +
    pad(d.getMonth() + 1) +
    pad(d.getDate()) +
    pad(d.getHours()) +
    pad(d.getMinutes()) +
    pad(d.getSeconds())
  );
}

export function buildVNPayUrl(orderId: string, amount: number, ipAddr: string, orderInfo: string): string {
  const params: Record<string, string> = {
    vnp_Version:    '2.1.0',
    vnp_Command:    'pay',
    vnp_TmnCode:    VNPAY_TMN_CODE,
    vnp_Amount:     String(Math.round(amount) * 100),
    vnp_CurrCode:   'VND',
    vnp_TxnRef:     orderId,
    vnp_OrderInfo:  orderInfo,
    vnp_OrderType:  'other',
    vnp_Locale:     'vn',
    vnp_ReturnUrl:  VNPAY_RETURN_URL,
    vnp_IpAddr:     ipAddr,
    vnp_CreateDate: dateStr(new Date()),
  };

  const sorted = Object.keys(params)
    .sort()
    .map(k => `${k}=${encodeURIComponent(params[k]).replace(/%20/g, '+')}`)
    .join('&');

  const hmac = crypto.createHmac('sha512', VNPAY_HASH_KEY).update(sorted).digest('hex');
  return `${VNPAY_URL}?${sorted}&vnp_SecureHash=${hmac}`;
}

export function verifyVNPayReturn(query: Record<string, string>): boolean {
  const secureHash = query['vnp_SecureHash'];
  if (!secureHash) return false;

  const sorted = Object.keys(query)
    .filter(k => k !== 'vnp_SecureHash' && k !== 'vnp_SecureHashType')
    .sort()
    .map(k => `${k}=${encodeURIComponent(query[k]).replace(/%20/g, '+')}`)
    .join('&');

  const hmac = crypto.createHmac('sha512', VNPAY_HASH_KEY).update(sorted).digest('hex');
  return hmac === secureHash;
}

// ─── Order service ────────────────────────────────────────────────────────────

export interface CreateOrderInput {
  addressId?: string;
  shippingAddress: {
    fullName: string;
    phone: string;
    addressLine: string;
    ward?: string;
    district: string;
    city: string;
  };
  paymentMethod: 'vnpay' | 'momo' | 'cod' | 'bank_transfer';
  couponCode?: string;
  note?: string;
  items: Array<{ productId: string; variantId?: string; quantity: number }>;
}

export async function createOrder(userId: string, input: CreateOrderInput) {
  // Validate & price items from DB
  const productIds = input.items.map(i => i.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, status: 'active' },
    include: { variants: true, seller: { select: { id: true } } },
  });

  if (products.length !== productIds.length) {
    const err = new Error('Một số sản phẩm không tồn tại hoặc đã ngừng bán.') as Error & { code: string; status: number };
    err.code = 'PRODUCT_UNAVAILABLE'; err.status = 400; throw err;
  }

  const productMap = new Map(products.map(p => [p.id, p]));
  let totalAmount = 0;

  const orderItemData = input.items.map(i => {
    const product = productMap.get(i.productId)!;
    const variant  = i.variantId ? product.variants.find(v => v.id === i.variantId) : undefined;
    const basePrice = Number(product.salePrice ?? product.price);
    const unitPrice = basePrice + Number(variant?.priceDelta ?? 0);
    const subtotal  = unitPrice * i.quantity;
    totalAmount += subtotal;

    return {
      productId:  i.productId,
      variantId:  i.variantId ?? null,
      sellerId:   product.seller.id,
      quantity:   i.quantity,
      unitPrice,
      subtotal,
    };
  });

  // Coupon
  let discountAmount = 0;
  let couponId: string | undefined;

  if (input.couponCode) {
    const coupon = await prisma.coupon.findUnique({
      where: { code: input.couponCode.toUpperCase() },
    });
    if (coupon && coupon.isActive &&
        (!coupon.expiresAt || coupon.expiresAt > new Date()) &&
        (!coupon.maxUses || coupon.usedCount < coupon.maxUses) &&
        (!coupon.minOrderAmount || totalAmount >= Number(coupon.minOrderAmount))) {

      const alreadyUsed = await prisma.couponUser.findUnique({
        where: { couponId_userId: { couponId: coupon.id, userId } },
      });

      if (!alreadyUsed) {
        if (coupon.type === 'percentage') {
          discountAmount = totalAmount * (Number(coupon.value) / 100);
        } else {
          discountAmount = Number(coupon.value);
        }
        couponId = coupon.id;
      }
    }
  }

  const finalAmount = Math.max(0, totalAmount - discountAmount);

  const order = await prisma.order.create({
    data: {
      userId,
      addressId:       input.addressId ?? null,
      totalAmount:     finalAmount,
      shippingAmount:  0,
      discountAmount,
      couponCode:      input.couponCode?.toUpperCase() ?? null,
      paymentMethod:   input.paymentMethod,
      paymentStatus:   'unpaid',
      status:          'pending',
      shippingAddress: input.shippingAddress,
      note:            input.note ?? null,
      items: { create: orderItemData },
    },
    include: {
      items: {
        include: {
          product: { select: { name: true, slug: true, images: { where: { isPrimary: true } } } },
          variant: { select: { colorName: true, colorHex: true } },
        },
      },
    },
  });

  // Update coupon usage separately (after order ID is known)
  if (couponId) {
    await prisma.$transaction([
      prisma.coupon.update({ where: { id: couponId }, data: { usedCount: { increment: 1 } } }),
      prisma.couponUser.upsert({
        where: { couponId_userId: { couponId, userId } },
        create: { couponId, userId, orderId: order.id },
        update: { orderId: order.id },
      }),
    ]);
  }

  return order;
}

export async function getMyOrders(userId: string) {
  return prisma.order.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    include: {
      items: {
        take: 1,
        include: {
          product: { select: { name: true, images: { where: { isPrimary: true } } } },
        },
      },
    },
  });
}

export async function getOrderById(id: string, userId: string) {
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: {
        include: {
          product: {
            select: { name: true, slug: true, images: { where: { isPrimary: true } } },
          },
          variant: { select: { colorName: true, colorHex: true } },
        },
      },
      address: true,
    },
  });

  if (!order) {
    const err = new Error('Đơn hàng không tồn tại.') as Error & { code: string; status: number };
    err.code = 'NOT_FOUND'; err.status = 404; throw err;
  }

  if (order.userId !== userId) {
    const err = new Error('Không có quyền xem đơn hàng này.') as Error & { code: string; status: number };
    err.code = 'FORBIDDEN'; err.status = 403; throw err;
  }

  return order;
}

export async function cancelOrder(id: string, userId: string) {
  const order = await prisma.order.findUnique({ where: { id } });

  if (!order) {
    const err = new Error('Đơn hàng không tồn tại.') as Error & { code: string; status: number };
    err.code = 'NOT_FOUND'; err.status = 404; throw err;
  }
  if (order.userId !== userId) {
    const err = new Error('Không có quyền huỷ đơn hàng này.') as Error & { code: string; status: number };
    err.code = 'FORBIDDEN'; err.status = 403; throw err;
  }
  if (order.status !== 'pending') {
    const err = new Error('Chỉ có thể huỷ đơn hàng ở trạng thái "Chờ xác nhận".') as Error & { code: string; status: number };
    err.code = 'CANNOT_CANCEL'; err.status = 400; throw err;
  }

  return prisma.order.update({
    where: { id },
    data: { status: 'cancelled' },
  });
}

export async function confirmVNPayPayment(orderId: string) {
  return prisma.order.update({
    where: { id: orderId },
    data: { paymentStatus: 'paid', status: 'confirmed' },
  });
}
