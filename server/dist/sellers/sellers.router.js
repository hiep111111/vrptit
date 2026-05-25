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
exports.sellersRouter = void 0;
const express_1 = require("express");
const jwt_middleware_1 = require("../middleware/jwt.middleware");
const svc = __importStar(require("./sellers.service"));
exports.sellersRouter = (0, express_1.Router)();
function handleErr(err, res) {
    const code = err.code;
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
exports.sellersRouter.get('/me', jwt_middleware_1.requireAuth, async (req, res) => {
    try {
        const seller = await svc.getMySeller(req.user.userId);
        if (!seller) {
            res.status(404).json({ success: false, error: { code: 'NOT_SELLER', message: 'Bạn chưa đăng ký gian hàng.' } });
            return;
        }
        res.json({ success: true, data: seller });
    }
    catch (err) {
        handleErr(err, res);
    }
});
exports.sellersRouter.put('/me', jwt_middleware_1.requireAuth, async (req, res) => {
    try {
        const seller = await svc.updateSeller(req.user.userId, req.body);
        res.json({ success: true, data: seller });
    }
    catch (err) {
        handleErr(err, res);
    }
});
exports.sellersRouter.get('/me/stats', jwt_middleware_1.requireAuth, async (req, res) => {
    try {
        const stats = await svc.getSellerStats(req.user.userId);
        res.json({ success: true, data: stats });
    }
    catch (err) {
        handleErr(err, res);
    }
});
exports.sellersRouter.get('/me/products', jwt_middleware_1.requireAuth, async (req, res) => {
    try {
        const page = req.query.page ? Number(req.query.page) : 1;
        const result = await svc.getMyProducts(req.user.userId, page);
        res.json({ success: true, data: result.products, meta: { page: result.page, limit: 20, total: result.total } });
    }
    catch (err) {
        handleErr(err, res);
    }
});
exports.sellersRouter.post('/me/products', jwt_middleware_1.requireAuth, async (req, res) => {
    try {
        const product = await svc.addProduct(req.user.userId, req.body);
        res.status(201).json({ success: true, data: product });
    }
    catch (err) {
        handleErr(err, res);
    }
});
exports.sellersRouter.put('/me/products/:id', jwt_middleware_1.requireAuth, async (req, res) => {
    try {
        const product = await svc.updateProduct(req.user.userId, req.params.id, req.body);
        res.json({ success: true, data: product });
    }
    catch (err) {
        handleErr(err, res);
    }
});
exports.sellersRouter.delete('/me/products/:id', jwt_middleware_1.requireAuth, async (req, res) => {
    try {
        await svc.deleteProduct(req.user.userId, req.params.id);
        res.json({ success: true, data: null });
    }
    catch (err) {
        handleErr(err, res);
    }
});
// ─── POST / — Đăng ký gian hàng ──────────────────────────────────────────────
exports.sellersRouter.post('/', jwt_middleware_1.requireAuth, async (req, res) => {
    const { shopName, description } = req.body;
    if (!shopName?.trim()) {
        res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Tên gian hàng là bắt buộc.' } });
        return;
    }
    try {
        const seller = await svc.registerSeller(req.user.userId, { shopName: shopName.trim(), description });
        res.status(201).json({ success: true, data: seller });
    }
    catch (err) {
        handleErr(err, res);
    }
});
// ─── Public: /:slug routes (sau /me để không bị override) ────────────────────
exports.sellersRouter.get('/:slug', async (req, res) => {
    try {
        const seller = await svc.getSellerBySlug(req.params.slug);
        if (!seller) {
            res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Gian hàng không tồn tại.' } });
            return;
        }
        res.json({ success: true, data: seller });
    }
    catch (err) {
        handleErr(err, res);
    }
});
exports.sellersRouter.get('/:slug/products', async (req, res) => {
    try {
        const page = req.query.page ? Number(req.query.page) : 1;
        const result = await svc.getSellerProducts(req.params.slug, page);
        if (!result) {
            res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Gian hàng không tồn tại.' } });
            return;
        }
        res.json({ success: true, data: result.products, meta: { page: result.page, limit: 20, total: result.total } });
    }
    catch (err) {
        handleErr(err, res);
    }
});
//# sourceMappingURL=sellers.router.js.map