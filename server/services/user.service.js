import { userModel } from '../models/user.model.js';
import { AppError } from '../utils/AppError.js';
import { normalizeUuidArray } from '../utils/validators.js';

export const userService = {
    async getSharedUsersByIds(requesterId, idsRaw) {
        const parsedIds = Array.isArray(idsRaw)
            ? idsRaw
            : String(idsRaw || '')
                .split(',')
                .map((id) => id.trim())
                .filter(Boolean);

        const validIds = normalizeUuidArray(parsedIds);
        if (validIds.length === 0) {
            return [];
        }

        return userModel.findSharedUsersByIds(requesterId, validIds);
    },

    async updateMyProfile(userId, { firstName, lastName, first_name, last_name }) {
        const cleanFirst = String(firstName ?? first_name ?? '').trim();
        const cleanLast = String(lastName ?? last_name ?? '').trim();

        if (!cleanFirst || !cleanLast) {
            throw new AppError(
                'El nombre y el apellido son obligatorios.',
                400,
                'MISSING_FIELDS'
            );
        }

        const updated = await userModel.updateProfile(userId, {
            firstName: cleanFirst,
            lastName: cleanLast,
        });

        if (!updated) {
            throw new AppError('Usuario no encontrado.', 404, 'USER_NOT_FOUND');
        }

        return {
            id: updated.id,
            username: updated.username,
            email: updated.email || '',
            first_name: updated.first_name || '',
            last_name: updated.last_name || '',
            role: updated.role || 'USER',
            created_at: updated.created_at,
        };
    },
};
