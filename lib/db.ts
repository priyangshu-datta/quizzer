import { Pool } from 'pg';

// Create a connection pool
// For serverless functions, we want a minimal pool size
let pool: Pool;

if (process.env.DATABASE_URL) {
    pool = new Pool({
        connectionString: process.env.DATABASE_URL,
        max: 1, // Serverless functions should use minimal connections
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 10000,
        ssl: process.env.NODE_ENV === 'production' || process.env.DATABASE_URL.includes('cockroach') ? {
            rejectUnauthorized: false
        } : undefined,
    });
}

// Helper function to execute queries
export async function query<T = any>(
    text: string,
    params?: any[]
): Promise<T[]> {
    if (!pool) {
        throw new Error('Database connection not initialized. Ensure DATABASE_URL is set.');
    }
    const client = await pool.connect();
    try {
        const result = await client.query(text, params);
        return result.rows;
    } finally {
        client.release();
    }
}

// Helper function to execute a single query and return one row
export async function queryOne<T = any>(
    text: string,
    params?: any[]
): Promise<T | null> {
    const rows = await query<T>(text, params);
    return rows.length > 0 ? rows[0] : null;
}

// Export pool for direct access if needed
export { pool };
