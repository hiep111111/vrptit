import { Router, Request, Response } from 'express';
import { requireAuth, requireRole } from '../middleware/jwt.middleware';
import * as svc from './admin.service';

export const adminRouter = Router();

// Tất cả admin routes đều cần auth + role admin
adminRouter.use(requireAuth, requireRole('admin'));

// ─── Stats ────────────────────────────────────────────────────────────────────

adminRouter.get('/stats', async (_req: Request, res: Response) => {
  try {
    const stats = await svc.getStats();
    res.json({ success: true, data: stats });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
  }
});

// ─── Sellers ──────────────────────────────────────────────────────────────────

adminRouter.get('/sellers', async (req: Request, res: Response) => {
  try {
    const sellers = await svc.getSellers(req.query.status as string | undefined);
    res.json({ success: true, data: sellers });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
  }
});

adminRouter.put('/sellers/:id/status', async (req: Request, res: Response) => {
  const { status } = req.body as { status?: string };
  if (!['active', 'suspended', 'pending'].includes(status ?? '')) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Trạng thái không hợp lệ.' } });
    return;
  }
  try {
    const seller = await svc.updateSellerStatus(String(req.params.id), status as 'active' | 'suspended' | 'pending');
    res.json({ success: true, data: seller });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
  }
});

// ─── Categories ───────────────────────────────────────────────────────────────

adminRouter.get('/categories', async (_req: Request, res: Response) => {
  try {
    const cats = await svc.getCategories();
    res.json({ success: true, data: cats });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
  }
});

// ─── Products ─────────────────────────────────────────────────────────────────

adminRouter.get('/products', async (req: Request, res: Response) => {
  try {
    const page = req.query.page ? Number(req.query.page) : 1;
    const result = await svc.getAdminProducts(page, 20, req.query.status as string | undefined);
    res.json({ success: true, data: result.products, meta: { page: result.page, limit: result.limit, total: result.total } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
  }
});

adminRouter.post('/products', async (req: Request, res: Response) => {
  const { name, sellerId, categoryId, price } = req.body as { name?: string; sellerId?: string; categoryId?: string; price?: number };
  if (!name || !sellerId || !categoryId || price === undefined) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Thiếu thông tin bắt buộc (name, sellerId, categoryId, price).' } });
    return;
  }
  try {
    const product = await svc.createAdminProduct(req.body);
    res.status(201).json({ success: true, data: product });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
  }
});

adminRouter.get('/products/:id/images', async (req: Request, res: Response) => {
  try {
    const images = await svc.getProductImages(String(req.params.id));
    res.json({ success: true, data: images });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
  }
});

adminRouter.post('/products/:id/images', async (req: Request, res: Response) => {
  const { url, isPrimary } = req.body as { url?: string; isPrimary?: boolean };
  if (!url) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Thiếu url.' } });
    return;
  }
  try {
    const image = await svc.addProductImage(String(req.params.id), url, isPrimary ?? false);
    res.status(201).json({ success: true, data: image });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
  }
});

adminRouter.delete('/products/:id/images/:imageId', async (req: Request, res: Response) => {
  try {
    await svc.deleteProductImage(String(req.params.imageId));
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
  }
});

adminRouter.put('/products/:id/images/:imageId/primary', async (req: Request, res: Response) => {
  try {
    await svc.setProductImagePrimary(String(req.params.imageId), String(req.params.id));
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
  }
});

adminRouter.put('/products/:id', async (req: Request, res: Response) => {
  try {
    await svc.updateAdminProduct(String(req.params.id), req.body);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
  }
});

adminRouter.put('/products/:id/status', async (req: Request, res: Response) => {
  const { status } = req.body as { status?: string };
  if (!['active', 'inactive', 'draft'].includes(status ?? '')) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Trạng thái không hợp lệ.' } });
    return;
  }
  try {
    const product = await svc.updateProductStatus(String(req.params.id), status as 'active' | 'inactive' | 'draft');
    res.json({ success: true, data: product });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
  }
});

// ─── Coupons ──────────────────────────────────────────────────────────────────

adminRouter.get('/coupons', async (_req: Request, res: Response) => {
  try {
    const coupons = await svc.getCoupons();
    res.json({ success: true, data: coupons });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
  }
});

adminRouter.post('/coupons', async (req: Request, res: Response) => {
  const { code, type, value } = req.body as { code?: string; type?: string; value?: number };
  if (!code || !type || value === undefined) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Thiếu thông tin coupon.' } });
    return;
  }
  try {
    const coupon = await svc.createCoupon(req.body);
    res.status(201).json({ success: true, data: coupon });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
  }
});

adminRouter.put('/coupons/:id/toggle', async (req: Request, res: Response) => {
  const { isActive } = req.body as { isActive?: boolean };
  if (typeof isActive !== 'boolean') {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'isActive phải là boolean.' } });
    return;
  }
  try {
    const coupon = await svc.toggleCoupon(String(req.params.id), isActive);
    res.json({ success: true, data: coupon });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
  }
});
