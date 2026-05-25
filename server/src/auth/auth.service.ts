import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import { prisma } from '../lib/prisma';

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// ─── Token helpers ────────────────────────────────────────────────────────────

function generateAccessToken(userId: string, role: string): string {
  return jwt.sign({ userId, role }, process.env.JWT_SECRET!, { expiresIn: '15m' });
}

function generateRefreshToken(): string {
  return crypto.randomBytes(64).toString('hex');
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

async function saveRefreshToken(userId: string, rawToken: string): Promise<void> {
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 ngày
  await prisma.refreshToken.create({
    data: { userId, tokenHash: hashToken(rawToken), expiresAt },
  });
}

// ─── Register ─────────────────────────────────────────────────────────────────

export async function register(fullName: string, email: string, password: string) {
  if (await prisma.user.findUnique({ where: { email } })) {
    throw Object.assign(new Error('Email đã được sử dụng.'), { code: 'EMAIL_TAKEN', status: 409 });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { fullName, email, passwordHash },
    select: { id: true, email: true, fullName: true, avatarUrl: true, role: true },
  });

  const accessToken = generateAccessToken(user.id, user.role);
  const refreshToken = generateRefreshToken();
  await saveRefreshToken(user.id, refreshToken);

  return { user, accessToken, refreshToken };
}

// ─── Login ────────────────────────────────────────────────────────────────────

export async function login(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user || !user.passwordHash) {
    throw Object.assign(new Error('Email hoặc mật khẩu không đúng.'), { code: 'INVALID_CREDENTIALS', status: 401 });
  }

  const match = await bcrypt.compare(password, user.passwordHash);
  if (!match) {
    throw Object.assign(new Error('Email hoặc mật khẩu không đúng.'), { code: 'INVALID_CREDENTIALS', status: 401 });
  }

  const { passwordHash: _, ...safeUser } = user;

  const accessToken = generateAccessToken(user.id, user.role);
  const refreshToken = generateRefreshToken();
  await saveRefreshToken(user.id, refreshToken);

  return { user: safeUser, accessToken, refreshToken };
}

// ─── Refresh tokens (rotation) ────────────────────────────────────────────────

export async function refreshTokens(rawToken: string) {
  const tokenHash = hashToken(rawToken);
  const stored = await prisma.refreshToken.findUnique({ where: { tokenHash } });

  if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
    // Possible token reuse — revoke all tokens for this user if stored exists
    if (stored) {
      await prisma.refreshToken.updateMany({
        where: { userId: stored.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    throw Object.assign(new Error('Refresh token không hợp lệ.'), { code: 'TOKEN_INVALID', status: 401 });
  }

  // Revoke used token
  await prisma.refreshToken.update({
    where: { tokenHash },
    data: { revokedAt: new Date() },
  });

  const user = await prisma.user.findUniqueOrThrow({
    where: { id: stored.userId },
    select: { id: true, email: true, fullName: true, avatarUrl: true, role: true },
  });

  const newAccessToken = generateAccessToken(user.id, user.role);
  const newRefreshToken = generateRefreshToken();
  await saveRefreshToken(user.id, newRefreshToken);

  return { user, accessToken: newAccessToken, refreshToken: newRefreshToken };
}

// ─── Logout ───────────────────────────────────────────────────────────────────

export async function logout(rawToken: string): Promise<void> {
  if (!rawToken) return;
  const tokenHash = hashToken(rawToken);
  await prisma.refreshToken.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

// ─── Google OAuth ─────────────────────────────────────────────────────────────

export async function googleAuth(idToken: string) {
  const ticket = await googleClient.verifyIdToken({
    idToken,
    audience: process.env.GOOGLE_CLIENT_ID!,
  });

  const payload = ticket.getPayload();
  if (!payload?.email) {
    throw Object.assign(new Error('Google token không hợp lệ.'), { code: 'TOKEN_INVALID', status: 401 });
  }

  const { sub: googleId, email, name, picture } = payload;

  let user = await prisma.user.findFirst({
    where: { OR: [{ googleId }, { email }] },
  });

  if (!user) {
    user = await prisma.user.create({
      data: { googleId, email, fullName: name ?? email, avatarUrl: picture },
    });
  } else if (!user.googleId) {
    user = await prisma.user.update({
      where: { id: user.id },
      data: { googleId, avatarUrl: picture ?? user.avatarUrl },
    });
  }

  const { passwordHash: _, ...safeUser } = user;

  const accessToken = generateAccessToken(user.id, user.role);
  const refreshToken = generateRefreshToken();
  await saveRefreshToken(user.id, refreshToken);

  return { user: safeUser, accessToken, refreshToken };
}
