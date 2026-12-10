import { pool } from '../config/database.js';

export const refreshTokenModel = {
    async create({ userId, tokenHash, familyId, expiresAt, ipAddress = null, userAgent = null }, db = pool) {
        const { rows } = await db.query(
            `INSERT INTO public.refresh_tokens
                (user_id, token_hash, family_id, expires_at, ip_address, user_agent)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING id, user_id, token_hash, family_id, is_revoked, is_used, expires_at, created_at, ip_address, user_agent`,
            [userId, tokenHash, familyId, expiresAt, ipAddress, userAgent]
        );
        return rows[0];
    },

    async findByTokenHash(tokenHash, db = pool) {
        const { rows } = await db.query(
            `SELECT id, user_id, token_hash, family_id, is_revoked, is_used, expires_at, created_at, ip_address, user_agent
               FROM public.refresh_tokens
              WHERE token_hash = $1
              LIMIT 1`,
            [tokenHash]
        );
        return rows[0] || null;
    },

    async markAsUsed(id, db = pool) {
        const { rows } = await db.query(
            `UPDATE public.refresh_tokens
                SET is_used = true
              WHERE id = $1
              RETURNING id, family_id, is_used, is_revoked`,
            [id]
        );
        return rows[0] || null;
    },

    async revokeByTokenHash(tokenHash, db = pool) {
        const { rows } = await db.query(
            `UPDATE public.refresh_tokens
                SET is_revoked = true
              WHERE token_hash = $1
              RETURNING id, family_id, is_revoked`,
            [tokenHash]
        );
        return rows[0] || null;
    },

    async revokeFamily(familyId, db = pool) {
        await db.query(
            `UPDATE public.refresh_tokens
                SET is_revoked = true
              WHERE family_id = $1`,
            [familyId]
        );
    },
};
