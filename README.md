# AuthApp — Sistem Login & Register dengan PostgreSQL

Aplikasi web dengan autentikasi lengkap menggunakan **Node.js**, **Express**, **PostgreSQL**, dan **JWT**.

---

## Fitur

- **Register** — validasi input, hash password bcrypt (cost 12), cek duplikat email/username
- **Login** — verifikasi kredensial, JWT token via HttpOnly Cookie
- **Dashboard** — halaman terproteksi, tampilkan info user dari database
- **Logout** — hapus cookie sesi
- **Keamanan** — bcrypt, JWT, HttpOnly Cookie, express-validator, SQL parameterized queries

---

## Struktur Proyek

```
auth-app/
├── server.js           # Entry point & semua route API
├── db.js               # Koneksi PostgreSQL & inisialisasi tabel
├── middleware.js        # JWT authentication middleware
├── schema.sql          # SQL schema lengkap (referensi)
├── .env.example        # Template konfigurasi environment
├── .gitignore
├── package.json
├── scripts/
│   ├── setup-db.js     # Setup database & tabel otomatis
│   └── seed.js         # Isi data demo untuk testing
└── public/
    ├── login.html      # Halaman login
    ├── register.html   # Halaman registrasi
    └── dashboard.html  # Dashboard (protected page)
```

---

## Prasyarat

- [Node.js](https://nodejs.org) v18+
- [PostgreSQL](https://www.postgresql.org) v14+

---

## Cara Menjalankan

### 1. Install dependensi

```bash
npm install
```

### 2. Konfigurasi environment

```bash
cp .env.example .env
```

Edit file `.env` sesuai konfigurasi PostgreSQL kamu:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=auth_app
DB_USER=postgres
DB_PASSWORD=password_kamu

JWT_SECRET=ganti_dengan_string_panjang_acak_yang_aman

PORT=3000
NODE_ENV=development
```

### 3. Setup database

```bash
node scripts/setup-db.js
```

Script ini akan:
- Membuat database `auth_app` (jika belum ada)
- Membuat tabel `users` dan `sessions`
- Membuat index dan trigger

### 4. (Opsional) Isi data demo

```bash
node scripts/seed.js
```

Akan membuat dua akun demo:
| Email | Password |
|-------|----------|
| `admin@authapp.com` | `Admin123!` |
| `budi@example.com` | `Budi1234` |

### 5. Jalankan server

```bash
# Mode development (auto-restart)
npm run dev

# Mode production
npm start
```

Buka browser: **http://localhost:3000**

---

## API Endpoints

| Method | Endpoint | Deskripsi | Auth |
|--------|----------|-----------|------|
| `POST` | `/api/register` | Daftar akun baru | ✗ |
| `POST` | `/api/login` | Masuk ke akun | ✗ |
| `POST` | `/api/logout` | Keluar / hapus sesi | ✗ |
| `GET`  | `/api/me` | Info user saat ini | ✓ |

### Contoh request login

```bash
curl -X POST http://localhost:3000/api/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@authapp.com","password":"Admin123!"}'
```

### Contoh response berhasil

```json
{
  "success": true,
  "message": "Login berhasil!",
  "user": {
    "id": 1,
    "username": "admin",
    "email": "admin@authapp.com",
    "full_name": "Administrator"
  }
}
```

---

## Keamanan

| Aspek | Implementasi |
|-------|-------------|
| Hash password | bcrypt dengan cost factor 12 |
| Token | JWT, expire 7 hari |
| Cookie | HttpOnly, SameSite=Strict |
| Validasi | express-validator (server-side) |
| SQL Injection | Parameterized queries (`$1`, `$2`, ...) |
| HTTPS | Aktifkan `secure: true` pada cookie di production |

---

## Struktur Database

### Tabel `users`

| Kolom | Tipe | Keterangan |
|-------|------|------------|
| `id` | SERIAL | Primary key |
| `username` | VARCHAR(50) | Unik |
| `email` | VARCHAR(255) | Unik |
| `password` | VARCHAR(255) | bcrypt hash |
| `full_name` | VARCHAR(100) | Nama lengkap |
| `is_active` | BOOLEAN | Status akun |
| `created_at` | TIMESTAMPTZ | Waktu daftar |
| `updated_at` | TIMESTAMPTZ | Auto-update via trigger |
| `last_login` | TIMESTAMPTZ | Login terakhir |

### Tabel `sessions`

| Kolom | Tipe | Keterangan |
|-------|------|------------|
| `id` | SERIAL | Primary key |
| `user_id` | INTEGER | FK → users.id |
| `token_hash` | VARCHAR(255) | Hash JWT |
| `expires_at` | TIMESTAMPTZ | Waktu kadaluarsa |
| `ip_address` | INET | IP client |
| `user_agent` | TEXT | Browser info |

---

## Lisensi

MIT
