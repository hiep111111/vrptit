"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildVNPayUrl = buildVNPayUrl;
exports.verifyVNPayReturn = verifyVNPayReturn;
exports.createOrder = createOrder;
exports.getMyOrders = getMyOrders;
exports.getOrderById = getOrderById;
exports.cancelOrder = cancelOrder;
exports.confirmVNPayPayment = confirmVNPayPayment;
const crypto_1 = __importDefault(require("crypto"));
const prisma_1 = require("../lib/prisma");
// ─── VNPay helpers ────────────────────────────────────────────────────────────
const VNPAY_URL = 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html';
const VNPAY_TMN_CODE = process.env.VNPAY_TMN_CODE ?? 'SANDBOX';
const VNPAY_HASH_KEY = process.env.VNPAY_HASH_SECRET ?? 'sandboxhashsecret';
const VNPAY_RETURN_URL = (process.env.CLIENT_URL ?? 'http://localhost:5173') + '/payment/return';
function dateStr(d) {
    const pad = (n) => String(n).padStart(2, '0');
    return (d.getFullYear().toString() +
        pad(d.getMonth() + 1) +
        pad(d.getDate()) +
        pad(d.getHours()) +
        pad(d.getMinutes()) +
        pad(d.getSeconds()));
}
function buildVNPayUrl(orderId, amount, ipAddr, orderInfo) {
    const params = {
        vnp_Version: '2.1.0',
        vnp_Command: 'pay',
        vnp_TmnCode: VNPAY_TMN_CODE,
        vnp_Amount: String(Math.round(amount) * 100),
        vnp_CurrCode: 'VND',
        vnp_TxnRef: orderId,
        vnp_OrderInfo: orderInfo,
        vnp_OrderType: 'other',
        vnp_Locale: 'vn',
        vnp_ReturnUrl: VNPAY_RETURN_URL,
        vnp_IpAddr: ipAddr,
        vnp_CreateDate: dateStr(new Date()),
    };
    const sorted = Object.keys(params)
        .sort()
        .map(k => `${k}=${encodeURIComponent(params[k]).replace(/%20/g, '+')}`)
        .join('&');
    const hmac = crypto_1.default.createHmac('sha512', VNPAY_HASH_KEY).update(sorted).digest('hex');
    return `${VNPAY_URL}?${sorted}&vnp_SecureHash=${hmac}`;
}
function verifyVNPayReturn(query) {
    const secureHash = query['vnp_SecureHash'];
    if (!secureHash)
        return false;
    const sorted = Object.keys(query)
        .filter(k => k !== 'vnp_SecureHash' && k !== 'vnp_SecureHashType')
        .sort()
        .map(k => `${k}=${encodeURIComponent(query[k]).replace(/%20/g, '+')}`)
        .join('&');
    const hmac = crypto_1.default.createHmac('sha512', VNPAY_HASH_KEY).update(sorted).digest('hex');
    return hmac === secureHash;
}
async function createOrder(userId, input) {
    // Validate & price items from DB
    const productIds = input.items.map(i => i.productId);
    const products = await prisma_1.prisma.product.findMany({
        where: { id: { in: productIds }, status: 'active' },
        include: { variants: true, seller: { select: { id: true } } },
    });
    if (products.length !== productIds.length) {
        const err = new Error('Một số sản phẩm không tồn tại hoặc đã ngừng bán.');
        err.code = 'PRODUCT_UNAVAILABLE';
        err.status = 400;
        throw err;
    }
    const productMap = new Map(products.map(p => [p.id, p]));
    let totalAmount = 0;
    const orderItemData = input.items.map(i => {
        const product = productMap.get(i.productId);
        const variant = i.variantId ? product.variants.find(v => v.id === i.variantId) : undefined;
        const basePrice = Number(product.salePrice ?? product.price);
        const unitPrice = basePrice + Number(variant?.priceDelta ?? 0);
        const subtotal = unitPrice * i.quantity;
        totalAmount += subtotal;
        return {
            productId: i.productId,
            variantId: i.variantId ?? null,
            sellerId: product.seller.id,
            quantity: i.quantity,
            unitPrice,
            subtotal,
        };
    });
    // Coupon
    let discountAmount = 0;
    let couponId;
    if (input.couponCode) {
        const coupon = await prisma_1.prisma.coupon.findUnique({
            where: { code: input.couponCode.toUpperCase() },
        });
        if (coupon && coupon.isActive &&
            (!coupon.expiresAt || coupon.expiresAt > new Date()) &&
            (!coupon.maxUses || coupon.usedCount < coupon.maxUses) &&
            (!coupon.minOrderAmount || totalAmount >= Number(coupon.minOrderAmount))) {
            const alreadyUsed = await prisma_1.prisma.couponUser.findUnique({
                where: { couponId_userId: { couponId: coupon.id, userId } },
            });
            if (!alreadyUsed) {
                if (coupon.type === 'percentage') {
                    discountAmount = totalAmount * (Number(coupon.value) / 100);
                }
                else {
                    discountAmount = Number(coupon.value);
                }
                couponId = coupon.id;
            }
        }
    }
    const finalAmount = Math.max(0, totalAmount - discountAmount);
    const order = await prisma_1.prisma.order.create({
        data: {
            userId,
            addressId: input.addressId ?? null,
            totalAmount: finalAmount,
            shippingAmount: 0,
            discountAmount,
            couponCode: input.couponCode?.toUpperCase() ?? null,
            paymentMethod: input.paymentMethod,
            paymentStatus: 'unpaid',
            status: 'pending',
            shippingAddress: input.shippingAddress,
            note: input.note ?? null,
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
        await prisma_1.prisma.$transaction([
            prisma_1.prisma.coupon.update({ where: { id: couponId }, data: { usedCount: { increment: 1 } } }),
            prisma_1.prisma.couponUser.upsert({
                where: { couponId_userId: { couponId, userId } },
                create: { couponId, userId, orderId: order.id },
                update: { orderId: order.id },
            }),
        ]);
    }
    return order;
}
async function getMyOrders(userId) {
    return prisma_1.prisma.order.findMany({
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
async function getOrderById(id, userId) {
    const order = await prisma_1.prisma.order.findUnique({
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
        const err = new Error('Đơn hàng không tồn tại.');
        err.code = 'NOT_FOUND';
        err.status = 404;
        throw err;
    }
    if (order.userId !== userId) {
        const err = new Error('Không có quyền xem đơn hàng này.');
        err.code = 'FORBIDDEN';
        err.status = 403;
        throw err;
    }
    return order;
}
async function cancelOrder(id, userId) {
    const order = await prisma_1.prisma.order.findUnique({ where: { id } });
    if (!order) {
        const err = new Error('Đơn hàng không tồn tại.');
        err.code = 'NOT_FOUND';
        err.status = 404;
        throw err;
    }
    if (order.userId !== userId) {
        const err = new Error('Không có quyền huỷ đơn hàng này.');
        err.code = 'FORBIDDEN';
        err.status = 403;
        throw err;
    }
    if (order.status !== 'pending') {
        const err = new Error('Chỉ có thể huỷ đơn hàng ở trạng thái "Chờ xác nhận".');
        err.code = 'CANNOT_CANCEL';
        err.status = 400;
        throw err;
    }
    return prisma_1.prisma.order.update({
        where: { id },
        data: { status: 'cancelled' },
    });
}
async function confirmVNPayPayment(orderId) {
    return prisma_1.prisma.order.update({
        where: { id: orderId },
        data: { paymentStatus: 'paid', status: 'confirmed' },
    });
}
//# sourceMappingURL=orders.service.js.map