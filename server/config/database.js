import pg from 'pg';

const { Pool } = pg;

function shouldUseSsl(connectionString) {
    if (process.env.DATABASE_SSL === 'true') return true;
    if (process.env.DATABASE_SSL === 'false') return false;
    if (!connectionString) return false;

    const isLocal = /@(localhost|127\.0\.0\.1|::1)(:|\/|$)/i.test(connectionString);
    return process.env.NODE_ENV === 'production' || !isLocal;
}

const connectionString = process.env.DATABASE_URL;

export const pool = new Pool({
    connectionString,
    ssl: shouldUseSsl(connectionString) ? { rejectUnauthorized: false } : false,
    max: Number(process.env.DB_POOL_MAX) || 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
});

pool.on('error', (err) => {
    console.error('[DB] Error inesperado en cliente inactivo del pool:', err.message);
});

export async function query(text, params = []) {
    return pool.query(text, params);
}

export async function withTransaction(callback) {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const result = await callback(client);
        await client.query('COMMIT');
        return result;
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        client.release();
    }
}

export async function checkDatabaseConnection() {
    if (!process.env.DATABASE_URL) {
        throw new Error('La variable de entorno DATABASE_URL no está configurada.');
    }
    const result = await pool.query('SELECT NOW() AS server_time');
    return result.rows[0];
}

// Cachea el tipo real de columnas de arreglo (UUID[] / TEXT[] vs JSONB)
// para garantizar compatibilidad tanto con tablas nuevas de init.sql
// como con tablas heredadas de Supabase.
const columnTypeCache = new Map();

export async function formatArrayColumnParam(tableName, columnName, values = [], db = pool) {
    const cleanValues = Array.isArray(values)
        ? [...new Set(values.map(String).filter(Boolean))]
        : [];
    const cacheKey = `${tableName}.${columnName}`;
    let dataType = columnTypeCache.get(cacheKey);

    if (!dataType) {
        try {
            const { rows } = await db.query(
                `SELECT data_type
                   FROM information_schema.columns
                  WHERE table_schema = 'public'
                    AND table_name = $1
                    AND column_name = $2
                  LIMIT 1`,
                [tableName, columnName]
            );
            dataType = rows[0]?.data_type || 'ARRAY';
            columnTypeCache.set(cacheKey, dataType);
        } catch {
            dataType = 'ARRAY';
        }
    }

    if (dataType === 'json' || dataType === 'jsonb') {
        return JSON.stringify(cleanValues);
    }

    return cleanValues;
}

export async function closeDatabasePool() {
    await pool.end();
}
