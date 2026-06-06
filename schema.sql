-- ============================================================
-- schema.sql — Auth App Database Schema
-- PostgreSQL 14+
-- Jalankan: psql -U postgres -d auth_app -f schema.sql
-- ============================================================

-- Hapus tabel lama jika ada (hati-hati di production!)
-- DROP TABLE IF EXISTS sessions;
-- DROP TABLE IF EXISTS users;

-- ── Tabel Users ──────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS users (
  id          SERIAL PRIMARY KEY,
  username    VARCHAR(50)  UNIQUE NOT NULL,
  email       VARCHAR(255) UNIQUE NOT NULL,
  password    VARCHAR(255) NOT NULL,          -- bcrypt hash, cost 12
  full_name   VARCHAR(100),
  created_at  TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  is_active   BOOLEAN  DEFAULT TRUE,
  last_login  TIMESTAMP WITH TIME ZONE
);

COMMENT ON TABLE  users              IS 'Tabel utama pengguna aplikasi';
COMMENT ON COLUMN users.password     IS 'Hash bcrypt dengan cost factor 12';
COMMENT ON COLUMN users.is_active    IS 'FALSE = akun dinonaktifkan/banned';

-- ── Tabel Sessions ───────────────────────────────────────────

CREATE TABLE IF NOT EXISTS sessions (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER REFERENCES users(id) ON DELETE CASCADE,
  token_hash  VARCHAR(255) NOT NULL,          -- SHA-256 hash dari JWT
  created_at  TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  expires_at  TIMESTAMP WITH TIME ZONE NOT NULL,
  ip_address  INET,
  user_agent  TEXT
);

COMMENT ON TABLE sessions IS 'Log sesi login aktif (opsional, untuk revoke token)';

-- ── Trigger: auto-update updated_at ──────────────────────────

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ── Index untuk performa ─────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_users_email      ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_username   ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_is_active  ON users(is_active);
CREATE INDEX IF NOT EXISTS idx_sessions_user    ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

-- ── Query berguna untuk monitoring ───────────────────────────

-- Lihat semua user (tanpa password)
-- SELECT id, username, email, full_name, is_active, created_at, last_login FROM users;

-- Hapus sesi yang sudah kadaluarsa
-- DELETE FROM sessions WHERE expires_at < NOW();

-- Nonaktifkan user
-- UPDATE users SET is_active = FALSE WHERE id = 1;
