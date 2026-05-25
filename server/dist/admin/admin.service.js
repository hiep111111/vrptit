"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSellers = getSellers;
exports.updateSellerStatus = updateSellerStatus;
exports.getAdminProducts = getAdminProducts;
exports.updateProductStatus = updateProductStatus;
exports.getStats = getStats;
exports.createCoupon = createCoupon;
exports.getCoupons = getCoupons;
exports.toggleCoupon = toggleCoupon;
const prisma_1 = require("../lib/prisma");
// ─── Sellers ──────────────────────────────────────────────────────────────────
async function getSellers(status) {
    const where = status ? { status: status } : {};
    const sellers = await prisma_1.prisma.seller.findMany({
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
async function updateSellerStatus(id, status) {
    return prisma_1.prisma.seller.update({ where: { id }, data: { status } });
}
// ─── Products ─────────────────────────────────────────────────────────────────
async function getAdminProducts(page = 1, limit = 20, status) {
    const where = status ? { status: status } : {};
    const skip = (page - 1) * limit;
    const [rows, total] = await prisma_1.prisma.$transaction([
        prisma_1.prisma.product.findMany({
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
        prisma_1.prisma.product.count({ where }),
    ]);
    const products = rows.map(p => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        price: Number(p.price),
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
async function updateProductStatus(id, status) {
    return prisma_1.prisma.product.update({ where: { id }, data: { status } });
}
// ─── Stats ────────────────────────────────────────────────────────────────────
async function getStats() {
    const [totalUsers, totalSellers, pendingSellers, activeSellers, totalProducts, activeProducts, totalOrders, revenue,] = await Promise.all([
        prisma_1.prisma.user.count(),
        prisma_1.prisma.seller.count(),
        prisma_1.prisma.seller.count({ where: { status: 'pending' } }),
        prisma_1.prisma.seller.count({ where: { status: 'active' } }),
        prisma_1.prisma.product.count(),
        prisma_1.prisma.product.count({ where: { status: 'active' } }),
        prisma_1.prisma.order.count(),
        prisma_1.prisma.order.aggregate({ _sum: { totalAmount: true } }),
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
async function createCoupon(data) {
    return prisma_1.prisma.coupon.create({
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
async function getCoupons() {
    const coupons = await prisma_1.prisma.coupon.findMany({ orderBy: { expiresAt: 'asc' } });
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
async function toggleCoupon(id, isActive) {
    return prisma_1.prisma.coupon.update({ where: { id }, data: { isActive } });
}
//# sourceMappingURL=admin.service.js.map