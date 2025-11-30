#!/usr/bin/env node

const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const { readFileSync } = require('fs');
const { join } = require('path');

console.log('🔧 Database Initialization Script');
console.log('==================================\n');

// Step 1: Generate FRESH password hash using bcrypt (not hardcoded!)
console.log('Step 1: Generating NEW password hash with bcrypt...');
const password = 'password';
const saltRounds = 12;
console.log('  Password:', password);
console.log('  Salt rounds:', saltRounds);
console.log('  Generating hash...');

const hash = bcrypt.hashSync(password, saltRounds);

console.log('✓ Generated FRESH hash:', hash);
console.log('  (This is a new random hash, different each time!)');

// Step 2: Verify the hash works
console.log('\nStep 2: Verifying hash matches password...');
const isValid = bcrypt.compareSync(password, hash);
console.log('✓ Hash verification:', isValid ? 'SUCCESS ✓' : 'FAILED ✗');

if (!isValid) {
  console.error('❌ ERROR: Hash doesn\'t match password! Aborting.');
  process.exit(1);
}

// Step 3: Create/reset database
console.log('\nStep 3: Creating database...');
const dbPath = join(process.cwd(), 'dev.db');
const db = new Database(dbPath);
console.log('✓ Database file:', dbPath);

// Step 4: Load and execute schema
console.log('\nStep 4: Creating tables...');
const schemaPath = join(process.cwd(), 'lib', 'init-db-sqlite.sql');
const fullSchema = readFileSync(schemaPath, 'utf-8');
const schemaOnly = fullSchema.substring(0, fullSchema.indexOf('-- Insert test user'));

db.exec(schemaOnly);
const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
console.log('✓ Created tables:', tables.map(t => t.name).join(', '));

// Step 5: Insert admin user with the verified hash
console.log('\nStep 5: Creating admin user...');
console.log('  Using the fresh hash we just generated and verified');
db.prepare(`
  INSERT INTO users (id, username, password_hash, created_at)
  VALUES (?, ?, ?, CURRENT_TIMESTAMP)
`).run('admin-id', 'admin', hash);
console.log('✓ Admin user created');

// Step 6: Create default settings
console.log('\nStep 6: Creating default settings...');
db.prepare(`
  INSERT INTO user_settings (user_id, time_limit_level_1, time_limit_level_2, time_limit_level_3, cooling_period_practice, cooling_period_exam)
  VALUES (?, ?, ?, ?, ?, ?)
`).run('admin-id', 30, 20, 10, 0, 15);
console.log('✓ Default settings created');

// Step 7: Verify data was stored correctly
console.log('\nStep 7: Reading back user from database...');
const user = db.prepare('SELECT * FROM users WHERE username = ?').get('admin');
console.log('✓ User found:', user.username);
console.log('  ID:', user.id);
console.log('  Stored hash:', user.password_hash);
console.log('\nComparing:');
console.log('  Hash we generated:', hash);
console.log('  Hash from database:', user.password_hash);
console.log('  Are they the same?', hash === user.password_hash ? 'YES ✓' : 'NO ✗ (CORRUPTED!)');

// Step 8: Test the stored hash
console.log('\nStep 8: Testing if stored hash works with bcrypt...');
const storedHashWorks = bcrypt.compareSync(password, user.password_hash);
console.log('  bcrypt.compareSync("password", stored_hash):', storedHashWorks ? 'TRUE ✓' : 'FALSE ✗');

if (!storedHashWorks) {
  console.error('\n❌ CRITICAL ERROR: The hash got corrupted when stored in SQLite!');
  console.error('   The database is truncating the hash string.');
  process.exit(1);
}

db.close();

console.log('\n✅ SUCCESS! Database initialization complete!');
console.log('\nTest credentials:');
console.log('  Username: admin');
console.log('  Password: password');
console.log('\nYou can now run: pnpm dev');
