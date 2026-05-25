import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import http from 'http';
import { Server as SocketIO } from 'socket.io';

import path from 'path';
import { authRouter } from './auth/auth.router';
import { productsRouter } from './products/products.router';
import { couponsRouter } from './coupons/coupons.router';
import { sellersRouter } from './sellers/sellers.router';
import { adminRouter } from './admin/admin.router';
import { roomsRouter } from './rooms/rooms.router';
import { ordersRouter } from './orders/orders.router';
import { usersRouter } from './users/users.router';
import { uploadRouter } from './upload/upload.router';
import { seedInitialData } from './products/products.service';

const app = express();
const httpServer = http.createServer(app);

// ─── Socket.io ────────────────────────────────────────────────────────────────
export const io = new SocketIO(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL ?? 'http://localhost:5173',
    credentials: true,
  },
});

io.on('connection', (socket) => {
  const userId = socket.handshake.query.userId as string;
  if (userId) socket.join(`user:${userId}`);
});

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.CLIENT_URL ?? 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());
app.use('/uploads', express.static(path.join(__dirname, '..', '..', 'client', 'public', 'uploads')));

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/v1/upload',   uploadRouter);
app.use('/api/v1/auth',     authRouter);
app.use('/api/v1/products', productsRouter);
app.use('/api/v1/coupons',  couponsRouter);
app.use('/api/v1/sellers',  sellersRouter);
app.use('/api/v1/admin',    adminRouter);
app.use('/api/v1/rooms',    roomsRouter);
app.use('/api/v1/orders',   ordersRouter);
app.use('/api/v1/users',    usersRouter);

// ─── Health ───────────────────────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// ─── 404 / Error handlers ─────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Endpoint không tồn tại.' } });
});

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
});

// ─── Start ────────────────────────────────────────────────────────────────────
const PORT = Number(process.env.PORT ?? 3001);

httpServer.listen(PORT, async () => {
  console.log(`\n  Furniture Marketplace API`);
  console.log(`  Server: http://localhost:${PORT}`);
  console.log(`  API:    http://localhost:${PORT}/api/v1\n`);
  await seedInitialData().catch(console.error);
});
