import { prisma } from '../lib/prisma';
import { PRODUCT_SELECT, formatProduct } from '../products/products.service';

function toSlug(text: string) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

async function uniqueSlug(base: string, model: 'seller' | 'product') {
  let slug = toSlug(base);
  let n = 1;
  while (true) {
    const exists = model === 'seller'
      ? await prisma.seller.findUnique({ where: { slug } })
      : await prisma.product.findUnique({ where: { slug } });
    if (!exists) return slug;
    slug = `${toSlug(base)}-${n++}`;
  }
}

// ─── Public: store page ───────────────────────────────────────────────────────

export async function getSellerBySlug(slug: string) {
  const seller = await prisma.seller.findUnique({
    where: { slug },
    include: {
      _count: { select: { products: { where: { status: 'active' } } } },
    },
  });
  if (!seller) return null;
  return {
    id: seller.id,
    shopName: seller.shopName,
    slug: seller.slug,
    logoUrl: seller.logoUrl,
    bannerUrl: seller.bannerUrl,
    description: seller.description,
    status: seller.status,
    rating: Number(seller.rating),
    productCount: seller._count.products,
    createdAt: seller.createdAt.toISOString(),
  };
}

export async function getSellerProducts(slug: string, page = 1, limit = 20) {
  const seller = await prisma.seller.findUnique({ where: { slug } });
  if (!seller) return null;

  const skip = (page - 1) * limit;
  const [products, total] = await prisma.$transaction([
    prisma.product.findMany({
      where: { sellerId: seller.id, status: 'active' },
      select: PRODUCT_SELECT,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.product.count({ where: { sellerId: seller.id, status: 'active' } }),
  ]);

  return { products: products.map(formatProduct), total, page, limit };
}

// ─── Seller self-service ──────────────────────────────────────────────────────

export async function getMySeller(userId: string) {
  return prisma.seller.findUnique({ where: { userId } });
}

export async function registerSeller(userId: string, data: { shopName: string; description?: string }) {
  const existing = await prisma.seller.findUnique({ where: { userId } });
  if (existing) throw Object.assign(new Error('ALREADY_SELLER'), { code: 'ALREADY_SELLER' });

  const slug = await uniqueSlug(data.shopName, 'seller');

  const seller = await prisma.seller.create({
    data: { userId, shopName: data.shopName, slug, description: data.description },
  });

  // Nâng role user lên seller
  await prisma.user.update({ where: { id: userId }, data: { role: 'seller' } });

  return seller;
}

export async function updateSeller(
  userId: string,
  data: { shopName?: string; description?: string; logoUrl?: string; bannerUrl?: string },
) {
  const seller = await prisma.seller.findUnique({ where: { userId } });
  if (!seller) throw Object.assign(new Error('NOT_SELLER'), { code: 'NOT_SELLER' });
  return prisma.seller.update({ where: { id: seller.id }, data });
}

// ─── Products management ─────────────────────────────────────────────────────

export async function getMyProducts(userId: string, page = 1, limit = 20) {
  const seller = await prisma.seller.findUnique({ where: { userId } });
  if (!seller) throw Object.assign(new Error('NOT_SELLER'), { code: 'NOT_SELLER' });

  const skip = (page - 1) * limit;
  const [rows, total] = await prisma.$transaction([
    prisma.product.findMany({
      where: { sellerId: seller.id },
      include: {
        images: { where: { isPrimary: true }, take: 1 },
        category: { select: { name: true, slug: true } },
      },
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.product.count({ where: { sellerId: seller.id } }),
  ]);

  const products = rows.map(p => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    price: Number(p.price),
    salePrice: p.salePrice ? Number(p.salePrice) : undefined,
    status: p.status,
    stock: p.stock,
    categoryName: p.category.name,
    categorySlug: p.category.slug,
    primaryImage: p.images[0]?.url,
    ratingAvg: Number(p.ratingAvg),
    reviewCount: p.reviewCount,
    soldCount: p.soldCount,
    createdAt: p.createdAt.toISOString(),
  }));

  return { products, total, page, limit, sellerId: seller.id };
}

interface ProductInput {
  name: string;
  categoryId: string;
  price: number;
  salePrice?: number | null;
  description?: string;
  style?: string;
  material?: string;
  widthCm?: number;
  depthCm?: number;
  heightCm?: number;
  model3dUrl?: string;
  stock: number;
  images: { url: string; isPrimary?: boolean }[];
  variants?: { colorName: string; colorHex: string; priceDelta?: number; stock?: number }[];
}

export async function addProduct(userId: string, data: ProductInput) {
  const seller = await prisma.seller.findUnique({ where: { userId } });
  if (!seller) throw Object.assign(new Error('NOT_SELLER'), { code: 'NOT_SELLER' });
  if (seller.status !== 'active') throw Object.assign(new Error('SELLER_NOT_ACTIVE'), { code: 'SELLER_NOT_ACTIVE' });

  const slug = await uniqueSlug(data.name, 'product');

  return prisma.product.create({
    data: {
      sellerId: seller.id,
      categoryId: data.categoryId,
      name: data.name,
      slug,
      description: data.description,
      price: data.price,
      salePrice: data.salePrice ?? undefined,
      style: data.style,
      material: data.material,
      widthCm: data.widthCm,
      depthCm: data.depthCm,
      heightCm: data.heightCm,
      model3dUrl: data.model3dUrl,
      stock: data.stock,
      status: 'active',
      images: {
        create: data.images.map((img, i) => ({
          url: img.url,
          isPrimary: img.isPrimary ?? i === 0,
          sortOrder: i,
        })),
      },
      variants: {
        create: (data.variants ?? []).map(v => ({
          colorName: v.colorName,
          colorHex: v.colorHex,
          priceDelta: v.priceDelta ?? 0,
          stock: v.stock ?? 0,
        })),
      },
    },
    include: { images: true, variants: true },
  });
}

export async function updateProduct(
  userId: string,
  productId: string,
  data: Partial<Omit<ProductInput, 'images' | 'variants'>>,
) {
  const seller = await prisma.seller.findUnique({ where: { userId } });
  if (!seller) throw Object.assign(new Error('NOT_SELLER'), { code: 'NOT_SELLER' });

  const product = await prisma.product.findFirst({ where: { id: productId, sellerId: seller.id } });
  if (!product) throw Object.assign(new Error('NOT_FOUND'), { code: 'NOT_FOUND' });

  return prisma.product.update({ where: { id: productId }, data });
}

export async function deleteProduct(userId: string, productId: string) {
  const seller = await prisma.seller.findUnique({ where: { userId } });
  if (!seller) throw Object.assign(new Error('NOT_SELLER'), { code: 'NOT_SELLER' });

  const product = await prisma.product.findFirst({ where: { id: productId, sellerId: seller.id } });
  if (!product) throw Object.assign(new Error('NOT_FOUND'), { code: 'NOT_FOUND' });

  await prisma.product.update({ where: { id: productId }, data: { status: 'inactive' } });
}

// ─── Stats ────────────────────────────────────────────────────────────────────

export async function getSellerStats(userId: string) {
  const seller = await prisma.seller.findUnique({ where: { userId } });
  if (!seller) throw Object.assign(new Error('NOT_SELLER'), { code: 'NOT_SELLER' });

  const [totalProducts, activeProducts, orderItemCount, revenue] = await Promise.all([
    prisma.product.count({ where: { sellerId: seller.id } }),
    prisma.product.count({ where: { sellerId: seller.id, status: 'active' } }),
    prisma.orderItem.count({ where: { sellerId: seller.id } }),
    prisma.orderItem.aggregate({ where: { sellerId: seller.id }, _sum: { subtotal: true } }),
  ]);

  return {
    shopName: seller.shopName,
    slug: seller.slug,
    status: seller.status,
    totalProducts,
    activeProducts,
    orderCount: orderItemCount,
    revenue: Number(revenue._sum.subtotal ?? 0),
  };
}
