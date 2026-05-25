import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/jwt.middleware';
import { prisma } from '../lib/prisma';

export const usersRouter = Router();

function handleErr(err: unknown, res: Response): void {
  console.error(err);
  res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
}

// ── GET /users/me ─────────────────────────────────────────────────────────────
usersRouter.get('/me', requireAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      select: { id: true, email: true, fullName: true, avatarUrl: true, phone: true, role: true, createdAt: true },
    });
    if (!user) { res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Người dùng không tồn tại.' } }); return; }
    res.json({ success: true, data: user });
  } catch (err) { handleErr(err, res); }
});

// ── PUT /users/me ─────────────────────────────────────────────────────────────
usersRouter.put('/me', requireAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const { fullName, phone, avatarUrl } = req.body;
    const user = await prisma.user.update({
      where: { id: req.user!.userId },
      data: {
        ...(fullName  !== undefined && { fullName }),
        ...(phone     !== undefined && { phone }),
        ...(avatarUrl !== undefined && { avatarUrl }),
      },
      select: { id: true, email: true, fullName: true, avatarUrl: true, phone: true, role: true },
    });
    res.json({ success: true, data: user });
  } catch (err) { handleErr(err, res); }
});

// ── GET /users/me/addresses ───────────────────────────────────────────────────
usersRouter.get('/me/addresses', requireAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const addresses = await prisma.address.findMany({
      where: { userId: req.user!.userId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
    res.json({ success: true, data: addresses });
  } catch (err) { handleErr(err, res); }
});

// ── POST /users/me/addresses ──────────────────────────────────────────────────
usersRouter.post('/me/addresses', requireAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const { fullName, phone, addressLine, ward, district, city, isDefault } = req.body;
    if (!fullName || !phone || !addressLine || !district || !city) {
      res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Thiếu thông tin địa chỉ.' } });
      return;
    }

    const userId = req.user!.userId;

    // If this is the default, unset others
    if (isDefault) {
      await prisma.address.updateMany({ where: { userId }, data: { isDefault: false } });
    }

    // If no existing addresses, auto-set as default
    const existingCount = await prisma.address.count({ where: { userId } });

    const address = await prisma.address.create({
      data: { userId, fullName, phone, addressLine, ward, district, city, isDefault: isDefault || existingCount === 0 },
    });
    res.status(201).json({ success: true, data: address });
  } catch (err) { handleErr(err, res); }
});

// ── PUT /users/me/addresses/:id ───────────────────────────────────────────────
usersRouter.put('/me/addresses/:id', requireAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    const userId = req.user!.userId;
    const existing = await prisma.address.findUnique({ where: { id } });
    if (!existing || existing.userId !== userId) {
      res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Địa chỉ không tồn tại.' } });
      return;
    }
    const { fullName, phone, addressLine, ward, district, city } = req.body;
    const updated = await prisma.address.update({
      where: { id },
      data: {
        ...(fullName    !== undefined && { fullName }),
        ...(phone       !== undefined && { phone }),
        ...(addressLine !== undefined && { addressLine }),
        ...(ward        !== undefined && { ward }),
        ...(district    !== undefined && { district }),
        ...(city        !== undefined && { city }),
      },
    });
    res.json({ success: true, data: updated });
  } catch (err) { handleErr(err, res); }
});

// ── PUT /users/me/addresses/:id/default ──────────────────────────────────────
usersRouter.put('/me/addresses/:id/default', requireAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    const userId = req.user!.userId;
    const existing = await prisma.address.findUnique({ where: { id } });
    if (!existing || existing.userId !== userId) {
      res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Địa chỉ không tồn tại.' } });
      return;
    }
    await prisma.$transaction([
      prisma.address.updateMany({ where: { userId }, data: { isDefault: false } }),
      prisma.address.update({ where: { id }, data: { isDefault: true } }),
    ]);
    res.json({ success: true, data: null });
  } catch (err) { handleErr(err, res); }
});

// ── DELETE /users/me/addresses/:id ───────────────────────────────────────────
usersRouter.delete('/me/addresses/:id', requireAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    const userId = req.user!.userId;
    const existing = await prisma.address.findUnique({ where: { id } });
    if (!existing || existing.userId !== userId) {
      res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Địa chỉ không tồn tại.' } });
      return;
    }
    await prisma.address.delete({ where: { id } });
    res.json({ success: true, data: null });
  } catch (err) { handleErr(err, res); }
});
