"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSellerBySlug = getSellerBySlug;
exports.getSellerProducts = getSellerProducts;
exports.getMySeller = getMySeller;
exports.registerSeller = registerSeller;
exports.updateSeller = updateSeller;
exports.getMyProducts = getMyProducts;
exports.addProduct = addProduct;
exports.updateProduct = updateProduct;
exports.deleteProduct = deleteProduct;
exports.getSellerStats = getSellerStats;
const prisma_1 = require("../lib/prisma");
const products_service_1 = require("../products/products.service");
function toSlug(text) {
    return text
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/[^a-z0-9\s-]/g, '')
        .trim()
        .replace(/\s+/g, '-');
}
async function uniqueSlug(base, model) {
    let slug = toSlug(base);
    let n = 1;
    while (true) {
        const exists = model === 'seller'
            ? await prisma_1.prisma.seller.findUnique({ where: { slug } })
            : await prisma_1.prisma.product.findUnique({ where: { slug } });
        if (!exists)
            return slug;
        slug = `${toSlug(base)}-${n++}`;
    }
}
// ─── Public: store page ───────────────────────────────────────────────────────
async function getSellerBySlug(slug) {
    const seller = await prisma_1.prisma.seller.findUnique({
        where: { slug },
        include: {
            _count: { select: { products: { where: { status: 'active' } } } },
        },
    });
    if (!seller)
        return null;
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
async function getSellerProducts(slug, page = 1, limit = 20) {
    const seller = await prisma_1.prisma.seller.findUnique({ where: { slug } });
    if (!seller)
        return null;
    const skip = (page - 1) * limit;
    const [products, total] = await prisma_1.prisma.$transaction([
        prisma_1.prisma.product.findMany({
            where: { sellerId: seller.id, status: 'active' },
            select: products_service_1.PRODUCT_SELECT,
            skip,
            take: limit,
            orderBy: { createdAt: 'desc' },
        }),
        prisma_1.prisma.product.count({ where: { sellerId: seller.id, status: 'active' } }),
    ]);
    return { products: products.map(products_service_1.formatProduct), total, page, limit };
}
// ─── Seller self-service ──────────────────────────────────────────────────────
async function getMySeller(userId) {
    return prisma_1.prisma.seller.findUnique({ where: { userId } });
}
async function registerSeller(userId, data) {
    const existing = await prisma_1.prisma.seller.findUnique({ where: { userId } });
    if (existing)
        throw Object.assign(new Error('ALREADY_SELLER'), { code: 'ALREADY_SELLER' });
    const slug = await uniqueSlug(data.shopName, 'seller');
    const seller = await prisma_1.prisma.seller.create({
        data: { userId, shopName: data.shopName, slug, description: data.description },
    });
    // Nâng role user lên seller
    await prisma_1.prisma.user.update({ where: { id: userId }, data: { role: 'seller' } });
    return seller;
}
async function updateSeller(userId, data) {
    const seller = await prisma_1.prisma.seller.findUnique({ where: { userId } });
    if (!seller)
        throw Object.assign(new Error('NOT_SELLER'), { code: 'NOT_SELLER' });
    return prisma_1.prisma.seller.update({ where: { id: seller.id }, data });
}
// ─── Products management ─────────────────────────────────────────────────────
async function getMyProducts(userId, page = 1, limit = 20) {
    const seller = await prisma_1.prisma.seller.findUnique({ where: { userId } });
    if (!seller)
        throw Object.assign(new Error('NOT_SELLER'), { code: 'NOT_SELLER' });
    const skip = (page - 1) * limit;
    const [rows, total] = await prisma_1.prisma.$transaction([
        prisma_1.prisma.product.findMany({
            where: { sellerId: seller.id },
            include: {
                images: { where: { isPrimary: true }, take: 1 },
                category: { select: { name: true, slug: true } },
            },
            skip,
            take: limit,
            orderBy: { createdAt: 'desc' },
        }),
        prisma_1.prisma.product.count({ where: { sellerId: seller.id } }),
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
async function addProduct(userId, data) {
    const seller = await prisma_1.prisma.seller.findUnique({ where: { userId } });
    if (!seller)
        throw Object.assign(new Error('NOT_SELLER'), { code: 'NOT_SELLER' });
    if (seller.status !== 'active')
        throw Object.assign(new Error('SELLER_NOT_ACTIVE'), { code: 'SELLER_NOT_ACTIVE' });
    const slug = await uniqueSlug(data.name, 'product');
    return prisma_1.prisma.product.create({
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
async function updateProduct(userId, productId, data) {
    const seller = await prisma_1.prisma.seller.findUnique({ where: { userId } });
    if (!seller)
        throw Object.assign(new Error('NOT_SELLER'), { code: 'NOT_SELLER' });
    const product = await prisma_1.prisma.product.findFirst({ where: { id: productId, sellerId: seller.id } });
    if (!product)
        throw Object.assign(new Error('NOT_FOUND'), { code: 'NOT_FOUND' });
    return prisma_1.prisma.product.update({ where: { id: productId }, data });
}
async function deleteProduct(userId, productId) {
    const seller = await prisma_1.prisma.seller.findUnique({ where: { userId } });
    if (!seller)
        throw Object.assign(new Error('NOT_SELLER'), { code: 'NOT_SELLER' });
    const product = await prisma_1.prisma.product.findFirst({ where: { id: productId, sellerId: seller.id } });
    if (!product)
        throw Object.assign(new Error('NOT_FOUND'), { code: 'NOT_FOUND' });
    await prisma_1.prisma.product.update({ where: { id: productId }, data: { status: 'inactive' } });
}
// ─── Stats ────────────────────────────────────────────────────────────────────
async function getSellerStats(userId) {
    const seller = await prisma_1.prisma.seller.findUnique({ where: { userId } });
    if (!seller)
        throw Object.assign(new Error('NOT_SELLER'), { code: 'NOT_SELLER' });
    const [totalProducts, activeProducts, orderItemCount, revenue] = await Promise.all([
        prisma_1.prisma.product.count({ where: { sellerId: seller.id } }),
        prisma_1.prisma.product.count({ where: { sellerId: seller.id, status: 'active' } }),
        prisma_1.prisma.orderItem.count({ where: { sellerId: seller.id } }),
        prisma_1.prisma.orderItem.aggregate({ where: { sellerId: seller.id }, _sum: { subtotal: true } }),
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
//# sourceMappingURL=sellers.service.js.map