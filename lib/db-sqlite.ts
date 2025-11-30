import Database from 'better-sqlite3';
import { join } from 'path';

// Create or open SQLite database
const dbPath = join(process.cwd(), 'dev.db');
let db: Database.Database;

function getDb() {
    if (!db) {
        db = new Database(dbPath);
    }
    return db;
}

// Helper to execute queries with PostgreSQL-style placeholders
export async function query<T = any>(text: string, params?: any[]): Promise<T[]> {
    try {
        // SQLite does not support booleans, convert them to 0/1
        const sanitizedParams = params ? params.map(p => {
            if (typeof p === 'boolean') return p ? 1 : 0;
            return p;
        }) : [];

        // Convert PostgreSQL $1, $2 placeholders to SQLite ? placeholders
        // We manually expand them to ensure compatibility with better-sqlite3
        // which can be picky about ?N syntax and array inputs.
        // Strategy: Replace $N with ? and build a new array of parameters in the correct order.

        const newParams: any[] = [];
        let paramIndex = 0;

        const sqliteQuery = text.replace(/\$(\d+)/g, (match, index) => {
            const paramPos = parseInt(index, 10) - 1;
            if (paramPos >= 0 && paramPos < sanitizedParams.length) {
                newParams.push(sanitizedParams[paramPos]);
                return '?';
            }
            return match; // Should not happen if query matches params
        });

        const stmt = getDb().prepare(sqliteQuery);

        // Check if it's a SELECT query
        if (sqliteQuery.trim().toUpperCase().startsWith('SELECT')) {
            return stmt.all(newParams) as T[];
        } else {
            // For INSERT/UPDATE/DELETE
            const result = stmt.run(newParams);

            // Return lastInsertRowid for INSERT with RETURNING
            if (sqliteQuery.includes('RETURNING')) {
                const lastId = result.lastInsertRowid;
                // Try to get the inserted row
                const tableName = sqliteQuery.match(/INTO\s+(\w+)/i)?.[1];
                if (tableName) {
                    const selectStmt = getDb().prepare(`SELECT * FROM ${tableName} WHERE rowid = ?`);
                    return selectStmt.all(lastId) as T[];
                }
            }

            return [] as T[];
        }
    } catch (error) {
        console.error('SQLite query error:', error, '\nQuery:', text);
        throw error;
    }
}

export async function queryOne<T = any>(text: string, params?: any[]): Promise<T | null> {
    const rows = await query<T>(text, params);
    return rows.length > 0 ? rows[0] : null;
}

// Export pool interface for compatibility (not used in SQLite)
export const pool = {
    query,
    connect: async () => ({ query, release: () => { } }),
};
