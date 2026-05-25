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
exports.ordersRouter = void 0;
const express_1 = require("express");
const jwt_middleware_1 = require("../middleware/jwt.middleware");
const index_1 = require("../index");
const svc = __importStar(require("./orders.service"));
exports.ordersRouter = (0, express_1.Router)();
function handleErr(err, res) {
    const e = err;
    res.status(e.status ?? 500).json({
        success: false,
        error: { code: e.code ?? 'INTERNAL_ERROR', message: e.message ?? 'Lỗi server.' },
    });
}
// ── POST /orders — create order ───────────────────────────────────────────────
exports.ordersRouter.post('/', jwt_middleware_1.requireAuth, async (req, res) => {
    try {
        const order = await svc.createOrder(req.user.userId, req.body);
        res.status(201).json({ success: true, data: order });
    }
    catch (err) {
        handleErr(err, res);
    }
});
// ── GET /orders — list my orders ──────────────────────────────────────────────
exports.ordersRouter.get('/', jwt_middleware_1.requireAuth, async (req, res) => {
    try {
        const orders = await svc.getMyOrders(req.user.userId);
        res.json({ success: true, data: orders });
    }
    catch (err) {
        handleErr(err, res);
    }
});
// ── GET /orders/payment/vnpay-return — VNPay redirects here ──────────────────
// NOTE: must be declared BEFORE /:id to avoid route conflict
exports.ordersRouter.get('/payment/vnpay-return', async (req, res) => {
    try {
        const query = req.query;
        const orderId = query['vnp_TxnRef'];
        const responseCode = query['vnp_ResponseCode'];
        const valid = svc.verifyVNPayReturn(query);
        if (!valid) {
            res.status(400).json({ success: false, error: { code: 'SIGNATURE_INVALID', message: 'Chữ ký không hợp lệ.' } });
            return;
        }
        if (responseCode === '00' && orderId) {
            const order = await svc.confirmVNPayPayment(orderId);
            // Notify client in real-time via Socket.io
            index_1.io.to(`user:${order.userId}`).emit('order:updated', { orderId, status: order.status, paymentStatus: order.paymentStatus });
        }
        res.json({ success: true, data: { responseCode, orderId, valid } });
    }
    catch (err) {
        handleErr(err, res);
    }
});
// ── GET /orders/:id — order detail ───────────────────────────────────────────
exports.ordersRouter.get('/:id', jwt_middleware_1.requireAuth, async (req, res) => {
    try {
        const order = await svc.getOrderById(String(req.params.id), req.user.userId);
        res.json({ success: true, data: order });
    }
    catch (err) {
        handleErr(err, res);
    }
});
// ── POST /orders/:id/payment — initiate VNPay payment ────────────────────────
exports.ordersRouter.post('/:id/payment', jwt_middleware_1.requireAuth, async (req, res) => {
    try {
        const order = await svc.getOrderById(String(req.params.id), req.user.userId);
        if (order.paymentStatus === 'paid') {
            res.status(400).json({ success: false, error: { code: 'ALREADY_PAID', message: 'Đơn hàng đã được thanh toán.' } });
            return;
        }
        const ipAddr = req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
            req.socket.remoteAddress ||
            '127.0.0.1';
        const paymentUrl = svc.buildVNPayUrl(order.id, Number(order.totalAmount), ipAddr, `Thanh toan don hang ${order.id.slice(0, 8)}`);
        res.json({ success: true, data: { paymentUrl } });
    }
    catch (err) {
        handleErr(err, res);
    }
});
// ── POST /orders/:id/cancel ───────────────────────────────────────────────────
exports.ordersRouter.post('/:id/cancel', jwt_middleware_1.requireAuth, async (req, res) => {
    try {
        const order = await svc.cancelOrder(String(req.params.id), req.user.userId);
        index_1.io.to(`user:${req.user.userId}`).emit('order:updated', { orderId: order.id, status: order.status });
        res.json({ success: true, data: order });
    }
    catch (err) {
        handleErr(err, res);
    }
});
//# sourceMappingURL=orders.router.js.map