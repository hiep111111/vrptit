"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = register;
exports.login = login;
exports.refreshTokens = refreshTokens;
exports.logout = logout;
exports.googleAuth = googleAuth;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const crypto_1 = __importDefault(require("crypto"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const google_auth_library_1 = require("google-auth-library");
const prisma_1 = require("../lib/prisma");
const googleClient = new google_auth_library_1.OAuth2Client(process.env.GOOGLE_CLIENT_ID);
// ─── Token helpers ────────────────────────────────────────────────────────────
function generateAccessToken(userId, role) {
    return jsonwebtoken_1.default.sign({ userId, role }, process.env.JWT_SECRET, { expiresIn: '15m' });
}
function generateRefreshToken() {
    return crypto_1.default.randomBytes(64).toString('hex');
}
function hashToken(token) {
    return crypto_1.default.createHash('sha256').update(token).digest('hex');
}
async function saveRefreshToken(userId, rawToken) {
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 ngày
    await prisma_1.prisma.refreshToken.create({
        data: { userId, tokenHash: hashToken(rawToken), expiresAt },
    });
}
// ─── Register ─────────────────────────────────────────────────────────────────
async function register(fullName, email, password) {
    if (await prisma_1.prisma.user.findUnique({ where: { email } })) {
        throw Object.assign(new Error('Email đã được sử dụng.'), { code: 'EMAIL_TAKEN', status: 409 });
    }
    const passwordHash = await bcryptjs_1.default.hash(password, 10);
    const user = await prisma_1.prisma.user.create({
        data: { fullName, email, passwordHash },
        select: { id: true, email: true, fullName: true, avatarUrl: true, role: true },
    });
    const accessToken = generateAccessToken(user.id, user.role);
    const refreshToken = generateRefreshToken();
    await saveRefreshToken(user.id, refreshToken);
    return { user, accessToken, refreshToken };
}
// ─── Login ────────────────────────────────────────────────────────────────────
async function login(email, password) {
    const user = await prisma_1.prisma.user.findUnique({ where: { email } });
    if (!user || !user.passwordHash) {
        throw Object.assign(new Error('Email hoặc mật khẩu không đúng.'), { code: 'INVALID_CREDENTIALS', status: 401 });
    }
    const match = await bcryptjs_1.default.compare(password, user.passwordHash);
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
async function refreshTokens(rawToken) {
    const tokenHash = hashToken(rawToken);
    const stored = await prisma_1.prisma.refreshToken.findUnique({ where: { tokenHash } });
    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
        // Possible token reuse — revoke all tokens for this user if stored exists
        if (stored) {
            await prisma_1.prisma.refreshToken.updateMany({
                where: { userId: stored.userId, revokedAt: null },
                data: { revokedAt: new Date() },
            });
        }
        throw Object.assign(new Error('Refresh token không hợp lệ.'), { code: 'TOKEN_INVALID', status: 401 });
    }
    // Revoke used token
    await prisma_1.prisma.refreshToken.update({
        where: { tokenHash },
        data: { revokedAt: new Date() },
    });
    const user = await prisma_1.prisma.user.findUniqueOrThrow({
        where: { id: stored.userId },
        select: { id: true, email: true, fullName: true, avatarUrl: true, role: true },
    });
    const newAccessToken = generateAccessToken(user.id, user.role);
    const newRefreshToken = generateRefreshToken();
    await saveRefreshToken(user.id, newRefreshToken);
    return { user, accessToken: newAccessToken, refreshToken: newRefreshToken };
}
// ─── Logout ───────────────────────────────────────────────────────────────────
async function logout(rawToken) {
    if (!rawToken)
        return;
    const tokenHash = hashToken(rawToken);
    await prisma_1.prisma.refreshToken.updateMany({
        where: { tokenHash, revokedAt: null },
        data: { revokedAt: new Date() },
    });
}
// ─── Google OAuth ─────────────────────────────────────────────────────────────
async function googleAuth(idToken) {
    const ticket = await googleClient.verifyIdToken({
        idToken,
        audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    if (!payload?.email) {
        throw Object.assign(new Error('Google token không hợp lệ.'), { code: 'TOKEN_INVALID', status: 401 });
    }
    const { sub: googleId, email, name, picture } = payload;
    let user = await prisma_1.prisma.user.findFirst({
        where: { OR: [{ googleId }, { email }] },
    });
    if (!user) {
        user = await prisma_1.prisma.user.create({
            data: { googleId, email, fullName: name ?? email, avatarUrl: picture },
        });
    }
    else if (!user.googleId) {
        user = await prisma_1.prisma.user.update({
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
//# sourceMappingURL=auth.service.js.map