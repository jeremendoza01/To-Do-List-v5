export function errorHandler(err, req, res, _next) {
    const isProduction = process.env.NODE_ENV === 'production';

    let statusCode = err.statusCode || err.status || 500;
    let code = err.code || 'INTERNAL_ERROR';
    let message = err.message || 'Error interno del servidor.';

    // Errores de JSON malformado en express.json()
    if (err.type === 'entity.parse.failed') {
        statusCode = 400;
        code = 'INVALID_JSON';
        message = 'El cuerpo de la petición no es un JSON válido.';
    }

    // Errores comunes de PostgreSQL
    if (err.code === '22P02') {
        statusCode = 400;
        code = 'INVALID_INPUT';
        message = 'Formato de parámetro o identificador inválido.';
    } else if (err.code === '23505') {
        statusCode = 409;
        code = 'CONFLICT';
        message = 'Ya existe un registro con los mismos datos únicos.';
    } else if (err.code === '23503') {
        statusCode = 400;
        code = 'FOREIGN_KEY_VIOLATION';
        message = 'Referencia inválida a un recurso relacionado.';
    }

    // Error CORS explícito
    if (err.message === 'CORS_ORIGIN_NOT_ALLOWED') {
        statusCode = 403;
        code = 'CORS_FORBIDDEN';
        message = 'Origen no permitido por la política CORS.';
    }

    if (statusCode >= 500) {
        console.error(`[ERROR] ${req.method} ${req.originalUrl} ->`, err);
        if (isProduction) {
            message = 'Ocurrió un error interno en el servidor.';
        }
    }

    const payload = {
        error: {
            code,
            message,
            ...(err.details ? { details: err.details } : {}),
            ...(!isProduction && err.stack ? { stack: err.stack } : {}),
        },
    };

    return res.status(statusCode).json(payload);
}
