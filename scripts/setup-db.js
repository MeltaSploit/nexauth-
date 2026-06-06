/**
 * scripts/setup-db.js
 * Jalankan: node scripts/setup-db.js
 * 
 * Script ini membuat database dan semua tabel yang dibutuhkan.
 * Pastikan PostgreSQL sudah berjalan dan .env sudah dikonfigurasi.
 */

require('dotenv').config();
const { Client } = require('pg');

const DB_NAME = process.env.DB_NAME || 'auth_app';

async function setupDatabase() {
  // Koneksi ke postgres (database default) untuk membuat database baru
  const adminClient = new Client({
    host:     process.env.DB_HOST || 'localhost',
    port:     process.env.DB_PORT || 5432,
    database: 'postgres',
    user:     process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD,
  });

  try {
    await adminClient.connect();
    console.log('✅ Terhubung ke PostgreSQL');

    // Cek apakah database sudah ada
    const check = await adminClient.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`,
      [DB_NAME]
    );

    if (check.rows.length === 0) {
      await adminClient.query(`CREATE DATABASE "${DB_NAME}"`);
      console.log(`✅ Database "${DB_NAME}" berhasil dibuat`);
    } else {
      console.log(`ℹ️  Database "${DB_NAME}" sudah ada`);
    }

    await adminClient.end();

    // Koneksi ke database yang baru dibuat
    const appClient = new Client({
      host:     process.env.DB_HOST || 'localhost',
      port:     process.env.DB_PORT || 5432,
      database: DB_NAME,
      user:     process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD,
    });

    await appClient.connect();

    // Buat tabel users
    await appClient.query(`
      CREATE TABLE IF NOT EXISTS users (
        id          SERIAL PRIMARY KEY,
        username    VARCHAR(50)  UNIQUE NOT NULL,
        email       VARCHAR(255) UNIQUE NOT NULL,
        password    VARCHAR(255) NOT NULL,
        full_name   VARCHAR(100),
        created_at  TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at  TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        is_active   BOOLEAN DEFAULT TRUE,
        last_login  TIMESTAMP WITH TIME ZONE
      );
    `);
    console.log('✅ Tabel "users" siap');

    // Buat tabel sessions
    await appClient.query(`
      CREATE TABLE IF NOT EXISTS sessions (
        id          SERIAL PRIMARY KEY,
        user_id     INTEGER REFERENCES users(id) ON DELETE CASCADE,
        token_hash  VARCHAR(255) NOT NULL,
        created_at  TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        expires_at  TIMESTAMP WITH TIME ZONE NOT NULL,
        ip_address  INET,
        user_agent  TEXT
      );
    `);
    console.log('✅ Tabel "sessions" siap');

    // Buat function auto-update updated_at
    await appClient.query(`
      CREATE OR REPLACE FUNCTION update_updated_at_column()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = CURRENT_TIMESTAMP;
        RETURN NEW;
      END;
      $$ language 'plpgsql';
    `);

    await appClient.query(`
      DROP TRIGGER IF EXISTS update_users_updated_at ON users;
      CREATE TRIGGER update_users_updated_at
        BEFORE UPDATE ON users
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();
    `);
    console.log('✅ Trigger auto-update "updated_at" siap');

    // Buat index untuk performa query
    await appClient.query(`CREATE INDEX IF NOT EXISTS idx_users_email    ON users(email);`);
    await appClient.query(`CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);`);
    await appClient.query(`CREATE INDEX IF NOT EXISTS idx_sessions_user  ON sessions(user_id);`);
    console.log('✅ Index database siap');

    await appClient.end();

    console.log('\n🎉 Setup database selesai! Jalankan "npm run dev" untuk memulai server.\n');

  } catch (err) {
    console.error('\n❌ Error setup database:', err.message);
    console.error('\nPastikan:');
    console.error('  1. PostgreSQL sudah berjalan');
    console.error('  2. File .env sudah dibuat (lihat .env.example)');
    console.error('  3. Kredensial di .env benar\n');
    process.exit(1);
  }
}

setupDatabase();
