import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/jwt.middleware';
import { prisma } from '../lib/prisma';

export const roomsRouter = Router();

// ── GET /rooms — list my designs ─────────────────────────────────────────────
roomsRouter.get('/', requireAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const designs = await prisma.roomDesign.findMany({
      where: { userId: req.user!.userId },
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true, name: true, roomType: true, thumbnailUrl: true,
        isPublic: true, shareToken: true, totalPrice: true,
        likeCount: true, createdAt: true, updatedAt: true,
      },
    });
    res.json({ success: true, data: designs });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
  }
});

// ── POST /rooms — create design ───────────────────────────────────────────────
roomsRouter.post('/', requireAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, roomType, wallsJson, furnitureJson, thumbnailUrl, isPublic, totalPrice } = req.body;

    const design = await prisma.roomDesign.create({
      data: {
        userId: req.user!.userId,
        name: name ?? 'Thiết kế mới',
        roomType: roomType ?? null,
        wallsJson: wallsJson ?? undefined,
        furnitureJson: furnitureJson ?? undefined,
        thumbnailUrl: thumbnailUrl ?? null,
        isPublic: isPublic ?? false,
        totalPrice: totalPrice ?? 0,
      },
    });

    res.status(201).json({ success: true, data: design });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
  }
});

// ── GET /rooms/shared/:token — public view ────────────────────────────────────
roomsRouter.get('/shared/:token', async (req: Request, res: Response): Promise<void> => {
  try {
    const token = String(req.params.token);
    const design = await prisma.roomDesign.findUnique({
      where: { shareToken: token },
      include: { user: { select: { fullName: true, avatarUrl: true } } },
    });

    if (!design || !design.isPublic) {
      res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Thiết kế không tồn tại hoặc không công khai.' } });
      return;
    }

    res.json({ success: true, data: design });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
  }
});

// ── GET /rooms/:id — get one design ──────────────────────────────────────────
roomsRouter.get('/:id', requireAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    const design = await prisma.roomDesign.findUnique({ where: { id } });

    if (!design) {
      res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Thiết kế không tồn tại.' } });
      return;
    }

    if (design.userId !== req.user!.userId) {
      res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Không có quyền xem thiết kế này.' } });
      return;
    }

    res.json({ success: true, data: design });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
  }
});

// ── PUT /rooms/:id — update design ───────────────────────────────────────────
roomsRouter.put('/:id', requireAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.roomDesign.findUnique({ where: { id } });

    if (!existing) {
      res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Thiết kế không tồn tại.' } });
      return;
    }

    if (existing.userId !== req.user!.userId) {
      res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Không có quyền chỉnh sửa thiết kế này.' } });
      return;
    }

    const { name, roomType, wallsJson, furnitureJson, thumbnailUrl, isPublic, totalPrice } = req.body;

    const updated = await prisma.roomDesign.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(roomType !== undefined && { roomType }),
        ...(wallsJson !== undefined && { wallsJson }),
        ...(furnitureJson !== undefined && { furnitureJson }),
        ...(thumbnailUrl !== undefined && { thumbnailUrl }),
        ...(isPublic !== undefined && { isPublic }),
        ...(totalPrice !== undefined && { totalPrice }),
      },
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
  }
});

// ── DELETE /rooms/:id ─────────────────────────────────────────────────────────
roomsRouter.delete('/:id', requireAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.roomDesign.findUnique({ where: { id } });

    if (!existing) {
      res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Thiết kế không tồn tại.' } });
      return;
    }

    if (existing.userId !== req.user!.userId) {
      res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Không có quyền xóa thiết kế này.' } });
      return;
    }

    await prisma.roomDesign.delete({ where: { id } });
    res.json({ success: true, data: null });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
  }
});
