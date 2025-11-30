import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { IDBSession } from './types';

interface StudyAppDB extends DBSchema {
    sessions: {
        key: string;
        value: IDBSession;
    };
    settings: {
        key: string;
        value: any;
    };
}

let dbPromise: Promise<IDBPDatabase<StudyAppDB>> | null = null;

function getDB() {
    if (!dbPromise) {
        dbPromise = openDB<StudyAppDB>('study-app-db', 1, {
            upgrade(db) {
                // Create sessions store
                if (!db.objectStoreNames.contains('sessions')) {
                    const sessionStore = db.createObjectStore('sessions', {
                        keyPath: 'id',
                    });
                }

                // Create settings store
                if (!db.objectStoreNames.contains('settings')) {
                    db.createObjectStore('settings');
                }
            },
        });
    }
    return dbPromise;
}

// Session operations
export async function saveSession(session: IDBSession): Promise<void> {
    const db = await getDB();
    await db.put('sessions', session);
}

export async function getSession(id: string): Promise<IDBSession | undefined> {
    const db = await getDB();
    return db.get('sessions', id);
}

export async function getAllSessions(): Promise<IDBSession[]> {
    const db = await getDB();
    return db.getAll('sessions');
}

export async function getUnsyncedSessions(): Promise<IDBSession[]> {
    const db = await getDB();
    const all = await db.getAll('sessions');
    return all.filter((s) => !s.synced);
}

export async function markSessionSynced(id: string): Promise<void> {
    const db = await getDB();
    const session = await db.get('sessions', id);
    if (session) {
        session.synced = true;
        await db.put('sessions', session);
    }
}

export async function deleteSession(id: string): Promise<void> {
    const db = await getDB();
    await db.delete('sessions', id);
}

// Settings operations
export async function saveSetting<T>(key: string, value: T): Promise<void> {
    const db = await getDB();
    await db.put('settings', value, key);
}

export async function getSetting<T>(key: string): Promise<T | undefined> {
    const db = await getDB();
    return db.get('settings', key);
}

export async function clearAllData(): Promise<void> {
    const db = await getDB();
    await db.clear('sessions');
    await db.clear('settings');
}
