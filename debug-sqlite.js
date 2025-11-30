
const Database = require('better-sqlite3');
const db = new Database('debug.db');

// Setup
db.exec(`
  CREATE TABLE IF NOT EXISTS test (
    id INTEGER PRIMARY KEY,
    name TEXT,
    is_active INTEGER
  );
`);

// Test 1: Boolean binding
try {
    console.log('Test 1: Boolean binding');
    const stmt = db.prepare('INSERT INTO test (name, is_active) VALUES (?, ?)');
    stmt.run('boolean_test', true); // Should fail if booleans aren't supported
    console.log('Test 1 passed (booleans supported?)');
} catch (e) {
    console.error('Test 1 failed:', e.message);
}

// Test 2: Numbered parameters with reuse
try {
    console.log('\nTest 2: Numbered parameters (?1, ?2, ?1)');
    // Clean up
    db.exec('DELETE FROM test');

    const stmt = db.prepare('INSERT INTO test (name, is_active) VALUES (?1, ?2)');
    stmt.run(['reuse_test', 1]);
    console.log('Test 2 passed');
} catch (e) {
    console.error('Test 2 failed:', e.message);
}

// Test 3: Numbered parameters via named binding style?
try {
    console.log('\nTest 3: Numbered parameters with reuse in query text');
    const stmt = db.prepare('SELECT * FROM test WHERE name = ?1 OR name = ?1');
    const result = stmt.all(['reuse_test']);
    console.log('Test 3 passed, rows:', result.length);
} catch (e) {
    console.error('Test 3 failed:', e.message);
}

// Test 4: My adapter logic simulation
try {
    console.log('\nTest 4: Adapter logic simulation');
    const text = 'INSERT INTO test (name, is_active) VALUES ($1, $2)';
    const params = ['adapter_test', true];

    // Convert params (booleans to ints)
    const sanitizedParams = params.map(p => {
        if (typeof p === 'boolean') return p ? 1 : 0;
        return p;
    });

    // Convert SQL
    // Strategy A: ?N
    const sqliteQueryA = text.replace(/\$(\d+)/g, '?$1');
    console.log('Query A:', sqliteQueryA);
    const stmtA = db.prepare(sqliteQueryA);
    stmtA.run(sanitizedParams);
    console.log('Strategy A passed');

} catch (e) {
    console.error('Test 4 failed:', e.message);
}

// Test 5: Manual Expansion Strategy (The Fix)
try {
    console.log('\nTest 5: Manual Expansion Strategy');
    const text = 'INSERT INTO test (name, is_active) VALUES ($1, $2)';
    const params = ['manual_expansion_test', true];

    // 1. Sanitize params
    const sanitizedParams = params.map(p => {
        if (typeof p === 'boolean') return p ? 1 : 0;
        return p;
    });

    // 2. Expand params
    const newParams = [];
    const sqliteQuery = text.replace(/\$(\d+)/g, (match, index) => {
        const paramPos = parseInt(index, 10) - 1;
        if (paramPos >= 0 && paramPos < sanitizedParams.length) {
            newParams.push(sanitizedParams[paramPos]);
            return '?';
        }
        return match;
    });

    console.log('Query:', sqliteQuery);
    console.log('Params:', newParams);

    const stmt = db.prepare(sqliteQuery);
    stmt.run(newParams);
    console.log('Test 5 passed');

} catch (e) {
    console.error('Test 5 failed:', e.message);
}
