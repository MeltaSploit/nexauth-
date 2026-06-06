/**
 * scripts/seed.js
 * Jalankan: node scripts/seed.js
 *
 * Membuat user demo untuk testing.
 */

require('dotenv').config();
const { Client } = require('pg');
const bcrypt     = require('bcryptjs');

async function seed() {
  const client = new Client({
    host:     process.env.DB_HOST || 'localhost',
    port:     process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'auth_app',
    user:     process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD,
  });

  try {
    await client.connect();
    console.log('✅ Terhubung ke database');

    const demoUsers = [
      {
        username:  'admin',
        email:     'admin@authapp.com',
        password:  'Admin123!',
        full_name: 'Administrator',
      },
      {
        username:  'budi_santoso',
        email:     'budi@example.com',
        password:  'Budi1234',
        full_name: 'Budi Santoso',
      },
    ];

    for (const user of demoUsers) {
      const exists = await client.query(
        'SELECT id FROM users WHERE email = $1 OR username = $2',
        [user.email, user.username]
      );

      if (exists.rows.length > 0) {
        console.log(`ℹ️  User "${user.username}" sudah ada, dilewati.`);
        continue;
      }

      const hash = await bcrypt.hash(user.password, 12);
      const result = await client.query(
        `INSERT INTO users (username, email, password, full_name)
         VALUES ($1, $2, $3, $4)
         RETURNING id, username, email`,
        [user.username, user.email, hash, user.full_name]
      );

      const created = result.rows[0];
      console.log(`✅ User seeded: ${created.email} (ID: ${created.id})`);
      console.log(`   Password: ${user.password}`);
    }

    console.log('\n🎉 Seeding selesai!\n');
    console.log('Akun demo:');
    console.log('  Email: admin@authapp.com  | Password: Admin123!');
    console.log('  Email: budi@example.com   | Password: Budi1234\n');

    await client.end();
  } catch (err) {
    console.error('❌ Error seeding:', err.message);
    await client.end();
    process.exit(1);
  }
}

seed();
