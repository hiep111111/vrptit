import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/jwt.middleware';
import { io } from '../index';
import * as svc from './orders.service';

export const ordersRouter = Router();

function handleErr(err: unknown, res: Response): void {
  const e = err as { code?: string; status?: number; message?: string };
  res.status(e.status ?? 500).json({
    success: false,
    error: { code: e.code ?? 'INTERNAL_ERROR', message: e.message ?? 'Lỗi server.' },
  });
}

// ── POST /orders — create order ───────────────────────────────────────────────
ordersRouter.post('/', requireAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const order = await svc.createOrder(req.user!.userId, req.body);
    res.status(201).json({ success: true, data: order });
  } catch (err) { handleErr(err, res); }
});

// ── GET /orders — list my orders ──────────────────────────────────────────────
ordersRouter.get('/', requireAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const orders = await svc.getMyOrders(req.user!.userId);
    res.json({ success: true, data: orders });
  } catch (err) { handleErr(err, res); }
});

// ── GET /orders/payment/vnpay-return — VNPay redirects here ──────────────────
// NOTE: must be declared BEFORE /:id to avoid route conflict
ordersRouter.get('/payment/vnpay-return', async (req: Request, res: Response): Promise<void> => {
  try {
    const query = req.query as Record<string, string>;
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
      io.to(`user:${order.userId}`).emit('order:updated', { orderId, status: order.status, paymentStatus: order.paymentStatus });
    }

    res.json({ success: true, data: { responseCode, orderId, valid } });
  } catch (err) { handleErr(err, res); }
});

// ── GET /orders/:id — order detail ───────────────────────────────────────────
ordersRouter.get('/:id', requireAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const order = await svc.getOrderById(String(req.params.id), req.user!.userId);
    res.json({ success: true, data: order });
  } catch (err) { handleErr(err, res); }
});

// ── POST /orders/:id/payment — initiate VNPay payment ────────────────────────
ordersRouter.post('/:id/payment', requireAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const order = await svc.getOrderById(String(req.params.id), req.user!.userId);

    if (order.paymentStatus === 'paid') {
      res.status(400).json({ success: false, error: { code: 'ALREADY_PAID', message: 'Đơn hàng đã được thanh toán.' } });
      return;
    }

    const ipAddr =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.socket.remoteAddress ||
      '127.0.0.1';

    const paymentUrl = svc.buildVNPayUrl(
      order.id,
      Number(order.totalAmount),
      ipAddr,
      `Thanh toan don hang ${order.id.slice(0, 8)}`
    );

    res.json({ success: true, data: { paymentUrl } });
  } catch (err) { handleErr(err, res); }
});

// ── POST /orders/:id/cancel ───────────────────────────────────────────────────
ordersRouter.post('/:id/cancel', requireAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const order = await svc.cancelOrder(String(req.params.id), req.user!.userId);
    io.to(`user:${req.user!.userId}`).emit('order:updated', { orderId: order.id, status: order.status });
    res.json({ success: true, data: order });
  } catch (err) { handleErr(err, res); }
});
