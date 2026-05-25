import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/jwt.middleware';
import { prisma } from '../lib/prisma';
import * as authService from './auth.service';

export const authRouter = Router();

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 ngày
  path: '/',
};

function handleError(res: Response, err: unknown): void {
  const e = err as { message: string; code?: string; status?: number };
  res.status(e.status ?? 500).json({
    success: false,
    error: { code: e.code ?? 'INTERNAL_ERROR', message: e.message },
  });
}

// POST /api/v1/auth/register
authRouter.post('/register', async (req: Request, res: Response) => {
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
  } catch (err) {
    handleError(res, err);
  }
});

// POST /api/v1/auth/login
authRouter.post('/login', async (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Vui lòng nhập email và mật khẩu.' } });
    return;
  }

  try {
    const { user, accessToken, refreshToken } = await authService.login(email, password);
    res.cookie('refreshToken', refreshToken, COOKIE_OPTIONS);
    res.json({ success: true, data: { user, accessToken } });
  } catch (err) {
    handleError(res, err);
  }
});

// POST /api/v1/auth/refresh
authRouter.post('/refresh', async (req: Request, res: Response) => {
  const rawToken = req.cookies?.refreshToken as string | undefined;

  if (!rawToken) {
    res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Không tìm thấy refresh token.' } });
    return;
  }

  try {
    const { user, accessToken, refreshToken } = await authService.refreshTokens(rawToken);
    res.cookie('refreshToken', refreshToken, COOKIE_OPTIONS);
    res.json({ success: true, data: { user, accessToken } });
  } catch (err) {
    res.clearCookie('refreshToken');
    handleError(res, err);
  }
});

// POST /api/v1/auth/logout
authRouter.post('/logout', async (req: Request, res: Response) => {
  const rawToken = req.cookies?.refreshToken as string | undefined;
  if (rawToken) {
    await authService.logout(rawToken).catch(() => {});
  }
  res.clearCookie('refreshToken');
  res.json({ success: true, data: null });
});

// POST /api/v1/auth/google
authRouter.post('/google', async (req: Request, res: Response) => {
  const { idToken } = req.body;

  if (!idToken) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Thiếu idToken.' } });
    return;
  }

  try {
    const { user, accessToken, refreshToken } = await authService.googleAuth(idToken);
    res.cookie('refreshToken', refreshToken, COOKIE_OPTIONS);
    res.json({ success: true, data: { user, accessToken } });
  } catch (err) {
    handleError(res, err);
  }
});

// GET /api/v1/auth/me
authRouter.get('/me', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      select: { id: true, email: true, fullName: true, avatarUrl: true, role: true, phone: true, createdAt: true },
    });
    if (!user) {
      res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Người dùng không tồn tại.' } });
      return;
    }
    res.json({ success: true, data: user });
  } catch (err) {
    handleError(res, err);
  }
});
