import { AppError } from './AppError.js';

export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const USERNAME_PATTERN = /^[a-z0-9._-]{3,30}$/;
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const VALID_STORY_STATUSES = ['Por hacer', 'En progreso', 'Finalizada'];

export function isValidUuid(value) {
    return typeof value === 'string' && UUID_PATTERN.test(value.trim());
}

export function assertUuid(value, label = 'ID') {
    if (!isValidUuid(value)) {
        throw new AppError(`${label} inválido.`, 400, 'INVALID_ID');
    }
    return value.trim();
}

export function normalizeUuidArray(value) {
    if (!Array.isArray(value)) return [];
    const seen = new Set();
    const result = [];
    for (const item of value) {
        const str = String(item || '').trim();
        if (UUID_PATTERN.test(str) && !seen.has(str)) {
            seen.add(str);
            result.push(str);
        }
    }
    return result;
}
