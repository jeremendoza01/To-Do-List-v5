import jwt from 'jsonwebtoken';

export function verifyToken(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || typeof authHeader !== 'string') {
        return res.status(401).json({
            error: {
                code: 'UNAUTHORIZED',
                message: 'Token de autenticación requerido.',
            },
        });
    }

    const parts = authHeader.trim().split(/\s+/);
    if (parts.length !== 2 || parts[0] !== 'Bearer' || !parts[1]) {
        return res.status(401).json({
            error: {
                code: 'INVALID_TOKEN_FORMAT',
                message: 'Formato de cabecera Authorization inválido. Use: Bearer <token>.',
            },
        });
    }

    const token = parts[1];

    try {
        const secret = process.env.JWT_SECRET;
        if (!secret) {
            return res.status(500).json({
                error: {
                    code: 'SERVER_MISCONFIGURED',
                    message: 'Configuración de autenticación incompleta en el servidor.',
                },
            });
        }

        const decoded = jwt.verify(token, secret);
        req.user = decoded;
        return next();
    } catch (err) {
        if (err.name === 'TokenExpiredError') {
            return res.status(401).json({
                error: {
                    code: 'TOKEN_EXPIRED',
                    message: 'El token de acceso ha expirado.',
                },
            });
        }

        return res.status(401).json({
            error: {
                code: 'INVALID_TOKEN',
                message: 'Token de acceso inválido.',
            },
        });
    }
}
