"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.roomsRouter = void 0;
const express_1 = require("express");
const jwt_middleware_1 = require("../middleware/jwt.middleware");
const prisma_1 = require("../lib/prisma");
exports.roomsRouter = (0, express_1.Router)();
// ── GET /rooms — list my designs ─────────────────────────────────────────────
exports.roomsRouter.get('/', jwt_middleware_1.requireAuth, async (req, res) => {
    try {
        const designs = await prisma_1.prisma.roomDesign.findMany({
            where: { userId: req.user.userId },
            orderBy: { updatedAt: 'desc' },
            select: {
                id: true, name: true, roomType: true, thumbnailUrl: true,
                isPublic: true, shareToken: true, totalPrice: true,
                likeCount: true, createdAt: true, updatedAt: true,
            },
        });
        res.json({ success: true, data: designs });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
    }
});
// ── POST /rooms — create design ───────────────────────────────────────────────
exports.roomsRouter.post('/', jwt_middleware_1.requireAuth, async (req, res) => {
    try {
        const { name, roomType, wallsJson, furnitureJson, thumbnailUrl, isPublic, totalPrice } = req.body;
        const design = await prisma_1.prisma.roomDesign.create({
            data: {
                userId: req.user.userId,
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
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
    }
});
// ── GET /rooms/shared/:token — public view ────────────────────────────────────
exports.roomsRouter.get('/shared/:token', async (req, res) => {
    try {
        const token = String(req.params.token);
        const design = await prisma_1.prisma.roomDesign.findUnique({
            where: { shareToken: token },
            include: { user: { select: { fullName: true, avatarUrl: true } } },
        });
        if (!design || !design.isPublic) {
            res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Thiết kế không tồn tại hoặc không công khai.' } });
            return;
        }
        res.json({ success: true, data: design });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
    }
});
// ── GET /rooms/:id — get one design ──────────────────────────────────────────
exports.roomsRouter.get('/:id', jwt_middleware_1.requireAuth, async (req, res) => {
    try {
        const id = String(req.params.id);
        const design = await prisma_1.prisma.roomDesign.findUnique({ where: { id } });
        if (!design) {
            res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Thiết kế không tồn tại.' } });
            return;
        }
        if (design.userId !== req.user.userId) {
            res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Không có quyền xem thiết kế này.' } });
            return;
        }
        res.json({ success: true, data: design });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
    }
});
// ── PUT /rooms/:id — update design ───────────────────────────────────────────
exports.roomsRouter.put('/:id', jwt_middleware_1.requireAuth, async (req, res) => {
    try {
        const id = String(req.params.id);
        const existing = await prisma_1.prisma.roomDesign.findUnique({ where: { id } });
        if (!existing) {
            res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Thiết kế không tồn tại.' } });
            return;
        }
        if (existing.userId !== req.user.userId) {
            res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Không có quyền chỉnh sửa thiết kế này.' } });
            return;
        }
        const { name, roomType, wallsJson, furnitureJson, thumbnailUrl, isPublic, totalPrice } = req.body;
        const updated = await prisma_1.prisma.roomDesign.update({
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
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
    }
});
// ── DELETE /rooms/:id ─────────────────────────────────────────────────────────
exports.roomsRouter.delete('/:id', jwt_middleware_1.requireAuth, async (req, res) => {
    try {
        const id = String(req.params.id);
        const existing = await prisma_1.prisma.roomDesign.findUnique({ where: { id } });
        if (!existing) {
            res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Thiết kế không tồn tại.' } });
            return;
        }
        if (existing.userId !== req.user.userId) {
            res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Không có quyền xóa thiết kế này.' } });
            return;
        }
        await prisma_1.prisma.roomDesign.delete({ where: { id } });
        res.json({ success: true, data: null });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
    }
});
//# sourceMappingURL=rooms.router.js.map