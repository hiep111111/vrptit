"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PRODUCT_SELECT = void 0;
exports.getProducts = getProducts;
exports.getProductBySlug = getProductBySlug;
exports.getRelatedProducts = getRelatedProducts;
exports.getCategories = getCategories;
exports.getCompleteLook = getCompleteLook;
exports.getFrequentlyBoughtTogether = getFrequentlyBoughtTogether;
exports.seedInitialData = seedInitialData;
exports.formatProduct = formatProduct;
const prisma_1 = require("../lib/prisma");
exports.PRODUCT_SELECT = {
    id: true,
    name: true,
    slug: true,
    description: true,
    price: true,
    salePrice: true,
    style: true,
    material: true,
    widthCm: true,
    depthCm: true,
    heightCm: true,
    model3dUrl: true,
    stock: true,
    status: true,
    ratingAvg: true,
    reviewCount: true,
    soldCount: true,
    createdAt: true,
    seller: { select: { id: true, shopName: true, slug: true } },
    category: { select: { id: true, name: true, slug: true } },
    images: { select: { id: true, url: true, isPrimary: true, sortOrder: true }, orderBy: { sortOrder: 'asc' } },
    variants: { select: { id: true, colorName: true, colorHex: true, materialMapUrl: true, priceDelta: true, stock: true } },
};
async function getProducts(filters) {
    const { q, category, style, roomType, minPrice, maxPrice, maxWidth, sortBy = 'newest', page = 1, limit = 20, } = filters;
    const where = {
        status: 'active',
    };
    if (q) {
        where.OR = [
            { name: { contains: q } },
            { description: { contains: q } },
        ];
    }
    if (style)
        where.style = style;
    if (category)
        where.category = { slug: category };
    if (roomType && roomType !== 'all') {
        where.category = {
            ...where.category,
            OR: [{ roomType }, { roomType: 'all' }],
        };
    }
    if (minPrice !== undefined || maxPrice !== undefined) {
        where.price = {};
        if (minPrice !== undefined)
            where.price.gte = minPrice;
        if (maxPrice !== undefined)
            where.price.lte = maxPrice;
    }
    if (maxWidth !== undefined)
        where.widthCm = { lte: maxWidth };
    const orderBy = {
        price_asc: { price: 'asc' },
        price_desc: { price: 'desc' },
        rating: { ratingAvg: 'desc' },
        sold: { soldCount: 'desc' },
        newest: { createdAt: 'desc' },
    }[sortBy] ?? { createdAt: 'desc' };
    const skip = (page - 1) * limit;
    const [products, total] = await prisma_1.prisma.$transaction([
        prisma_1.prisma.product.findMany({ where, select: exports.PRODUCT_SELECT, orderBy, skip, take: limit }),
        prisma_1.prisma.product.count({ where }),
    ]);
    return { products: products.map(formatProduct), total, page, limit };
}
async function getProductBySlug(slug) {
    const product = await prisma_1.prisma.product.findUnique({
        where: { slug },
        select: exports.PRODUCT_SELECT,
    });
    if (!product)
        return null;
    return formatProduct(product);
}
async function getRelatedProducts(productId, categoryId, limit = 4) {
    const products = await prisma_1.prisma.product.findMany({
        where: { categoryId, status: 'active', id: { not: productId } },
        select: exports.PRODUCT_SELECT,
        orderBy: { soldCount: 'desc' },
        take: limit,
    });
    return products.map(formatProduct);
}
async function getCategories() {
    return prisma_1.prisma.category.findMany({ orderBy: { name: 'asc' } });
}
// ─── Recommendations ──────────────────────────────────────────────────────────
// Mapping: category slug → complement category slugs
const COMPLEMENT_RULES = {
    sofa: ['ban', 'tham', 'den'],
    giuong: ['tu', 'den'],
    ban: ['sofa', 'den', 'tham'],
    tu: ['den', 'ban'],
    den: ['sofa', 'giuong', 'ban'],
    tham: ['sofa', 'ban'],
    bep: ['den', 'ban'],
};
async function getCompleteLook(productId, style, categorySlug) {
    const complementSlugs = COMPLEMENT_RULES[categorySlug] ?? [];
    if (complementSlugs.length === 0)
        return [];
    // Find complement categories
    const cats = await prisma_1.prisma.category.findMany({ where: { slug: { in: complementSlugs } }, select: { id: true } });
    const catIds = cats.map(c => c.id);
    if (catIds.length === 0)
        return [];
    const products = await prisma_1.prisma.product.findMany({
        where: {
            id: { not: productId },
            status: 'active',
            stock: { gt: 0 },
            categoryId: { in: catIds },
            ...(style ? { style } : {}),
        },
        select: exports.PRODUCT_SELECT,
        orderBy: [{ ratingAvg: 'desc' }, { soldCount: 'desc' }],
        take: 6,
    });
    // Fallback: remove style filter if not enough
    if (products.length < 3 && style) {
        const more = await prisma_1.prisma.product.findMany({
            where: { id: { not: productId, notIn: products.map(p => p.id) }, status: 'active', stock: { gt: 0 }, categoryId: { in: catIds } },
            select: exports.PRODUCT_SELECT,
            orderBy: [{ ratingAvg: 'desc' }],
            take: 6 - products.length,
        });
        products.push(...more);
    }
    return products.map(formatProduct);
}
async function getFrequentlyBoughtTogether(productId) {
    if (!productId)
        return [];
    // Raw query: find products frequently ordered with this product
    const coOrders = await prisma_1.prisma.$queryRaw `
    SELECT oi2.product_id, COUNT(*) as count
    FROM order_items oi1
    JOIN order_items oi2
      ON oi1.order_id = oi2.order_id
      AND oi2.product_id != oi1.product_id
    WHERE oi1.product_id = ${productId}
    GROUP BY oi2.product_id
    ORDER BY count DESC
    LIMIT 4
  `;
    if (coOrders.length === 0)
        return [];
    const ids = coOrders.map(r => r.product_id);
    const products = await prisma_1.prisma.product.findMany({
        where: { id: { in: ids }, status: 'active' },
        select: exports.PRODUCT_SELECT,
    });
    // Preserve ranking order
    const map = new Map(products.map(p => [p.id, p]));
    return ids.filter(id => map.has(id)).map(id => formatProduct(map.get(id)));
}
// ─── Seed helper ─────────────────────────────────────────────────────────────
async function seedInitialData() {
    const existing = await prisma_1.prisma.category.count();
    if (existing > 0)
        return; // đã seed rồi
    // Tạo seller mẫu
    const user = await prisma_1.prisma.user.upsert({
        where: { email: 'seller@demo.com' },
        update: {},
        create: {
            email: 'seller@demo.com',
            fullName: 'Nội Thất Xanh',
            role: 'seller',
        },
    });
    const seller = await prisma_1.prisma.seller.upsert({
        where: { userId: user.id },
        update: {},
        create: {
            userId: user.id,
            shopName: 'Nội Thất Xanh',
            slug: 'noi-that-xanh',
            status: 'active',
            description: 'Chuyên cung cấp nội thất phong cách Scandinavian và Modern',
        },
    });
    // Tạo categories
    const cats = await Promise.all([
        prisma_1.prisma.category.upsert({ where: { slug: 'sofa' }, update: {}, create: { name: 'Sofa & Ghế', roomType: 'living', slug: 'sofa' } }),
        prisma_1.prisma.category.upsert({ where: { slug: 'ban' }, update: {}, create: { name: 'Bàn', roomType: 'all', slug: 'ban' } }),
        prisma_1.prisma.category.upsert({ where: { slug: 'giuong' }, update: {}, create: { name: 'Giường', roomType: 'bedroom', slug: 'giuong' } }),
        prisma_1.prisma.category.upsert({ where: { slug: 'tu' }, update: {}, create: { name: 'Tủ', roomType: 'all', slug: 'tu' } }),
        prisma_1.prisma.category.upsert({ where: { slug: 'den' }, update: {}, create: { name: 'Đèn', roomType: 'all', slug: 'den' } }),
        prisma_1.prisma.category.upsert({ where: { slug: 'tham' }, update: {}, create: { name: 'Thảm', roomType: 'living', slug: 'tham' } }),
        prisma_1.prisma.category.upsert({ where: { slug: 'bep' }, update: {}, create: { name: 'Bếp & Bàn ăn', roomType: 'kitchen', slug: 'bep' } }),
    ]);
    const [catSofa, catBan, catGiuong, , catDen, catTham, catBep] = cats;
    // Tạo sản phẩm mẫu
    const products = [
        {
            sellerId: seller.id, categoryId: catSofa.id,
            name: 'Sofa Nordic 3 chỗ', slug: 'sofa-nordic-3-cho',
            description: 'Sofa phong cách Bắc Âu với chân gỗ sồi tự nhiên, đệm vải linen cao cấp.',
            price: 8500000, salePrice: 7200000, style: 'Scandinavian', material: 'Vải linen, Gỗ sồi',
            widthCm: 220, depthCm: 90, heightCm: 80, model3dUrl: '/models/sofa.glb',
            stock: 15, status: 'active', ratingAvg: 4.7, reviewCount: 48, soldCount: 127,
            images: [
                { url: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=600', isPrimary: true, sortOrder: 0 },
                { url: 'https://images.unsplash.com/photo-1549187774-b4e9b0445b41?w=600', isPrimary: false, sortOrder: 1 },
            ],
            variants: [
                { colorName: 'Xám nhạt', colorHex: '#C8C8C8', priceDelta: 0, stock: 8 },
                { colorName: 'Be (Cream)', colorHex: '#F5E6C8', priceDelta: 0, stock: 5 },
                { colorName: 'Xanh rêu', colorHex: '#6B7A5C', priceDelta: 500000, stock: 2 },
            ],
        },
        {
            sellerId: seller.id, categoryId: catBan.id,
            name: 'Bàn coffee tròn gỗ walnut', slug: 'ban-coffee-tron-go-walnut',
            description: 'Bàn trà hình tròn mặt gỗ óc chó walnut tự nhiên, chân kim loại mạ vàng.',
            price: 3200000, style: 'Modern', material: 'Gỗ walnut, Inox mạ vàng',
            widthCm: 70, depthCm: 70, heightCm: 45, model3dUrl: '/models/coffee_table.glb',
            stock: 30, status: 'active', ratingAvg: 4.5, reviewCount: 32, soldCount: 89,
            images: [
                { url: 'https://images.unsplash.com/photo-1533090481720-856c6e3c1fdc?w=600', isPrimary: true, sortOrder: 0 },
            ],
            variants: [
                { colorName: 'Walnut tự nhiên', colorHex: '#5C3317', priceDelta: 0, stock: 20 },
                { colorName: 'Sồi sáng', colorHex: '#DEB887', priceDelta: -200000, stock: 10 },
            ],
        },
        {
            sellerId: seller.id, categoryId: catGiuong.id,
            name: 'Giường gỗ sồi Japandi', slug: 'giuong-go-soi-japandi',
            description: 'Giường ngủ phong cách Japandi, khung gỗ sồi trắng, thiết kế thấp sàn thanh thoát.',
            price: 12000000, salePrice: 10500000, style: 'Japandi', material: 'Gỗ sồi trắng',
            widthCm: 160, depthCm: 210, heightCm: 90, model3dUrl: '/models/bed.glb',
            stock: 8, status: 'active', ratingAvg: 4.8, reviewCount: 24, soldCount: 56,
            images: [
                { url: 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=600', isPrimary: true, sortOrder: 0 },
                { url: 'https://images.unsplash.com/photo-1588046130717-0eb0c9a3ba15?w=600', isPrimary: false, sortOrder: 1 },
            ],
            variants: [
                { colorName: 'Sồi trắng', colorHex: '#F5F0E8', priceDelta: 0, stock: 5 },
                { colorName: 'Sồi tự nhiên', colorHex: '#C8A96E', priceDelta: 500000, stock: 3 },
            ],
        },
        {
            sellerId: seller.id, categoryId: catDen.id,
            name: 'Đèn sàn Wabi-sabi', slug: 'den-san-wabi-sabi',
            description: 'Đèn sàn phong cách Wabi-sabi với chao đèn tre đan thủ công, ánh sáng vàng ấm.',
            price: 1800000, style: 'Wabi-sabi', material: 'Tre, vải lanh',
            widthCm: 40, depthCm: 40, heightCm: 160,
            stock: 25, status: 'active', ratingAvg: 4.6, reviewCount: 18, soldCount: 43,
            images: [
                { url: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600', isPrimary: true, sortOrder: 0 },
            ],
            variants: [
                { colorName: 'Tre tự nhiên', colorHex: '#C4A35A', priceDelta: 0, stock: 25 },
            ],
        },
        {
            sellerId: seller.id, categoryId: catTham.id,
            name: 'Thảm lông xù Bắc Âu', slug: 'tham-long-xu-bac-au',
            description: 'Thảm lông xù mềm mại, dày 3cm, chất liệu polyester cao cấp. Phù hợp phòng khách.',
            price: 2500000, salePrice: 2100000, style: 'Scandinavian', material: 'Polyester',
            widthCm: 200, depthCm: 150, heightCm: 3,
            stock: 20, status: 'active', ratingAvg: 4.4, reviewCount: 36, soldCount: 74,
            images: [
                { url: 'https://images.unsplash.com/photo-1600166898405-da9535204843?w=600', isPrimary: true, sortOrder: 0 },
            ],
            variants: [
                { colorName: 'Trắng kem', colorHex: '#FFF8F0', priceDelta: 0, stock: 10 },
                { colorName: 'Xám đậm', colorHex: '#555555', priceDelta: 0, stock: 10 },
            ],
        },
        {
            sellerId: seller.id, categoryId: catBep.id,
            name: 'Bàn ăn gỗ công nghiệp 4 người', slug: 'ban-an-go-cong-nghiep-4-nguoi',
            description: 'Bàn ăn 4 người mặt gỗ MDF phủ melamine vân gỗ, chân thép sơn tĩnh điện đen.',
            price: 4500000, style: 'Industrial', material: 'Gỗ MDF, Thép sơn',
            widthCm: 120, depthCm: 70, heightCm: 75,
            stock: 12, status: 'active', ratingAvg: 4.3, reviewCount: 29, soldCount: 61,
            images: [
                { url: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=600', isPrimary: true, sortOrder: 0 },
            ],
            variants: [
                { colorName: 'Gỗ sáng + chân đen', colorHex: '#D4B896', priceDelta: 0, stock: 12 },
            ],
        },
        {
            sellerId: seller.id, categoryId: catSofa.id,
            name: 'Ghế thư giãn Lazy Boy', slug: 'ghe-thu-gian-lazy-boy',
            description: 'Ghế thư giãn ngả lưng tự do, đệm mút cao su non dày 12cm, bọc da PU.',
            price: 5500000, style: 'Modern', material: 'Da PU, Mút cao su non',
            widthCm: 85, depthCm: 95, heightCm: 100,
            stock: 18, status: 'active', ratingAvg: 4.6, reviewCount: 41, soldCount: 98,
            images: [
                { url: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=600', isPrimary: true, sortOrder: 0 },
            ],
            variants: [
                { colorName: 'Đen', colorHex: '#1A1A1A', priceDelta: 0, stock: 10 },
                { colorName: 'Nâu caramel', colorHex: '#C68642', priceDelta: 200000, stock: 8 },
            ],
        },
        {
            sellerId: seller.id, categoryId: catBan.id,
            name: 'Bàn làm việc gỗ thông', slug: 'ban-lam-viec-go-thong',
            description: 'Bàn làm việc mặt gỗ thông tự nhiên, có ngăn kéo hai bên, thiết kế tối giản.',
            price: 6200000, salePrice: 5800000, style: 'Scandinavian', material: 'Gỗ thông, Sắt',
            widthCm: 140, depthCm: 65, heightCm: 75,
            stock: 10, status: 'active', ratingAvg: 4.7, reviewCount: 22, soldCount: 47,
            images: [
                { url: 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=600', isPrimary: true, sortOrder: 0 },
            ],
            variants: [
                { colorName: 'Gỗ thông tự nhiên', colorHex: '#E8D5B7', priceDelta: 0, stock: 10 },
            ],
        },
    ];
    for (const p of products) {
        const { images, variants, ...data } = p;
        await prisma_1.prisma.product.create({
            data: {
                ...data,
                images: { create: images },
                variants: { create: variants },
            },
        });
    }
    console.log('Seed data created successfully');
}
// ─── Format helper ────────────────────────────────────────────────────────────
function formatProduct(p) {
    return {
        id: p.id,
        sellerId: p.seller.id,
        sellerName: p.seller.shopName,
        sellerSlug: p.seller.slug,
        categoryId: p.category.id,
        categoryName: p.category.name,
        categorySlug: p.category.slug,
        name: p.name,
        slug: p.slug,
        description: p.description ?? '',
        price: Number(p.price),
        salePrice: p.salePrice ? Number(p.salePrice) : undefined,
        style: p.style ?? '',
        material: p.material ?? '',
        widthCm: p.widthCm ?? 0,
        depthCm: p.depthCm ?? 0,
        heightCm: p.heightCm ?? 0,
        model3dUrl: p.model3dUrl ?? undefined,
        stock: p.stock,
        status: p.status,
        ratingAvg: Number(p.ratingAvg),
        reviewCount: p.reviewCount,
        soldCount: p.soldCount,
        createdAt: p.createdAt.toISOString(),
        images: p.images,
        variants: p.variants.map(v => ({
            id: v.id,
            colorName: v.colorName,
            colorHex: v.colorHex,
            materialMapUrl: v.materialMapUrl ?? undefined,
            priceDelta: Number(v.priceDelta),
            stock: v.stock,
        })),
    };
}
//# sourceMappingURL=products.service.js.map