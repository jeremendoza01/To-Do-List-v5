import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { withTransaction } from '../config/database.js';
import { userModel } from '../models/user.model.js';
import { refreshTokenModel } from '../models/refreshToken.model.js';
import { AppError } from '../utils/AppError.js';
import { USERNAME_PATTERN, EMAIL_PATTERN } from '../utils/validators.js';

const BCRYPT_COST = 10;
export const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 días

function getJwtSecret() {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new AppError(
            'JWT_SECRET no está configurado en las variables de entorno.',
            500,
            'SERVER_MISCONFIGURED'
        );
    }
    return secret;
}

function hashToken(rawToken) {
    return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function generateOpaqueRefreshToken() {
    return crypto.randomBytes(64).toString('hex');
}

function signAccessToken(user) {
    const payload = {
        sub: user.id,
        username: user.username,
        role: user.role || 'USER',
    };

    return jwt.sign(payload, getJwtSecret(), {
        expiresIn: process.env.JWT_ACCESS_EXPIRES || '15m',
    });
}

function sanitizeUser(user) {
    if (!user) return null;
    return {
        id: user.id,
        username: user.username,
        email: user.email || '',
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        role: user.role || 'USER',
        created_at: user.created_at,
    };
}

async function issueSessionTokens(user, { familyId = crypto.randomUUID(), ipAddress = null, userAgent = null }, db) {
    const accessToken = signAccessToken(user);
    const refreshToken = generateOpaqueRefreshToken();
    const tokenHash = hashToken(refreshToken);
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);

    await refreshTokenModel.create(
        {
            userId: user.id,
            tokenHash,
            familyId,
            expiresAt,
            ipAddress,
            userAgent,
        },
        db
    );

    return { accessToken, refreshToken };
}

export const authService = {
    async register({ username, password, firstName, lastName, email = '' }, meta = {}) {
        const cleanUsername = String(username || '').trim().toLowerCase();
        const cleanFirstName = String(firstName || '').trim();
        const cleanLastName = String(lastName || '').trim();
        const cleanEmail = String(email || '').trim().toLowerCase();
        const rawPassword = String(password || '');

        if (!USERNAME_PATTERN.test(cleanUsername)) {
            throw new AppError(
                'El nombre de usuario debe tener entre 3 y 30 caracteres (letras minúsculas, números, punto, guion o guion bajo).',
                400,
                'INVALID_USERNAME'
            );
        }

        if (rawPassword.length < 6) {
            throw new AppError(
                'La contraseña debe tener al menos 6 caracteres.',
                400,
                'INVALID_PASSWORD'
            );
        }

        if (!cleanFirstName || !cleanLastName) {
            throw new AppError(
                'El nombre y el apellido son obligatorios.',
                400,
                'MISSING_FIELDS'
            );
        }

        if (cleanEmail && !EMAIL_PATTERN.test(cleanEmail)) {
            throw new AppError(
                'El formato del correo electrónico es inválido.',
                400,
                'INVALID_EMAIL'
            );
        }

        const existingUser = await userModel.findByUsername(cleanUsername);
        if (existingUser) {
            throw new AppError(
                'El nombre de usuario ya está en uso.',
                409,
                'USERNAME_ALREADY_EXISTS'
            );
        }

        const passwordHash = await bcrypt.hash(rawPassword, BCRYPT_COST);

        const { user, accessToken, refreshToken } = await withTransaction(async (client) => {
            const createdUser = await userModel.create(
                {
                    username: cleanUsername,
                    email: cleanEmail || null,
                    firstName: cleanFirstName,
                    lastName: cleanLastName,
                    passwordHash,
                    role: 'USER',
                },
                client
            );

            const tokens = await issueSessionTokens(createdUser, meta, client);
            return { user: createdUser, ...tokens };
        });

        return {
            accessToken,
            refreshToken,
            user: sanitizeUser(user),
        };
    },

    async login({ username, email, password }, meta = {}) {
        const identifier = String(username || email || '').trim();
        const rawPassword = String(password || '');

        if (!identifier || !rawPassword) {
            throw new AppError(
                'Debes ingresar usuario (o correo) y contraseña.',
                400,
                'MISSING_CREDENTIALS'
            );
        }

        const userRecord = await userModel.findByIdentifierWithPassword(identifier);
        if (!userRecord || !userRecord.password_hash) {
            throw new AppError(
                'Credenciales incorrectas. Verifica tu usuario y contraseña.',
                401,
                'INVALID_CREDENTIALS'
            );
        }

        const isPasswordValid = await bcrypt.compare(rawPassword, userRecord.password_hash);
        if (!isPasswordValid) {
            throw new AppError(
                'Credenciales incorrectas. Verifica tu usuario y contraseña.',
                401,
                'INVALID_CREDENTIALS'
            );
        }

        const { accessToken, refreshToken } = await issueSessionTokens(userRecord, meta);

        return {
            accessToken,
            refreshToken,
            user: sanitizeUser(userRecord),
        };
    },

    async refresh(rawRefreshToken, meta = {}) {
        if (!rawRefreshToken || typeof rawRefreshToken !== 'string') {
            throw new AppError(
                'No se encontró un refresh token válido.',
                401,
                'MISSING_REFRESH_TOKEN'
            );
        }

        const tokenHash = hashToken(rawRefreshToken);
        const existingToken = await refreshTokenModel.findByTokenHash(tokenHash);

        if (!existingToken) {
            throw new AppError(
                'Refresh token inválido o inexistente.',
                401,
                'INVALID_REFRESH_TOKEN'
            );
        }

        // Detección de reúso (Token Reuse Detection):
        // si el token ya fue usado o revocado, comprometemos e invalidamos TODA la familia.
        if (existingToken.is_used || existingToken.is_revoked) {
            await refreshTokenModel.revokeFamily(existingToken.family_id);
            throw new AppError(
                'Se detectó un reúso de sesión. Toda la familia de tokens ha sido revocada.',
                401,
                'TOKEN_REUSE_DETECTED'
            );
        }

        if (new Date(existingToken.expires_at).getTime() <= Date.now()) {
            await refreshTokenModel.revokeByTokenHash(tokenHash);
            throw new AppError(
                'El refresh token ha expirado. Inicia sesión nuevamente.',
                401,
                'REFRESH_TOKEN_EXPIRED'
            );
        }

        const user = await userModel.findById(existingToken.user_id);
        if (!user) {
            await refreshTokenModel.revokeFamily(existingToken.family_id);
            throw new AppError(
                'Usuario asociado a la sesión no encontrado.',
                401,
                'USER_NOT_FOUND'
            );
        }

        const { accessToken, refreshToken } = await withTransaction(async (client) => {
            await refreshTokenModel.markAsUsed(existingToken.id, client);
            return issueSessionTokens(
                user,
                {
                    familyId: existingToken.family_id,
                    ipAddress: meta.ipAddress,
                    userAgent: meta.userAgent,
                },
                client
            );
        });

        return {
            accessToken,
            refreshToken,
            user: sanitizeUser(user),
        };
    },

    async logout(rawRefreshToken) {
        if (rawRefreshToken && typeof rawRefreshToken === 'string') {
            const tokenHash = hashToken(rawRefreshToken);
            await refreshTokenModel.revokeByTokenHash(tokenHash);
        }
        return { message: 'Sesión cerrada correctamente.' };
    },

    async getMe(userId) {
        const user = await userModel.findById(userId);
        if (!user) {
            throw new AppError('Usuario no encontrado.', 404, 'USER_NOT_FOUND');
        }
        return sanitizeUser(user);
    },
};
