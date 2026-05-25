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
exports.adminRouter = void 0;
const express_1 = require("express");
const jwt_middleware_1 = require("../middleware/jwt.middleware");
const svc = __importStar(require("./admin.service"));
exports.adminRouter = (0, express_1.Router)();
// Tất cả admin routes đều cần auth + role admin
exports.adminRouter.use(jwt_middleware_1.requireAuth, (0, jwt_middleware_1.requireRole)('admin'));
// ─── Stats ────────────────────────────────────────────────────────────────────
exports.adminRouter.get('/stats', async (_req, res) => {
    try {
        const stats = await svc.getStats();
        res.json({ success: true, data: stats });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
    }
});
// ─── Sellers ──────────────────────────────────────────────────────────────────
exports.adminRouter.get('/sellers', async (req, res) => {
    try {
        const sellers = await svc.getSellers(req.query.status);
        res.json({ success: true, data: sellers });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
    }
});
exports.adminRouter.put('/sellers/:id/status', async (req, res) => {
    const { status } = req.body;
    if (!['active', 'suspended', 'pending'].includes(status ?? '')) {
        res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Trạng thái không hợp lệ.' } });
        return;
    }
    try {
        const seller = await svc.updateSellerStatus(req.params.id, status);
        res.json({ success: true, data: seller });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
    }
});
// ─── Products ─────────────────────────────────────────────────────────────────
exports.adminRouter.get('/products', async (req, res) => {
    try {
        const page = req.query.page ? Number(req.query.page) : 1;
        const result = await svc.getAdminProducts(page, 20, req.query.status);
        res.json({ success: true, data: result.products, meta: { page: result.page, limit: result.limit, total: result.total } });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
    }
});
exports.adminRouter.put('/products/:id/status', async (req, res) => {
    const { status } = req.body;
    if (!['active', 'inactive', 'draft'].includes(status ?? '')) {
        res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Trạng thái không hợp lệ.' } });
        return;
    }
    try {
        const product = await svc.updateProductStatus(req.params.id, status);
        res.json({ success: true, data: product });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
    }
});
// ─── Coupons ──────────────────────────────────────────────────────────────────
exports.adminRouter.get('/coupons', async (_req, res) => {
    try {
        const coupons = await svc.getCoupons();
        res.json({ success: true, data: coupons });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
    }
});
exports.adminRouter.post('/coupons', async (req, res) => {
    const { code, type, value } = req.body;
    if (!code || !type || value === undefined) {
        res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Thiếu thông tin coupon.' } });
        return;
    }
    try {
        const coupon = await svc.createCoupon(req.body);
        res.status(201).json({ success: true, data: coupon });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
    }
});
exports.adminRouter.put('/coupons/:id/toggle', async (req, res) => {
    const { isActive } = req.body;
    if (typeof isActive !== 'boolean') {
        res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'isActive phải là boolean.' } });
        return;
    }
    try {
        const coupon = await svc.toggleCoupon(req.params.id, isActive);
        res.json({ success: true, data: coupon });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
    }
});
//# sourceMappingURL=admin.router.js.map