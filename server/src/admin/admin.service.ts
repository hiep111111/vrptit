import { prisma } from '../lib/prisma';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function generateSlug(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[àáạảãâầấậẩẫăằắặẳẵ]/g, 'a')
    .replace(/[èéẹẻẽêềếệểễ]/g, 'e')
    .replace(/[ìíịỉĩ]/g, 'i')
    .replace(/[òóọỏõôồốộổỗơờớợởỡ]/g, 'o')
    .replace(/[ùúụủũưừứựửữ]/g, 'u')
    .replace(/[ỳýỵỷỹ]/g, 'y')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${slug}-${suffix}`;
}

// ─── Categories ───────────────────────────────────────────────────────────────

export async function getCategories() {
  return prisma.category.findMany({ orderBy: { name: 'asc' } });
}

// ─── Sellers ──────────────────────────────────────────────────────────────────

export async function getSellers(status?: string) {
  const where = status ? { status: status as any } : {};
  const sellers = await prisma.seller.findMany({
    where,
    include: {
      user: { select: { email: true, fullName: true } },
      _count: { select: { products: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return sellers.map(s => ({
    id: s.id,
    shopName: s.shopName,
    slug: s.slug,
    status: s.status,
    rating: Number(s.rating),
    productCount: s._count.products,
    ownerEmail: s.user.email,
    ownerName: s.user.fullName,
    createdAt: s.createdAt.toISOString(),
  }));
}

export async function updateSellerStatus(id: string, status: 'active' | 'suspended' | 'pending') {
  return prisma.seller.update({ where: { id }, data: { status } });
}

// ─── Products ─────────────────────────────────────────────────────────────────

export async function getAdminProducts(page = 1, limit = 20, status?: string) {
  const where = status ? { status: status as any } : {};
  const skip = (page - 1) * limit;

  const [rows, total] = await prisma.$transaction([
    prisma.product.findMany({
      where,
      include: {
        seller: { select: { shopName: true, slug: true } },
        category: { select: { name: true } },
        images: { where: { isPrimary: true }, take: 1 },
      },
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.product.count({ where }),
  ]);

  const products = rows.map(p => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    price: Number(p.price),
    salePrice: p.salePrice ? Number(p.salePrice) : undefined,
    description: p.description,
    status: p.status,
    stock: p.stock,
    sellerName: p.seller.shopName,
    sellerSlug: p.seller.slug,
    categoryName: p.category.name,
    primaryImage: p.images[0]?.url,
    soldCount: p.soldCount,
    createdAt: p.createdAt.toISOString(),
  }));

  return { products, total, page, limit };
}

interface CreateProductInput {
  name: string;
  sellerId: string;
  categoryId: string;
  price: number;
  salePrice?: number;
  description?: string;
  stock?: number;
  status?: 'draft' | 'active' | 'inactive';
}

export async function createAdminProduct(data: CreateProductInput) {
  const slug = generateSlug(data.name);
  const product = await prisma.product.create({
    data: {
      sellerId: data.sellerId,
      categoryId: data.categoryId,
      name: data.name,
      slug,
      price: data.price,
      salePrice: data.salePrice,
      description: data.description,
      stock: data.stock ?? 0,
      status: data.status ?? 'draft',
    },
    include: {
      seller: { select: { shopName: true, slug: true } },
      category: { select: { name: true } },
      images: { where: { isPrimary: true }, take: 1 },
    },
  });

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    price: Number(product.price),
    salePrice: product.salePrice ? Number(product.salePrice) : undefined,
    description: product.description ?? undefined,
    status: product.status,
    stock: product.stock,
    sellerName: product.seller.shopName,
    sellerSlug: product.seller.slug,
    categoryName: product.category.name,
    primaryImage: product.images[0]?.url,
    soldCount: product.soldCount,
    createdAt: product.createdAt.toISOString(),
  };
}

export async function updateProductStatus(id: string, status: 'active' | 'inactive' | 'draft') {
  return prisma.product.update({ where: { id }, data: { status } });
}

export async function getProductImages(productId: string) {
  return prisma.productImage.findMany({
    where: { productId },
    orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
  });
}

export async function addProductImage(productId: string, url: string, isPrimary: boolean) {
  if (isPrimary) {
    await prisma.productImage.updateMany({ where: { productId }, data: { isPrimary: false } });
  }
  const count = await prisma.productImage.count({ where: { productId } });
  return prisma.productImage.create({
    data: { id: crypto.randomUUID(), productId, url, isPrimary, sortOrder: count },
  });
}

export async function deleteProductImage(imageId: string) {
  return prisma.productImage.delete({ where: { id: imageId } });
}

export async function setProductImagePrimary(imageId: string, productId: string) {
  await prisma.productImage.updateMany({ where: { productId }, data: { isPrimary: false } });
  return prisma.productImage.update({ where: { id: imageId }, data: { isPrimary: true } });
}

export async function updateAdminProduct(id: string, data: {
  name?: string;
  price?: number;
  salePrice?: number | null;
  description?: string;
  primaryImage?: string;
}) {
  const { primaryImage, ...fields } = data;

  await prisma.product.update({
    where: { id },
    data: {
      ...(fields.name       !== undefined && { name: fields.name }),
      ...(fields.price      !== undefined && { price: fields.price }),
      ...(fields.salePrice  !== undefined && { salePrice: fields.salePrice }),
      ...(fields.description !== undefined && { description: fields.description }),
    },
  });

  if (primaryImage !== undefined) {
    const existing = await prisma.productImage.findFirst({ where: { productId: id, isPrimary: true } });
    if (existing) {
      await prisma.productImage.update({ where: { id: existing.id }, data: { url: primaryImage } });
    } else {
      await prisma.productImage.create({ data: { productId: id, url: primaryImage, isPrimary: true, sortOrder: 0 } });
    }
  }
}

// ─── Stats ────────────────────────────────────────────────────────────────────

export async function getStats() {
  const [
    totalUsers, totalSellers, pendingSellers, activeSellers,
    totalProducts, activeProducts,
    totalOrders, revenue,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.seller.count(),
    prisma.seller.count({ where: { status: 'pending' } }),
    prisma.seller.count({ where: { status: 'active' } }),
    prisma.product.count(),
    prisma.product.count({ where: { status: 'active' } }),
    prisma.order.count(),
    prisma.order.aggregate({ _sum: { totalAmount: true } }),
  ]);

  return {
    totalUsers,
    totalSellers,
    pendingSellers,
    activeSellers,
    totalProducts,
    activeProducts,
    totalOrders,
    totalRevenue: Number(revenue._sum.totalAmount ?? 0),
  };
}

// ─── Coupons ──────────────────────────────────────────────────────────────────

interface CouponInput {
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  minOrderAmount?: number;
  maxUses?: number;
  expiresAt?: string;
}

export async function createCoupon(data: CouponInput) {
  return prisma.coupon.create({
    data: {
      code: data.code.toUpperCase(),
      type: data.type,
      value: data.value,
      minOrderAmount: data.minOrderAmount,
      maxUses: data.maxUses,
      expiresAt: data.expiresAt ? new Date(data.expiresAt) : undefined,
    },
  });
}

export async function getCoupons() {
  const coupons = await prisma.coupon.findMany({ orderBy: { expiresAt: 'asc' } });
  return coupons.map(c => ({
    id: c.id,
    code: c.code,
    type: c.type,
    value: Number(c.value),
    minOrderAmount: c.minOrderAmount ? Number(c.minOrderAmount) : undefined,
    maxUses: c.maxUses,
    usedCount: c.usedCount,
    expiresAt: c.expiresAt?.toISOString(),
    isActive: c.isActive,
  }));
}

export async function toggleCoupon(id: string, isActive: boolean) {
  return prisma.coupon.update({ where: { id }, data: { isActive } });
}
