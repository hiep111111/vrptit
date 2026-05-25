"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.couponsRouter = void 0;
const express_1 = require("express");
const jwt_middleware_1 = require("../middleware/jwt.middleware");
const prisma_1 = require("../lib/prisma");
exports.couponsRouter = (0, express_1.Router)();
// POST /api/v1/coupons/validate
exports.couponsRouter.post('/validate', jwt_middleware_1.requireAuth, async (req, res) => {
    const { code, orderAmount } = req.body;
    if (!code) {
        res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Vui lòng nhập mã giảm giá.' } });
        return;
    }
    try {
        const coupon = await prisma_1.prisma.coupon.findUnique({ where: { code: code.toUpperCase() } });
        if (!coupon || !coupon.isActive) {
            res.status(404).json({ success: false, error: { code: 'COUPON_INVALID', message: 'Mã giảm giá không hợp lệ.' } });
            return;
        }
        if (coupon.expiresAt && coupon.expiresAt < new Date()) {
            res.status(400).json({ success: false, error: { code: 'COUPON_EXPIRED', message: 'Mã giảm giá đã hết hạn.' } });
            return;
        }
        if (coupon.maxUses && coupon.usedCount >= coupon.maxUses) {
            res.status(400).json({ success: false, error: { code: 'COUPON_EXHAUSTED', message: 'Mã giảm giá đã hết lượt sử dụng.' } });
            return;
        }
        // Kiểm tra user đã dùng coupon này chưa
        const alreadyUsed = await prisma_1.prisma.couponUser.findUnique({
            where: { couponId_userId: { couponId: coupon.id, userId: req.user.userId } },
        });
        if (alreadyUsed) {
            res.status(400).json({ success: false, error: { code: 'COUPON_ALREADY_USED', message: 'Bạn đã sử dụng mã giảm giá này rồi.' } });
            return;
        }
        // Kiểm tra giá trị đơn tối thiểu
        if (coupon.minOrderAmount && orderAmount < Number(coupon.minOrderAmount)) {
            res.status(400).json({
                success: false,
                error: {
                    code: 'COUPON_MIN_ORDER',
                    message: `Đơn hàng tối thiểu ${Number(coupon.minOrderAmount).toLocaleString('vi-VN')}đ để dùng mã này.`,
                },
            });
            return;
        }
        // Tính tiền giảm
        let discountAmount;
        if (coupon.type === 'percentage') {
            discountAmount = Math.round(orderAmount * (Number(coupon.value) / 100));
        }
        else {
            discountAmount = Math.min(Number(coupon.value), orderAmount);
        }
        res.json({
            success: true,
            data: {
                couponId: coupon.id,
                code: coupon.code,
                type: coupon.type,
                value: Number(coupon.value),
                discountAmount,
            },
        });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
    }
});
//# sourceMappingURL=coupons.router.js.map