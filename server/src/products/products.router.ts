import { Router, Request, Response } from 'express';
import * as productService from './products.service';
import { requireAuth } from '../middleware/jwt.middleware';
import { prisma } from '../lib/prisma';
import type { ProductFilters } from '../types';

export const productsRouter = Router();

function err500(res: Response, e: unknown) {
  console.error(e);
  res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
}

// ── GET /products ─────────────────────────────────────────────────────────────
productsRouter.get('/', async (req: Request, res: Response) => {
  try {
    const filters: ProductFilters = {
      q:        req.query.q as string | undefined,
      category: req.query.category as string | undefined,
      style:    req.query.style as string | undefined,
      roomType: req.query.roomType as string | undefined,
      minPrice: req.query.minPrice ? Number(req.query.minPrice) : undefined,
      maxPrice: req.query.maxPrice ? Number(req.query.maxPrice) : undefined,
      maxWidth: req.query.maxWidth ? Number(req.query.maxWidth) : undefined,
      sortBy:   (req.query.sortBy as ProductFilters['sortBy']) ?? 'newest',
      page:     req.query.page ? Number(req.query.page) : 1,
      limit:    req.query.limit ? Math.min(Number(req.query.limit), 50) : 20,
    };
    const result = await productService.getProducts(filters);
    res.json({ success: true, data: result.products, meta: { page: result.page, limit: result.limit, total: result.total } });
  } catch (e) { err500(res, e); }
});

// ── GET /products/categories ──────────────────────────────────────────────────
productsRouter.get('/categories', async (_req: Request, res: Response) => {
  try {
    res.json({ success: true, data: await productService.getCategories() });
  } catch (e) { err500(res, e); }
});

// ── GET /products/recommendations?productId=&style=&categorySlug= ─────────────
productsRouter.get('/recommendations', async (req: Request, res: Response) => {
  try {
    const productId   = String(req.query.productId ?? '');
    const style       = String(req.query.style ?? '');
    const categorySlug = String(req.query.categorySlug ?? '');

    const [completeLook, boughtTogether] = await Promise.all([
      productService.getCompleteLook(productId, style, categorySlug),
      productService.getFrequentlyBoughtTogether(productId),
    ]);

    res.json({ success: true, data: { completeLook, boughtTogether } });
  } catch (e) { err500(res, e); }
});

// ── GET /products/:slug/reviews ───────────────────────────────────────────────
productsRouter.get('/:slug/reviews', async (req: Request, res: Response) => {
  try {
    const product = await prisma.product.findUnique({ where: { slug: String(req.params.slug) }, select: { id: true } });
    if (!product) { res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Sản phẩm không tồn tại.' } }); return; }

    const page  = req.query.page ? Number(req.query.page) : 1;
    const limit = 10;
    const skip  = (page - 1) * limit;

    const [reviews, total] = await prisma.$transaction([
      prisma.review.findMany({
        where: { productId: product.id },
        orderBy: { createdAt: 'desc' },
        skip, take: limit,
        include: {
          user:   { select: { fullName: true, avatarUrl: true } },
          images: { select: { id: true, url: true } },
        },
      }),
      prisma.review.count({ where: { productId: product.id } }),
    ]);

    res.json({ success: true, data: reviews, meta: { page, limit, total } });
  } catch (e) { err500(res, e); }
});

// ── POST /products/:slug/reviews — verified buyer only ────────────────────────
productsRouter.post('/:slug/reviews', requireAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const product = await prisma.product.findUnique({ where: { slug: String(req.params.slug) } });
    if (!product) { res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Sản phẩm không tồn tại.' } }); return; }

    // Find a delivered order item for this user+product that has no review yet
    const orderItem = await prisma.orderItem.findFirst({
      where: {
        productId: product.id,
        order: { userId: req.user!.userId, status: 'delivered' },
        review: null,
      },
    });
    if (!orderItem) {
      res.status(403).json({ success: false, error: { code: 'NOT_VERIFIED_BUYER', message: 'Chỉ người đã mua và nhận hàng mới được đánh giá.' } });
      return;
    }

    const { rating, content } = req.body as { rating: number; content?: string };
    if (!rating || rating < 1 || rating > 5) {
      res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Rating phải từ 1 đến 5.' } });
      return;
    }

    const review = await prisma.review.create({
      data: {
        productId:   product.id,
        userId:      req.user!.userId,
        orderItemId: orderItem.id,
        rating,
        content: content ?? null,
      },
      include: { user: { select: { fullName: true, avatarUrl: true } }, images: true },
    });

    // Recalculate product rating
    const agg = await prisma.review.aggregate({ where: { productId: product.id }, _avg: { rating: true }, _count: true });
    await prisma.product.update({
      where: { id: product.id },
      data: { ratingAvg: agg._avg.rating ?? 0, reviewCount: agg._count },
    });

    res.status(201).json({ success: true, data: review });
  } catch (e) { err500(res, e); }
});

// ── POST /products/reviews/:reviewId/helpful ──────────────────────────────────
productsRouter.post('/reviews/:reviewId/helpful', requireAuth, async (req: Request, res: Response) => {
  try {
    const review = await prisma.review.update({
      where: { id: String(req.params.reviewId) },
      data: { helpfulCount: { increment: 1 } },
    });
    res.json({ success: true, data: { helpfulCount: review.helpfulCount } });
  } catch (e) { err500(res, e); }
});

// ── PUT /products/reviews/:reviewId/reply — seller reply ──────────────────────
productsRouter.put('/reviews/:reviewId/reply', requireAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const review = await prisma.review.findUnique({
      where: { id: String(req.params.reviewId) },
      include: { product: { select: { seller: { select: { userId: true } } } } },
    });
    if (!review) { res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Review không tồn tại.' } }); return; }
    if (review.product.seller.userId !== req.user!.userId) {
      res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Chỉ chủ gian hàng mới được phản hồi.' } });
      return;
    }
    const updated = await prisma.review.update({ where: { id: review.id }, data: { sellerReply: String(req.body.reply ?? '') } });
    res.json({ success: true, data: updated });
  } catch (e) { err500(res, e); }
});

// ── GET /products/:slug ───────────────────────────────────────────────────────
productsRouter.get('/:slug', async (req: Request, res: Response) => {
  try {
    const product = await productService.getProductBySlug(String(req.params.slug));
    if (!product) { res.status(404).json({ success: false, error: { code: 'PRODUCT_NOT_FOUND', message: 'Sản phẩm không tồn tại.' } }); return; }
    const related = await productService.getRelatedProducts(product.id, product.categoryId);
    res.json({ success: true, data: { product, related } });
  } catch (e) { err500(res, e); }
});
