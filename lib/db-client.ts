import * as pgDb from './db';
import * as sqliteDb from './db-sqlite';

// Determine which database to use
// Default to SQLite if USE_SQLITE is true, or if DATABASE_URL is missing or points to a local file
const USE_SQLITE = process.env.USE_SQLITE === 'true' || !process.env.DATABASE_URL || process.env.DATABASE_URL.includes('dev.db');

console.log(`🔌 Database Adapter: Using ${USE_SQLITE ? 'SQLite' : 'PostgreSQL/CockroachDB'}`);

export async function query<T = any>(text: string, params?: any[]): Promise<T[]> {
    if (USE_SQLITE) {
        return sqliteDb.query<T>(text, params);
    } else {
        return pgDb.query<T>(text, params);
    }
}

export async function queryOne<T = any>(text: string, params?: any[]): Promise<T | null> {
    if (USE_SQLITE) {
        return sqliteDb.queryOne<T>(text, params);
    } else {
        return pgDb.queryOne<T>(text, params);
    }
}
