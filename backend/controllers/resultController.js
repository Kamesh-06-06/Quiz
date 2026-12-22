const db = require('../config/db');
const { evaluateAttempt } = require('../services/evaluationService');

exports.listResults = async (req, res) => {
  try {
    const examId = req.query.exam_id ? Number(req.query.exam_id) : null;
    const whereClause = examId ? 'WHERE er.exam_id = ?' : '';
    const params = examId ? [examId] : [];

    const [rows] = await db.query(
      `SELECT
         er.*,
         u.name AS user_name,
         u.email AS user_email,
         e.title AS exam_title,
         e.passing_percentage,
         e.negative_marking_enabled,
         ea.status AS attempt_status,
         ea.submitted_at,
         rm.name AS room_name,
         (SELECT rc.code FROM room_codes rc WHERE rc.room_id = ea.room_id ORDER BY rc.id ASC LIMIT 1) AS room_code,
         qs.auto_status,
         qs.manual_status,
         qs.admin_remarks,
         qs.is_published
       FROM exam_results er
       JOIN users u ON u.id = er.user_id
       JOIN exams e ON e.id = er.exam_id
       JOIN exam_attempts ea ON ea.id = er.attempt_id
       LEFT JOIN exam_rooms rm ON rm.id = ea.room_id
       LEFT JOIN qualification_status qs ON qs.result_id = er.id
       ${whereClause}
       ORDER BY er.calculated_at DESC`,
      params
    );

    res.json(rows);
  } catch (error) {
    console.error('listResults error:', error);
    res.status(500).json({ message: 'Failed to load examination results.' });
  }
};

exports.recalculateAttempt = async (req, res) => {
  const attemptId = Number(req.params.attemptId);
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const evaluated = await evaluateAttempt(connection, attemptId);
    await connection.commit();
    res.json({ message: 'Marks recalculated successfully.', result: evaluated });
  } catch (error) {
    await connection.rollback();
    console.error('recalculateAttempt error:', error);
    res.status(500).json({ message: error.message || 'Failed to recalculate marks.' });
  } finally {
    connection.release();
  }
};

exports.recalculateExam = async (req, res) => {
  const examId = Number(req.params.examId);
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const [attempts] = await connection.query(
      "SELECT id FROM exam_attempts WHERE exam_id = ? AND status IN ('submitted', 'auto_submitted')",
      [examId]
    );

    let recalculated = 0;
    for (const att of attempts) {
      await evaluateAttempt(connection, att.id);
      recalculated += 1;
    }

    await connection.commit();
    res.json({ message: `Recalculated ${recalculated} attempt(s).`, recalculated });
  } catch (error) {
    await connection.rollback();
    console.error('recalculateExam error:', error);
    res.status(500).json({ message: 'Failed to recalculate exam results.' });
  } finally {
    connection.release();
  }
};

exports.getMyResult = async (req, res) => {
  try {
    const userId = req.user.id;
    const examId = req.user.examId;

    const [rows] = await db.query(
      `SELECT er.*, e.title AS exam_title, qs.auto_status, qs.manual_status, qs.admin_remarks, qs.is_published
       FROM exam_results er
       JOIN exams e ON e.id = er.exam_id
       LEFT JOIN qualification_status qs ON qs.result_id = er.id
       WHERE er.user_id = ? ${examId ? 'AND er.exam_id = ?' : ''}
       ORDER BY er.calculated_at DESC
       LIMIT 1`,
      examId ? [userId, examId] : [userId]
    );

    if (rows.length === 0) {
      return res.json({ locked: true, result: null });
    }
    const row = rows[0];
    if (!row.is_published) {
      return res.json({ locked: true, result: null });
    }
    return res.json({ locked: false, result: row });
  } catch (error) {
    console.error('getMyResult error:', error);
    return res.status(500).json({ message: 'Failed to fetch result.' });
  }
};
