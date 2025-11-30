const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config(); // Load .env if available

async function initRemoteDB() {
    console.log('🚀 Initializing Remote Database (PostgreSQL/CockroachDB)...');

    if (!process.env.DATABASE_URL) {
        console.error('❌ Error: DATABASE_URL environment variable is not set.');
        console.log('   Please set it in your .env file or pass it to the script.');
        process.exit(1);
    }

    const pool = new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: {
            rejectUnauthorized: false // Often needed for cloud DBs like CockroachDB Serverless
        }
    });

    try {
        const client = await pool.connect();
        console.log('✓ Connected to database');

        try {
            const schemaPath = path.join(__dirname, '..', 'lib', 'init-db.sql');
            const schemaSql = fs.readFileSync(schemaPath, 'utf-8');

            console.log('   Executing schema...');
            await client.query(schemaSql);
            console.log('✓ Schema executed successfully');

            console.log('\n✅ Database initialization complete!');
            console.log('   You can now run the app with USE_SQLITE=false');

        } finally {
            client.release();
        }
    } catch (err) {
        console.error('❌ Database initialization failed:', err);
        process.exit(1);
    } finally {
        await pool.end();
    }
}

initRemoteDB();
