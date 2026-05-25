"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.productsRouter = void 0;
const express_1 = require("express");
const productService = __importStar(require("./products.service"));
const jwt_middleware_1 = require("../middleware/jwt.middleware");
const prisma_1 = require("../lib/prisma");
exports.productsRouter = (0, express_1.Router)();
function err500(res, e) {
    console.error(e);
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
}
// ── GET /products ─────────────────────────────────────────────────────────────
exports.productsRouter.get('/', async (req, res) => {
    try {
        const filters = {
            q: req.query.q,
            category: req.query.category,
            style: req.query.style,
            roomType: req.query.roomType,
            minPrice: req.query.minPrice ? Number(req.query.minPrice) : undefined,
            maxPrice: req.query.maxPrice ? Number(req.query.maxPrice) : undefined,
            maxWidth: req.query.maxWidth ? Number(req.query.maxWidth) : undefined,
            sortBy: req.query.sortBy ?? 'newest',
            page: req.query.page ? Number(req.query.page) : 1,
            limit: req.query.limit ? Math.min(Number(req.query.limit), 50) : 20,
        };
        const result = await productService.getProducts(filters);
        res.json({ success: true, data: result.products, meta: { page: result.page, limit: result.limit, total: result.total } });
    }
    catch (e) {
        err500(res, e);
    }
});
// ── GET /products/categories ──────────────────────────────────────────────────
exports.productsRouter.get('/categories', async (_req, res) => {
    try {
        res.json({ success: true, data: await productService.getCategories() });
    }
    catch (e) {
        err500(res, e);
    }
});
// ── GET /products/recommendations?productId=&style=&categorySlug= ─────────────
exports.productsRouter.get('/recommendations', async (req, res) => {
    try {
        const productId = String(req.query.productId ?? '');
        const style = String(req.query.style ?? '');
        const categorySlug = String(req.query.categorySlug ?? '');
        const [completeLook, boughtTogether] = await Promise.all([
            productService.getCompleteLook(productId, style, categorySlug),
            productService.getFrequentlyBoughtTogether(productId),
        ]);
        res.json({ success: true, data: { completeLook, boughtTogether } });
    }
    catch (e) {
        err500(res, e);
    }
});
// ── GET /products/:slug/reviews ───────────────────────────────────────────────
exports.productsRouter.get('/:slug/reviews', async (req, res) => {
    try {
        const product = await prisma_1.prisma.product.findUnique({ where: { slug: String(req.params.slug) }, select: { id: true } });
        if (!product) {
            res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Sản phẩm không tồn tại.' } });
            return;
        }
        const page = req.query.page ? Number(req.query.page) : 1;
        const limit = 10;
        const skip = (page - 1) * limit;
        const [reviews, total] = await prisma_1.prisma.$transaction([
            prisma_1.prisma.review.findMany({
                where: { productId: product.id },
                orderBy: { createdAt: 'desc' },
                skip, take: limit,
                include: {
                    user: { select: { fullName: true, avatarUrl: true } },
                    images: { select: { id: true, url: true } },
                },
            }),
            prisma_1.prisma.review.count({ where: { productId: product.id } }),
        ]);
        res.json({ success: true, data: reviews, meta: { page, limit, total } });
    }
    catch (e) {
        err500(res, e);
    }
});
// ── POST /products/:slug/reviews — verified buyer only ────────────────────────
exports.productsRouter.post('/:slug/reviews', jwt_middleware_1.requireAuth, async (req, res) => {
    try {
        const product = await prisma_1.prisma.product.findUnique({ where: { slug: String(req.params.slug) } });
        if (!product) {
            res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Sản phẩm không tồn tại.' } });
            return;
        }
        // Find a delivered order item for this user+product that has no review yet
        const orderItem = await prisma_1.prisma.orderItem.findFirst({
            where: {
                productId: product.id,
                order: { userId: req.user.userId, status: 'delivered' },
                review: null,
            },
        });
        if (!orderItem) {
            res.status(403).json({ success: false, error: { code: 'NOT_VERIFIED_BUYER', message: 'Chỉ người đã mua và nhận hàng mới được đánh giá.' } });
            return;
        }
        const { rating, content } = req.body;
        if (!rating || rating < 1 || rating > 5) {
            res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Rating phải từ 1 đến 5.' } });
            return;
        }
        const review = await prisma_1.prisma.review.create({
            data: {
                productId: product.id,
                userId: req.user.userId,
                orderItemId: orderItem.id,
                rating,
                content: content ?? null,
            },
            include: { user: { select: { fullName: true, avatarUrl: true } }, images: true },
        });
        // Recalculate product rating
        const agg = await prisma_1.prisma.review.aggregate({ where: { productId: product.id }, _avg: { rating: true }, _count: true });
        await prisma_1.prisma.product.update({
            where: { id: product.id },
            data: { ratingAvg: agg._avg.rating ?? 0, reviewCount: agg._count },
        });
        res.status(201).json({ success: true, data: review });
    }
    catch (e) {
        err500(res, e);
    }
});
// ── POST /products/reviews/:reviewId/helpful ──────────────────────────────────
exports.productsRouter.post('/reviews/:reviewId/helpful', jwt_middleware_1.requireAuth, async (req, res) => {
    try {
        const review = await prisma_1.prisma.review.update({
            where: { id: String(req.params.reviewId) },
            data: { helpfulCount: { increment: 1 } },
        });
        res.json({ success: true, data: { helpfulCount: review.helpfulCount } });
    }
    catch (e) {
        err500(res, e);
    }
});
// ── PUT /products/reviews/:reviewId/reply — seller reply ──────────────────────
exports.productsRouter.put('/reviews/:reviewId/reply', jwt_middleware_1.requireAuth, async (req, res) => {
    try {
        const review = await prisma_1.prisma.review.findUnique({
            where: { id: String(req.params.reviewId) },
            include: { product: { select: { seller: { select: { userId: true } } } } },
        });
        if (!review) {
            res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Review không tồn tại.' } });
            return;
        }
        if (review.product.seller.userId !== req.user.userId) {
            res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Chỉ chủ gian hàng mới được phản hồi.' } });
            return;
        }
        const updated = await prisma_1.prisma.review.update({ where: { id: review.id }, data: { sellerReply: String(req.body.reply ?? '') } });
        res.json({ success: true, data: updated });
    }
    catch (e) {
        err500(res, e);
    }
});
// ── GET /products/:slug ───────────────────────────────────────────────────────
exports.productsRouter.get('/:slug', async (req, res) => {
    try {
        const product = await productService.getProductBySlug(String(req.params.slug));
        if (!product) {
            res.status(404).json({ success: false, error: { code: 'PRODUCT_NOT_FOUND', message: 'Sản phẩm không tồn tại.' } });
            return;
        }
        const related = await productService.getRelatedProducts(product.id, product.categoryId);
        res.json({ success: true, data: { product, related } });
    }
    catch (e) {
        err500(res, e);
    }
});
//# sourceMappingURL=products.router.js.map