import { AppError } from '../utils/AppError.js';

export function toMemberList(members) {
    if (!members) return [];
    if (Array.isArray(members)) return members.filter(Boolean).map(String);
    return [String(members)];
}

export function getProjectRecipients(owner, members) {
    const ids = new Set();
    if (owner) ids.add(String(owner));
    for (const memberId of toMemberList(members)) {
        ids.add(memberId);
    }
    return [...ids];
}

export function hasProjectAccess(owner, members, userId) {
    if (!userId) return false;
    const uid = String(userId);
    if (owner && String(owner) === uid) return true;
    return toMemberList(members).includes(uid);
}

export function isProjectOwner(owner, userId) {
    if (!owner || !userId) return false;
    return String(owner) === String(userId);
}

export function assertProjectAccess(owner, members, userId) {
    if (!hasProjectAccess(owner, members, userId)) {
        throw new AppError(
            'No tienes permisos para acceder a este proyecto o sus recursos.',
            403,
            'FORBIDDEN'
        );
    }
}

export function assertProjectOwner(owner, userId) {
    if (!isProjectOwner(owner, userId)) {
        throw new AppError(
            'Solo el propietario del proyecto puede realizar esta acción.',
            403,
            'FORBIDDEN_OWNER_ONLY'
        );
    }
}
