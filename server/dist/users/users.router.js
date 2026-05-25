"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.usersRouter = void 0;
const express_1 = require("express");
const jwt_middleware_1 = require("../middleware/jwt.middleware");
const prisma_1 = require("../lib/prisma");
exports.usersRouter = (0, express_1.Router)();
function handleErr(err, res) {
    console.error(err);
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
}
// ── GET /users/me ─────────────────────────────────────────────────────────────
exports.usersRouter.get('/me', jwt_middleware_1.requireAuth, async (req, res) => {
    try {
        const user = await prisma_1.prisma.user.findUnique({
            where: { id: req.user.userId },
            select: { id: true, email: true, fullName: true, avatarUrl: true, phone: true, role: true, createdAt: true },
        });
        if (!user) {
            res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Người dùng không tồn tại.' } });
            return;
        }
        res.json({ success: true, data: user });
    }
    catch (err) {
        handleErr(err, res);
    }
});
// ── PUT /users/me ─────────────────────────────────────────────────────────────
exports.usersRouter.put('/me', jwt_middleware_1.requireAuth, async (req, res) => {
    try {
        const { fullName, phone, avatarUrl } = req.body;
        const user = await prisma_1.prisma.user.update({
            where: { id: req.user.userId },
            data: {
                ...(fullName !== undefined && { fullName }),
                ...(phone !== undefined && { phone }),
                ...(avatarUrl !== undefined && { avatarUrl }),
            },
            select: { id: true, email: true, fullName: true, avatarUrl: true, phone: true, role: true },
        });
        res.json({ success: true, data: user });
    }
    catch (err) {
        handleErr(err, res);
    }
});
// ── GET /users/me/addresses ───────────────────────────────────────────────────
exports.usersRouter.get('/me/addresses', jwt_middleware_1.requireAuth, async (req, res) => {
    try {
        const addresses = await prisma_1.prisma.address.findMany({
            where: { userId: req.user.userId },
            orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
        });
        res.json({ success: true, data: addresses });
    }
    catch (err) {
        handleErr(err, res);
    }
});
// ── POST /users/me/addresses ──────────────────────────────────────────────────
exports.usersRouter.post('/me/addresses', jwt_middleware_1.requireAuth, async (req, res) => {
    try {
        const { fullName, phone, addressLine, ward, district, city, isDefault } = req.body;
        if (!fullName || !phone || !addressLine || !district || !city) {
            res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Thiếu thông tin địa chỉ.' } });
            return;
        }
        const userId = req.user.userId;
        // If this is the default, unset others
        if (isDefault) {
            await prisma_1.prisma.address.updateMany({ where: { userId }, data: { isDefault: false } });
        }
        // If no existing addresses, auto-set as default
        const existingCount = await prisma_1.prisma.address.count({ where: { userId } });
        const address = await prisma_1.prisma.address.create({
            data: { userId, fullName, phone, addressLine, ward, district, city, isDefault: isDefault || existingCount === 0 },
        });
        res.status(201).json({ success: true, data: address });
    }
    catch (err) {
        handleErr(err, res);
    }
});
// ── PUT /users/me/addresses/:id ───────────────────────────────────────────────
exports.usersRouter.put('/me/addresses/:id', jwt_middleware_1.requireAuth, async (req, res) => {
    try {
        const id = String(req.params.id);
        const userId = req.user.userId;
        const existing = await prisma_1.prisma.address.findUnique({ where: { id } });
        if (!existing || existing.userId !== userId) {
            res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Địa chỉ không tồn tại.' } });
            return;
        }
        const { fullName, phone, addressLine, ward, district, city } = req.body;
        const updated = await prisma_1.prisma.address.update({
            where: { id },
            data: {
                ...(fullName !== undefined && { fullName }),
                ...(phone !== undefined && { phone }),
                ...(addressLine !== undefined && { addressLine }),
                ...(ward !== undefined && { ward }),
                ...(district !== undefined && { district }),
                ...(city !== undefined && { city }),
            },
        });
        res.json({ success: true, data: updated });
    }
    catch (err) {
        handleErr(err, res);
    }
});
// ── PUT /users/me/addresses/:id/default ──────────────────────────────────────
exports.usersRouter.put('/me/addresses/:id/default', jwt_middleware_1.requireAuth, async (req, res) => {
    try {
        const id = String(req.params.id);
        const userId = req.user.userId;
        const existing = await prisma_1.prisma.address.findUnique({ where: { id } });
        if (!existing || existing.userId !== userId) {
            res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Địa chỉ không tồn tại.' } });
            return;
        }
        await prisma_1.prisma.$transaction([
            prisma_1.prisma.address.updateMany({ where: { userId }, data: { isDefault: false } }),
            prisma_1.prisma.address.update({ where: { id }, data: { isDefault: true } }),
        ]);
        res.json({ success: true, data: null });
    }
    catch (err) {
        handleErr(err, res);
    }
});
// ── DELETE /users/me/addresses/:id ───────────────────────────────────────────
exports.usersRouter.delete('/me/addresses/:id', jwt_middleware_1.requireAuth, async (req, res) => {
    try {
        const id = String(req.params.id);
        const userId = req.user.userId;
        const existing = await prisma_1.prisma.address.findUnique({ where: { id } });
        if (!existing || existing.userId !== userId) {
            res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Địa chỉ không tồn tại.' } });
            return;
        }
        await prisma_1.prisma.address.delete({ where: { id } });
        res.json({ success: true, data: null });
    }
    catch (err) {
        handleErr(err, res);
    }
});
//# sourceMappingURL=users.router.js.map