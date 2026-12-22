const assert = require('assert');
const jwt = require('jsonwebtoken');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
process.env.SKIP_SCHEMA_SYNC = '1';

const app = require('../server');

async function run() {
  const secret = process.env.JWT_SECRET || 'test_secret_fallback';
  process.env.JWT_SECRET = secret;

  const adminToken = jwt.sign({ id: 1, role: 'admin' }, secret, { expiresIn: '1h' });
  const userToken = jwt.sign(
    { id: 10, role: 'exam_user', roomId: 1, examId: 1 },
    secret,
    { expiresIn: '1h' }
  );

  const server = app.listen(0);
  const port = server.address().port;
  const base = `http://127.0.0.1:${port}`;

  try {
    // 1. Health check
    const health = await fetch(`${base}/api/health`);
    assert.strictEqual(health.status, 200, 'Health check should return 200');

    // 2. Unauthenticated access must return 401
    const unauthEndpoints = [
      ['GET', '/api/auth/me'],
      ['GET', '/api/exams'],
      ['GET', '/api/rooms'],
      ['GET', '/api/questions'],
      ['GET', '/api/questions/template'],
      ['GET', '/api/results'],
      ['GET', '/api/results/my'],
      ['GET', '/api/qualifications'],
      ['GET', '/api/anti-cheat/reports'],
      ['POST', '/api/anti-cheat/events'],
      ['GET', '/api/exam-sessions/assigned'],
      ['POST', '/api/exam-sessions/1/start'],
    ];

    for (const [method, endpoint] of unauthEndpoints) {
      const res = await fetch(`${base}${endpoint}`, { method });
      assert.strictEqual(res.status, 401, `${method} ${endpoint} without token should be 401, got ${res.status}`);
    }

    // 3. Exam user accessing admin endpoints must return 403
    const adminOnlyEndpoints = [
      ['GET', '/api/exams'],
      ['GET', '/api/rooms'],
      ['GET', '/api/questions'],
      ['GET', '/api/results'],
      ['GET', '/api/qualifications'],
      ['GET', '/api/anti-cheat/reports'],
      ['GET', '/api/admin/stats'],
      ['GET', '/api/admin/users'],
      ['GET', '/api/admin/admins'],
      ['POST', '/api/admin/create'],
    ];

    for (const [method, endpoint] of adminOnlyEndpoints) {
      const res = await fetch(`${base}${endpoint}`, {
        method,
        headers: { Authorization: `Bearer ${userToken}` },
      });
      assert.strictEqual(res.status, 403, `${method} ${endpoint} as exam_user should be 403, got ${res.status}`);
    }

    // 4. Admin accessing exam-user-only endpoints must return 403
    const userOnlyEndpoints = [
      ['GET', '/api/exam-sessions/assigned'],
      ['POST', '/api/exam-sessions/1/start'],
      ['POST', '/api/anti-cheat/events'],
      ['GET', '/api/results/my'],
    ];

    for (const [method, endpoint] of userOnlyEndpoints) {
      const res = await fetch(`${base}${endpoint}`, {
        method,
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      assert.strictEqual(res.status, 403, `${method} ${endpoint} as admin should be 403, got ${res.status}`);
    }

    // 5. Validation checks
    const emptyRoomLogin = await fetch(`${base}/api/auth/room-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.strictEqual(emptyRoomLogin.status, 400, 'Empty room-login should return 400');

    const emptyAdminLogin = await fetch(`${base}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.strictEqual(emptyAdminLogin.status, 400, 'Empty admin login should return 400');

    console.log('ALL SECURITY & RBAC CHECKS PASSED (26 assertions)');
  } finally {
    server.close();
  }
}

run().catch((err) => {
  console.error('SECURITY CHECK FAILED:', err);
  process.exit(1);
});
