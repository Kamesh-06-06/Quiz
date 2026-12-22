const jwt = require('jsonwebtoken');
const db = require('../config/db');

exports.roomLogin = async (req, res) => {
  const name = (req.body.name || '').trim();
  const roomCode = (req.body.roomCode || '').trim().toUpperCase();
  const email = (req.body.email || '').trim() || null;

  if (!name || name.length < 2) {
    return res.status(400).json({ message: 'Please enter your full name (at least 2 characters).' });
  }
  if (!roomCode) {
    return res.status(400).json({ message: 'Room code is required.' });
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    const [rows] = await connection.query(
      `SELECT
         rc.id AS room_code_id,
         rc.code AS room_code,
         rc.is_active AS code_active,
         rc.expires_at AS code_expires_at,
         er.id AS room_id,
         er.name AS room_name,
         er.max_capacity,
         er.is_active AS room_active,
         er.expires_at AS room_expires_at,
         e.id AS exam_id,
         e.title AS exam_title,
         e.description AS exam_description,
         e.instructions AS exam_instructions,
         e.exam_date,
         e.start_time,
         e.end_time,
         e.duration_minutes,
         e.passing_percentage,
         e.negative_marking_enabled,
         e.status AS exam_status
       FROM room_codes rc
       JOIN exam_rooms er ON rc.room_id = er.id
       JOIN exams e ON er.exam_id = e.id
       WHERE rc.code = ?
       LIMIT 1`,
      [roomCode]
    );

    if (rows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Invalid room code. Please check with your administrator.' });
    }

    const room = rows[0];
    const now = new Date();

    if (!room.code_active || !room.room_active) {
      await connection.rollback();
      return res.status(403).json({ message: 'This room code is currently inactive.' });
    }

    if ((room.code_expires_at && new Date(room.code_expires_at) < now) ||
        (room.room_expires_at && new Date(room.room_expires_at) < now)) {
      await connection.rollback();
      return res.status(403).json({ message: 'This room code has expired.' });
    }

    if (!['scheduled', 'active'].includes(room.exam_status)) {
      await connection.rollback();
      return res.status(403).json({ message: 'The associated examination is not open for entry.' });
    }

    // Check if user already joined this room (by exact name + room_id)
    const [existingInRoom] = await connection.query(
      `SELECT u.id, u.name, u.email
       FROM room_users ru
       JOIN users u ON ru.user_id = u.id
       WHERE ru.room_id = ? AND LOWER(u.name) = LOWER(?)
       LIMIT 1`,
      [room.room_id, name]
    );

    let user;
    if (existingInRoom.length > 0) {
      user = existingInRoom[0];
    } else {
      const [countRows] = await connection.query(
        'SELECT COUNT(*) AS current_count FROM room_users WHERE room_id = ?',
        [room.room_id]
      );
      if (countRows[0].current_count >= room.max_capacity) {
        await connection.rollback();
        return res.status(403).json({ message: 'This examination room has reached maximum capacity.' });
      }

      const [userResult] = await connection.query(
        'INSERT INTO users (name, email) VALUES (?, ?)',
        [name, email]
      );
      user = { id: userResult.insertId, name, email };

      await connection.query(
        'INSERT INTO room_users (room_id, user_id) VALUES (?, ?)',
        [room.room_id, user.id]
      );
    }

    await connection.commit();

    const token = jwt.sign(
      {
        id: user.id,
        name: user.name,
        role: 'exam_user',
        roomId: room.room_id,
        roomCode: room.room_code,
        examId: room.exam_id,
      },
      process.env.JWT_SECRET,
      { expiresIn: '12h' }
    );

    return res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: 'exam_user',
        roomId: room.room_id,
        roomName: room.room_name,
        roomCode: room.room_code,
        examId: room.exam_id,
      },
      exam: {
        id: room.exam_id,
        title: room.exam_title,
        description: room.exam_description,
        instructions: room.exam_instructions,
        exam_date: room.exam_date,
        start_time: room.start_time,
        end_time: room.end_time,
        duration_minutes: room.duration_minutes,
        passing_percentage: room.passing_percentage,
        negative_marking_enabled: Boolean(room.negative_marking_enabled),
        status: room.exam_status,
      },
    });
  } catch (error) {
    await connection.rollback();
    console.error('Room login error:', error);
    return res.status(500).json({ message: 'Server error during room authentication.' });
  } finally {
    connection.release();
  }
};

exports.getMe = async (req, res) => {
  try {
    const { id, role, roomId, roomCode, examId } = req.user;

    if (role === 'admin') {
      const [rows] = await db.query(
        'SELECT id, username, email, name, created_at FROM admins WHERE id = ? LIMIT 1',
        [id]
      );
      if (rows.length === 0) return res.status(404).json({ message: 'Admin not found.' });
      return res.json({ user: { ...rows[0], role: 'admin' } });
    }

    if (role === 'exam_user') {
      const [rows] = await db.query(
        'SELECT id, name, email, institution, created_at FROM users WHERE id = ? LIMIT 1',
        [id]
      );
      if (rows.length === 0) return res.status(404).json({ message: 'User not found.' });
      return res.json({ user: { ...rows[0], role: 'exam_user', roomId, roomCode, examId } });
    }

    const [rows] = await db.query(
      'SELECT id, name, email, phone, institution, department, created_at FROM students WHERE id = ? LIMIT 1',
      [id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Student not found.' });
    return res.json({ user: { ...rows[0], role: 'student' } });
  } catch (error) {
    console.error('getMe error:', error);
    return res.status(500).json({ message: 'Failed to load profile.' });
  }
};
