const db = require('../config/db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

exports.loginAdmin = async (req, res) => {
  try {
    const identifier = (req.body.email || req.body.username || req.body.identifier || '').trim();
    const password = req.body.password || '';

    if (!identifier || !password) {
      return res.status(400).json({ message: 'Email/username and password are required.' });
    }

    const [admins] = await db.query(
      'SELECT * FROM admins WHERE email = ? OR username = ? LIMIT 1',
      [identifier, identifier]
    );

    if (admins.length === 0) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    const admin = admins[0];
    const isMatch = await bcrypt.compare(password, admin.password);

    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    const token = jwt.sign(
      { id: admin.id, role: 'admin', username: admin.username, email: admin.email || null },
      process.env.JWT_SECRET,
      { expiresIn: '12h' }
    );

    res.json({
      token,
      admin: {
        id: admin.id,
        username: admin.username,
        email: admin.email || null,
        name: admin.name || admin.username,
        role: 'admin',
      },
    });
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getStats = async (req, res) => {
  try {
    const [
      [students],
      [quizzes],
      [questions],
      [attempts],
      [users],
      [examsTotal],
      [examsActive],
      [examsCompleted],
      [qualified],
      [flagged],
      examBreakdown,
    ] = await Promise.all([
      db.query('SELECT COUNT(*) as total FROM students'),
      db.query('SELECT COUNT(*) as total FROM quizzes'),
      db.query('SELECT COUNT(*) as total FROM questions'),
      db.query('SELECT COUNT(*) as total, MAX(score) as highest FROM quiz_attempts'),
      db.query('SELECT COUNT(*) as total FROM users').catch(() => [[{ total: 0 }]]),
      db.query('SELECT COUNT(*) as total FROM exams').catch(() => [[{ total: 0 }]]),
      db.query("SELECT COUNT(*) as total FROM exams WHERE status = 'active'").catch(() => [[{ total: 0 }]]),
      db.query("SELECT COUNT(*) as total FROM exams WHERE status = 'completed'").catch(() => [[{ total: 0 }]]),
      db.query(
        "SELECT COUNT(*) as total FROM qualification_status WHERE (manual_status = 'approved') OR (manual_status = 'pending' AND auto_status = 'qualified')"
      ).catch(() => [[{ total: 0 }]]),
      db.query(
        "SELECT COUNT(DISTINCT user_id) as total FROM anti_cheat_logs WHERE review_status IN ('flagged', 'pending') AND violation_count >= 3"
      ).catch(() => [[{ total: 0 }]]),
      db.query(
        `SELECT e.title, COUNT(ea.id) AS attempts, COALESCE(AVG(er.percentage), 0) AS avg_percentage
         FROM exams e
         LEFT JOIN exam_attempts ea ON ea.exam_id = e.id
         LEFT JOIN exam_results er ON er.attempt_id = ea.id
         GROUP BY e.id, e.title
         ORDER BY e.created_at DESC
         LIMIT 6`
      ).then(([rows]) => rows).catch(() => []),
    ]);

    res.json({
      totalUsers: (users[0]?.total || 0) + (students[0]?.total || 0),
      totalExams: examsTotal[0]?.total || 0,
      activeExams: examsActive[0]?.total || 0,
      completedExams: examsCompleted[0]?.total || 0,
      qualifiedUsers: qualified[0]?.total || 0,
      flaggedUsers: flagged[0]?.total || 0,
      examBreakdown,
      students: students[0]?.total || 0,
      quizzes: quizzes[0]?.total || 0,
      questions: questions[0]?.total || 0,
      submissions: attempts[0]?.total || 0,
      highestScore: attempts[0]?.highest || 0,
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ message: 'Error fetching stats' });
  }
};

exports.addQuestion = async (req, res) => {
  try {
    const { quiz_id, question, option_a, option_b, option_c, option_d, correct_answer } = req.body;
    await db.query(
      'INSERT INTO questions (quiz_id, question, option_a, option_b, option_c, option_d, correct_answer) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [quiz_id, question, option_a, option_b, option_c, option_d, correct_answer]
    );
    res.status(201).json({ message: 'Question added' });
  } catch (error) {
    res.status(500).json({ message: 'Error adding question' });
  }
};

exports.getStudents = async (req, res) => {
  try {
    const [students] = await db.query('SELECT id, name, email, institution, created_at FROM students');
    res.json(students);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching students' });
  }
};

exports.getResults = async (req, res) => {
  try {
    const [results] = await db.query(`
      SELECT qa.*, s.name as student_name, q.title as quiz_title
      FROM quiz_attempts qa
      JOIN students s ON qa.student_id = s.id
      JOIN quizzes q ON qa.quiz_id = q.id
      ORDER BY qa.submitted_at DESC
    `);
    res.json(results);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching results' });
  }
};

exports.getUsers = async (req, res) => {
  try {
    const [examUsers] = await db.query(`
      SELECT
        u.id,
        u.name,
        u.email,
        u.institution,
        u.created_at,
        'exam_user' AS user_type,
        GROUP_CONCAT(DISTINCT er.name SEPARATOR ', ') AS rooms,
        GROUP_CONCAT(DISTINCT e.title SEPARATOR ', ') AS exams
      FROM users u
      LEFT JOIN room_users ru ON ru.user_id = u.id
      LEFT JOIN exam_rooms er ON er.id = ru.room_id
      LEFT JOIN exams e ON e.id = er.exam_id
      GROUP BY u.id
      ORDER BY u.created_at DESC
    `);

    const [students] = await db.query(
      "SELECT id, name, email, institution, created_at, 'student' AS user_type, NULL AS rooms, NULL AS exams FROM students ORDER BY created_at DESC"
    );

    res.json([...examUsers, ...students]);
  } catch (error) {
    console.error('getUsers error:', error);
    res.status(500).json({ message: 'Failed to load users.' });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    const userId = Number(req.params.id);
    const [result] = await db.query('DELETE FROM users WHERE id = ?', [userId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }
    res.json({ message: 'User deleted successfully.' });
  } catch (error) {
    console.error('deleteUser error:', error);
    res.status(500).json({ message: 'Failed to delete user.' });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const name = (req.body.name || '').trim() || null;
    const email = (req.body.email || '').trim() || null;

    await db.query('UPDATE admins SET name = ?, email = ? WHERE id = ?', [
      name,
      email,
      req.user.id,
    ]);
    res.json({ message: 'Administrator profile updated.' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'That email is already in use.' });
    }
    console.error('updateProfile error:', error);
    res.status(500).json({ message: 'Failed to update profile.' });
  }
};

exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters.' });
    }

    const [rows] = await db.query('SELECT password FROM admins WHERE id = ? LIMIT 1', [req.user.id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Admin not found.' });
    }

    const isMatch = await bcrypt.compare(currentPassword, rows[0].password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Current password is incorrect.' });
    }

    const hash = await bcrypt.hash(newPassword, 10);
    await db.query('UPDATE admins SET password = ? WHERE id = ?', [hash, req.user.id]);
    res.json({ message: 'Password updated successfully.' });
  } catch (error) {
    console.error('changePassword error:', error);
    res.status(500).json({ message: 'Failed to update password.' });
  }
};

exports.listAdmins = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT id, username, email, name, role, created_at FROM admins ORDER BY created_at DESC'
    );
    res.json(rows);
  } catch (error) {
    console.error('listAdmins error:', error);
    res.status(500).json({ message: 'Failed to load administrator accounts.' });
  }
};

exports.createAdmin = async (req, res) => {
  try {
    const name = (req.body.name || '').trim() || null;
    const username = (req.body.username || '').trim();
    const email = (req.body.email || '').trim().toLowerCase() || null;
    const password = req.body.password || '';

    if (!username && !email) {
      return res.status(400).json({ message: 'Username or email is required.' });
    }
    if (!password || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    const finalUsername = username || email;
    const [existing] = await db.query(
      'SELECT id FROM admins WHERE username = ? OR (email IS NOT NULL AND email = ?) LIMIT 1',
      [finalUsername, email]
    );
    if (existing.length > 0) {
      return res.status(409).json({ message: 'An admin with that username or email already exists.' });
    }

    const hash = await bcrypt.hash(password, 10);
    const [result] = await db.query(
      "INSERT INTO admins (username, email, name, password, role) VALUES (?, ?, ?, ?, 'admin')",
      [finalUsername, email, name || finalUsername, hash]
    );

    res.status(201).json({
      message: 'Administrator account created successfully.',
      admin: { id: result.insertId, username: finalUsername, email, name: name || finalUsername, role: 'admin' },
    });
  } catch (error) {
    console.error('createAdmin error:', error);
    res.status(500).json({ message: 'Failed to create administrator account.' });
  }
};