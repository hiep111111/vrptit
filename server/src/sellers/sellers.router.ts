import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/jwt.middleware';
import * as svc from './sellers.service';

export const sellersRouter = Router();

function handleErr(err: unknown, res: Response) {
  const code = (err as { code?: string }).code;
  if (code === 'ALREADY_SELLER')
    return res.status(409).json({ success: false, error: { code, message: 'Bạn đã có gian hàng rồi.' } });
  if (code === 'NOT_SELLER')
    return res.status(404).json({ success: false, error: { code, message: 'Bạn chưa đăng ký gian hàng.' } });
  if (code === 'SELLER_NOT_ACTIVE')
    return res.status(403).json({ success: false, error: { code, message: 'Gian hàng chưa được duyệt.' } });
  if (code === 'NOT_FOUND')
    return res.status(404).json({ success: false, error: { code, message: 'Không tìm thấy.' } });
  console.error(err);
  res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
}

// ─── /me routes (phải khai báo TRƯỚC /:slug để không bị override) ─────────────

sellersRouter.get('/me', requireAuth, async (req: Request, res: Response) => {
  try {
    const seller = await svc.getMySeller(req.user!.userId);
    if (!seller) {
      res.status(404).json({ success: false, error: { code: 'NOT_SELLER', message: 'Bạn chưa đăng ký gian hàng.' } });
      return;
    }
    res.json({ success: true, data: seller });
  } catch (err) { handleErr(err, res); }
});

sellersRouter.put('/me', requireAuth, async (req: Request, res: Response) => {
  try {
    const seller = await svc.updateSeller(req.user!.userId, req.body);
    res.json({ success: true, data: seller });
  } catch (err) { handleErr(err, res); }
});

sellersRouter.get('/me/stats', requireAuth, async (req: Request, res: Response) => {
  try {
    const stats = await svc.getSellerStats(req.user!.userId);
    res.json({ success: true, data: stats });
  } catch (err) { handleErr(err, res); }
});

sellersRouter.get('/me/products', requireAuth, async (req: Request, res: Response) => {
  try {
    const page = req.query.page ? Number(req.query.page) : 1;
    const result = await svc.getMyProducts(req.user!.userId, page);
    res.json({ success: true, data: result.products, meta: { page: result.page, limit: 20, total: result.total } });
  } catch (err) { handleErr(err, res); }
});

sellersRouter.post('/me/products', requireAuth, async (req: Request, res: Response) => {
  try {
    const product = await svc.addProduct(req.user!.userId, req.body);
    res.status(201).json({ success: true, data: product });
  } catch (err) { handleErr(err, res); }
});

sellersRouter.put('/me/products/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const product = await svc.updateProduct(req.user!.userId, req.params.id, req.body);
    res.json({ success: true, data: product });
  } catch (err) { handleErr(err, res); }
});

sellersRouter.delete('/me/products/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    await svc.deleteProduct(req.user!.userId, req.params.id);
    res.json({ success: true, data: null });
  } catch (err) { handleErr(err, res); }
});

// ─── POST / — Đăng ký gian hàng ──────────────────────────────────────────────

sellersRouter.post('/', requireAuth, async (req: Request, res: Response) => {
  const { shopName, description } = req.body as { shopName?: string; description?: string };
  if (!shopName?.trim()) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Tên gian hàng là bắt buộc.' } });
    return;
  }
  try {
    const seller = await svc.registerSeller(req.user!.userId, { shopName: shopName.trim(), description });
    res.status(201).json({ success: true, data: seller });
  } catch (err) { handleErr(err, res); }
});

// ─── Public: /:slug routes (sau /me để không bị override) ────────────────────

sellersRouter.get('/:slug', async (req: Request, res: Response) => {
  try {
    const seller = await svc.getSellerBySlug(req.params.slug);
    if (!seller) {
      res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Gian hàng không tồn tại.' } });
      return;
    }
    res.json({ success: true, data: seller });
  } catch (err) { handleErr(err, res); }
});

sellersRouter.get('/:slug/products', async (req: Request, res: Response) => {
  try {
    const page = req.query.page ? Number(req.query.page) : 1;
    const result = await svc.getSellerProducts(req.params.slug, page);
    if (!result) {
      res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Gian hàng không tồn tại.' } });
      return;
    }
    res.json({ success: true, data: result.products, meta: { page: result.page, limit: 20, total: result.total } });
  } catch (err) { handleErr(err, res); }
});
