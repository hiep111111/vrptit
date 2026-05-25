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
exports.authRouter = void 0;
const express_1 = require("express");
const jwt_middleware_1 = require("../middleware/jwt.middleware");
const prisma_1 = require("../lib/prisma");
const authService = __importStar(require("./auth.service"));
exports.authRouter = (0, express_1.Router)();
const COOKIE_OPTIONS = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 ngày
    path: '/',
};
function handleError(res, err) {
    const e = err;
    res.status(e.status ?? 500).json({
        success: false,
        error: { code: e.code ?? 'INTERNAL_ERROR', message: e.message },
    });
}
// POST /api/v1/auth/register
exports.authRouter.post('/register', async (req, res) => {
    const { fullName, email, password } = req.body;
    if (!fullName || !email || !password) {
        res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Vui lòng điền đầy đủ họ tên, email và mật khẩu.' } });
        return;
    }
    if (password.length < 6) {
        res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Mật khẩu phải ít nhất 6 ký tự.' } });
        return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Email không hợp lệ.' } });
        return;
    }
    try {
        const { user, accessToken, refreshToken } = await authService.register(fullName, email, password);
        res.cookie('refreshToken', refreshToken, COOKIE_OPTIONS);
        res.status(201).json({ success: true, data: { user, accessToken } });
    }
    catch (err) {
        handleError(res, err);
    }
});
// POST /api/v1/auth/login
exports.authRouter.post('/login', async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Vui lòng nhập email và mật khẩu.' } });
        return;
    }
    try {
        const { user, accessToken, refreshToken } = await authService.login(email, password);
        res.cookie('refreshToken', refreshToken, COOKIE_OPTIONS);
        res.json({ success: true, data: { user, accessToken } });
    }
    catch (err) {
        handleError(res, err);
    }
});
// POST /api/v1/auth/refresh
exports.authRouter.post('/refresh', async (req, res) => {
    const rawToken = req.cookies?.refreshToken;
    if (!rawToken) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Không tìm thấy refresh token.' } });
        return;
    }
    try {
        const { user, accessToken, refreshToken } = await authService.refreshTokens(rawToken);
        res.cookie('refreshToken', refreshToken, COOKIE_OPTIONS);
        res.json({ success: true, data: { user, accessToken } });
    }
    catch (err) {
        res.clearCookie('refreshToken');
        handleError(res, err);
    }
});
// POST /api/v1/auth/logout
exports.authRouter.post('/logout', async (req, res) => {
    const rawToken = req.cookies?.refreshToken;
    if (rawToken) {
        await authService.logout(rawToken).catch(() => { });
    }
    res.clearCookie('refreshToken');
    res.json({ success: true, data: null });
});
// POST /api/v1/auth/google
exports.authRouter.post('/google', async (req, res) => {
    const { idToken } = req.body;
    if (!idToken) {
        res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Thiếu idToken.' } });
        return;
    }
    try {
        const { user, accessToken, refreshToken } = await authService.googleAuth(idToken);
        res.cookie('refreshToken', refreshToken, COOKIE_OPTIONS);
        res.json({ success: true, data: { user, accessToken } });
    }
    catch (err) {
        handleError(res, err);
    }
});
// GET /api/v1/auth/me
exports.authRouter.get('/me', jwt_middleware_1.requireAuth, async (req, res) => {
    try {
        const user = await prisma_1.prisma.user.findUnique({
            where: { id: req.user.userId },
            select: { id: true, email: true, fullName: true, avatarUrl: true, role: true, phone: true, createdAt: true },
        });
        if (!user) {
            res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Người dùng không tồn tại.' } });
            return;
        }
        res.json({ success: true, data: user });
    }
    catch (err) {
        handleError(res, err);
    }
});
//# sourceMappingURL=auth.router.js.map