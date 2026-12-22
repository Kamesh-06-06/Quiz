const crypto = require('crypto');
const db = require('../config/db');

function generateCodeString() {
  return `EXM-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

function toMysqlDatetime(value) {
  if (!value) return null;
  const str = String(value).trim();
  if (!str) return null;
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(str)) {
    return `${str.replace('T', ' ')}:00`;
  }
  return str.replace('T', ' ').slice(0, 19);
}

exports.listRooms = async (req, res) => {
  try {
    const [rooms] = await db.query(
      `SELECT
         er.*,
         e.title AS exam_title,
         e.status AS exam_status,
         COUNT(DISTINCT ru.user_id) AS enrolled_count
       FROM exam_rooms er
       JOIN exams e ON e.id = er.exam_id
       LEFT JOIN room_users ru ON ru.room_id = er.id
       GROUP BY er.id
       ORDER BY er.created_at DESC`
    );

    const [codes] = await db.query(
      'SELECT * FROM room_codes ORDER BY created_at DESC'
    );

    const codesByRoom = codes.reduce((acc, c) => {
      if (!acc[c.room_id]) acc[c.room_id] = [];
      acc[c.room_id].push(c);
      return acc;
    }, {});

    res.json(
      rooms.map((r) => ({
        ...r,
        codes: codesByRoom[r.id] || [],
      }))
    );
  } catch (error) {
    console.error('listRooms error:', error);
    res.status(500).json({ message: 'Failed to load examination rooms.' });
  }
};

exports.createRoom = async (req, res) => {
  const connection = await db.getConnection();
  try {
    const {
      exam_id,
      new_exam_title = '',
      duration_minutes = 30,
      name,
      max_capacity = 100,
      is_active = true,
      expires_at = null,
      generate_code = true,
      custom_code = '',
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Room name is required.' });
    }
    if (!exam_id && !new_exam_title.trim()) {
      return res.status(400).json({ message: 'Select an examination or enter a new examination title.' });
    }

    const capacity = Number(max_capacity);
    if (!Number.isFinite(capacity) || capacity < 1) {
      return res.status(400).json({ message: 'Maximum capacity must be at least 1.' });
    }

    await connection.beginTransaction();

    let resolvedExamId = exam_id ? Number(exam_id) : null;
    if (!resolvedExamId) {
      const [newExamRes] = await connection.query(
        `INSERT INTO exams (title, duration_minutes, passing_percentage, status, created_by)
         VALUES (?, ?, 40, 'active', ?)`,
        [new_exam_title.trim(), Number(duration_minutes) || 30, req.user?.id || null]
      );
      resolvedExamId = newExamRes.insertId;
    } else {
      const [examRows] = await connection.query('SELECT id FROM exams WHERE id = ?', [resolvedExamId]);
      if (examRows.length === 0) {
        await connection.rollback();
        return res.status(404).json({ message: 'Selected examination does not exist.' });
      }
    }

    const normalizedExpiry = toMysqlDatetime(expires_at);
    const [roomRes] = await connection.query(
      'INSERT INTO exam_rooms (exam_id, name, max_capacity, is_active, expires_at) VALUES (?, ?, ?, ?, ?)',
      [resolvedExamId, name.trim(), capacity, is_active ? 1 : 0, normalizedExpiry]
    );
    const roomId = roomRes.insertId;

    let createdCode = null;
    if (generate_code) {
      const code = (custom_code || '').trim().toUpperCase() || generateCodeString();
      await connection.query(
        'INSERT INTO room_codes (room_id, code, is_active, expires_at) VALUES (?, ?, ?, ?)',
        [roomId, code, 1, normalizedExpiry]
      );
      createdCode = code;
    }

    await connection.commit();
    res.status(201).json({
      id: roomId,
      exam_id: resolvedExamId,
      name: name.trim(),
      max_capacity: capacity,
      is_active: is_active ? 1 : 0,
      expires_at: expires_at || null,
      code: createdCode,
    });
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Room code already exists. Please try another.' });
    }
    console.error('createRoom error:', error);
    res.status(500).json({ message: 'Failed to create room.' });
  } finally {
    connection.release();
  }
};

exports.updateRoom = async (req, res) => {
  try {
    const roomId = Number(req.params.id);
    const { name, max_capacity, is_active, expires_at } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Room name is required.' });
    }

    const [result] = await db.query(
      'UPDATE exam_rooms SET name = ?, max_capacity = ?, is_active = ?, expires_at = ? WHERE id = ?',
      [name.trim(), Number(max_capacity) || 100, is_active ? 1 : 0, expires_at || null, roomId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Room not found.' });
    }

    res.json({ message: 'Room updated successfully.' });
  } catch (error) {
    console.error('updateRoom error:', error);
    res.status(500).json({ message: 'Failed to update room.' });
  }
};

exports.deleteRoom = async (req, res) => {
  try {
    const roomId = Number(req.params.id);
    const [result] = await db.query('DELETE FROM exam_rooms WHERE id = ?', [roomId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Room not found.' });
    }
    res.json({ message: 'Room deleted successfully.' });
  } catch (error) {
    console.error('deleteRoom error:', error);
    res.status(500).json({ message: 'Failed to delete room.' });
  }
};

exports.generateRoomCode = async (req, res) => {
  try {
    const roomId = Number(req.params.id);
    const { custom_code = '', expires_at = null } = req.body || {};

    const [roomRows] = await db.query('SELECT id FROM exam_rooms WHERE id = ?', [roomId]);
    if (roomRows.length === 0) {
      return res.status(404).json({ message: 'Room not found.' });
    }

    const code = custom_code.trim().toUpperCase() || generateCodeString();
    const [result] = await db.query(
      'INSERT INTO room_codes (room_id, code, is_active, expires_at) VALUES (?, ?, 1, ?)',
      [roomId, code, expires_at || null]
    );

    res.status(201).json({
      id: result.insertId,
      room_id: roomId,
      code,
      is_active: 1,
      expires_at: expires_at || null,
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Room code already exists.' });
    }
    console.error('generateRoomCode error:', error);
    res.status(500).json({ message: 'Failed to generate room code.' });
  }
};

exports.toggleRoomCode = async (req, res) => {
  try {
    const codeId = Number(req.params.codeId);
    const [rows] = await db.query('SELECT id, is_active FROM room_codes WHERE id = ?', [codeId]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Room code not found.' });
    }

    const nextActive = rows[0].is_active ? 0 : 1;
    await db.query('UPDATE room_codes SET is_active = ? WHERE id = ?', [nextActive, codeId]);
    res.json({ id: codeId, is_active: nextActive });
  } catch (error) {
    console.error('toggleRoomCode error:', error);
    res.status(500).json({ message: 'Failed to toggle room code status.' });
  }
};

exports.getRoomUsers = async (req, res) => {
  try {
    const roomId = Number(req.params.id);
    const [rows] = await db.query(
      `SELECT u.id, u.name, u.email, u.institution, ru.joined_at
       FROM room_users ru
       JOIN users u ON u.id = ru.user_id
       WHERE ru.room_id = ?
       ORDER BY ru.joined_at DESC`,
      [roomId]
    );
    res.json(rows);
  } catch (error) {
    console.error('getRoomUsers error:', error);
    res.status(500).json({ message: 'Failed to load room users.' });
  }
};

exports.assignUserToRoom = async (req, res) => {
  const connection = await db.getConnection();
  try {
    const roomId = Number(req.params.id);
    const name = (req.body.name || '').trim();
    const email = (req.body.email || '').trim() || null;
    const institution = (req.body.institution || '').trim() || null;

    if (!name) {
      return res.status(400).json({ message: 'User name is required.' });
    }

    await connection.beginTransaction();

    const [roomRows] = await connection.query(
      'SELECT id, max_capacity FROM exam_rooms WHERE id = ?',
      [roomId]
    );
    if (roomRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Room not found.' });
    }

    const [countRows] = await connection.query(
      'SELECT COUNT(*) AS current_count FROM room_users WHERE room_id = ?',
      [roomId]
    );
    if (countRows[0].current_count >= roomRows[0].max_capacity) {
      await connection.rollback();
      return res.status(403).json({ message: 'Room capacity reached.' });
    }

    const [userRes] = await connection.query(
      'INSERT INTO users (name, email, institution) VALUES (?, ?, ?)',
      [name, email, institution]
    );
    await connection.query(
      'INSERT INTO room_users (room_id, user_id) VALUES (?, ?)',
      [roomId, userRes.insertId]
    );

    await connection.commit();
    res.status(201).json({ id: userRes.insertId, name, email, institution, room_id: roomId });
  } catch (error) {
    await connection.rollback();
    console.error('assignUserToRoom error:', error);
    res.status(500).json({ message: 'Failed to assign user to room.' });
  } finally {
    connection.release();
  }
};
