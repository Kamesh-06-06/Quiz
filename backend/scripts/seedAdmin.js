const bcrypt = require('bcrypt');
const db = require('../config/db');

async function seedAdmin() {
  const username = (process.argv[2] || process.env.ADMIN_USERNAME || '').trim();
  const email = (process.argv[3] || process.env.ADMIN_EMAIL || '').trim().toLowerCase() || null;
  const password = process.argv[4] || process.env.ADMIN_PASSWORD || '';

  if (!username || !password || password.length < 6) {
    console.error('Usage: node scripts/seedAdmin.js <username> <email> <password(min 6 chars)>');
    console.error('Or set ADMIN_USERNAME, ADMIN_EMAIL, and ADMIN_PASSWORD in backend/.env');
    process.exit(1);
  }

  const hash = await bcrypt.hash(password, 10);
  await db.query(
    `INSERT INTO admins (username, email, name, password, role)
     VALUES (?, ?, ?, ?, 'admin')
     ON DUPLICATE KEY UPDATE email = COALESCE(VALUES(email), email), password = VALUES(password)`,
    [username, email, username, hash]
  );

  console.log(`Admin account "${username}" is ready.`);
  process.exit(0);
}

seedAdmin().catch((err) => {
  console.error('Failed to seed admin:', err.message);
  process.exit(1);
});
