"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.io = void 0;
require("dotenv/config");
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const http_1 = __importDefault(require("http"));
const socket_io_1 = require("socket.io");
const auth_router_1 = require("./auth/auth.router");
const products_router_1 = require("./products/products.router");
const coupons_router_1 = require("./coupons/coupons.router");
const sellers_router_1 = require("./sellers/sellers.router");
const admin_router_1 = require("./admin/admin.router");
const rooms_router_1 = require("./rooms/rooms.router");
const orders_router_1 = require("./orders/orders.router");
const users_router_1 = require("./users/users.router");
const products_service_1 = require("./products/products.service");
const app = (0, express_1.default)();
const httpServer = http_1.default.createServer(app);
// ─── Socket.io ────────────────────────────────────────────────────────────────
exports.io = new socket_io_1.Server(httpServer, {
    cors: {
        origin: process.env.CLIENT_URL ?? 'http://localhost:5173',
        credentials: true,
    },
});
exports.io.on('connection', (socket) => {
    const userId = socket.handshake.query.userId;
    if (userId)
        socket.join(`user:${userId}`);
});
// ─── Middleware ───────────────────────────────────────────────────────────────
app.use((0, cors_1.default)({
    origin: process.env.CLIENT_URL ?? 'http://localhost:5173',
    credentials: true,
}));
app.use(express_1.default.json({ limit: '2mb' }));
app.use((0, cookie_parser_1.default)());
// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/v1/auth', auth_router_1.authRouter);
app.use('/api/v1/products', products_router_1.productsRouter);
app.use('/api/v1/coupons', coupons_router_1.couponsRouter);
app.use('/api/v1/sellers', sellers_router_1.sellersRouter);
app.use('/api/v1/admin', admin_router_1.adminRouter);
app.use('/api/v1/rooms', rooms_router_1.roomsRouter);
app.use('/api/v1/orders', orders_router_1.ordersRouter);
app.use('/api/v1/users', users_router_1.usersRouter);
// ─── Health ───────────────────────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
});
// ─── 404 / Error handlers ─────────────────────────────────────────────────────
app.use((_req, res) => {
    res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Endpoint không tồn tại.' } });
});
app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Lỗi server.' } });
});
// ─── Start ────────────────────────────────────────────────────────────────────
const PORT = Number(process.env.PORT ?? 3001);
httpServer.listen(PORT, async () => {
    console.log(`\n  Furniture Marketplace API`);
    console.log(`  Server: http://localhost:${PORT}`);
    console.log(`  API:    http://localhost:${PORT}/api/v1\n`);
    await (0, products_service_1.seedInitialData)().catch(console.error);
});
//# sourceMappingURL=index.js.map