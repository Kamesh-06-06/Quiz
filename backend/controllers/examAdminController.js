const db = require('../config/db');

function toMysqlDatetime(value) {
  if (!value) return null;
  const str = String(value).trim();
  if (!str) return null;
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(str)) {
    return `${str.replace('T', ' ')}:00`;
  }
  return str.replace('T', ' ').slice(0, 19);
}

exports.listExams = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT
         e.*,
         COUNT(DISTINCT q.id) AS question_count,
         COUNT(DISTINCT er.id) AS room_count
       FROM exams e
       LEFT JOIN questions q ON q.exam_id = e.id
       LEFT JOIN exam_rooms er ON er.exam_id = e.id
       GROUP BY e.id
       ORDER BY e.created_at DESC`
    );
    res.json(rows);
  } catch (error) {
    console.error('listExams error:', error);
    res.status(500).json({ message: 'Failed to load examinations.' });
  }
};

exports.createExam = async (req, res) => {
  try {
    const {
      title,
      description = '',
      instructions = '',
      exam_date = null,
      start_time = null,
      end_time = null,
      duration_minutes = 30,
      passing_percentage = 40,
      negative_marking_enabled = false,
      status = 'draft',
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ message: 'Examination title is required.' });
    }
    const duration = Number(duration_minutes);
    if (!Number.isFinite(duration) || duration < 1 || duration > 600) {
      return res.status(400).json({ message: 'Duration must be between 1 and 600 minutes.' });
    }
    const passing = Number(passing_percentage);
    if (!Number.isFinite(passing) || passing < 0 || passing > 100) {
      return res.status(400).json({ message: 'Passing percentage must be between 0 and 100.' });
    }

    const [result] = await db.query(
      `INSERT INTO exams
         (title, description, instructions, exam_date, start_time, end_time, duration_minutes, passing_percentage, negative_marking_enabled, status, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title.trim(),
        description || null,
        instructions || null,
        exam_date || null,
        toMysqlDatetime(start_time),
        toMysqlDatetime(end_time),
        duration,
        passing,
        negative_marking_enabled ? 1 : 0,
        status,
        req.user?.id || null,
      ]
    );

    const [created] = await db.query('SELECT * FROM exams WHERE id = ?', [result.insertId]);
    res.status(201).json(created[0]);
  } catch (error) {
    console.error('createExam error:', error);
    res.status(500).json({ message: 'Failed to create examination.' });
  }
};

exports.updateExam = async (req, res) => {
  try {
    const examId = Number(req.params.id);
    const {
      title,
      description,
      instructions,
      exam_date,
      start_time,
      end_time,
      duration_minutes,
      passing_percentage,
      negative_marking_enabled,
      status,
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ message: 'Examination title is required.' });
    }

    const [existing] = await db.query('SELECT id FROM exams WHERE id = ?', [examId]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Examination not found.' });
    }

    await db.query(
      `UPDATE exams
       SET title = ?, description = ?, instructions = ?, exam_date = ?, start_time = ?, end_time = ?,
           duration_minutes = ?, passing_percentage = ?, negative_marking_enabled = ?, status = ?
       WHERE id = ?`,
      [
        title.trim(),
        description || null,
        instructions || null,
        exam_date || null,
        toMysqlDatetime(start_time),
        toMysqlDatetime(end_time),
        Number(duration_minutes) || 30,
        Number(passing_percentage) ?? 40,
        negative_marking_enabled ? 1 : 0,
        status || 'draft',
        examId,
      ]
    );

    const [updated] = await db.query('SELECT * FROM exams WHERE id = ?', [examId]);
    res.json(updated[0]);
  } catch (error) {
    console.error('updateExam error:', error);
    res.status(500).json({ message: 'Failed to update examination.' });
  }
};

exports.deleteExam = async (req, res) => {
  try {
    const examId = Number(req.params.id);
    const [result] = await db.query('DELETE FROM exams WHERE id = ?', [examId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Examination not found.' });
    }
    res.json({ message: 'Examination deleted successfully.' });
  } catch (error) {
    console.error('deleteExam error:', error);
    res.status(500).json({ message: 'Failed to delete examination.' });
  }
};

exports.getExamQuestionsAdmin = async (req, res) => {
  try {
    const examId = Number(req.params.id);
    const [rows] = await db.query(
      'SELECT * FROM questions WHERE exam_id = ? ORDER BY id ASC',
      [examId]
    );
    res.json(rows);
  } catch (error) {
    console.error('getExamQuestionsAdmin error:', error);
    res.status(500).json({ message: 'Failed to load exam questions.' });
  }
};

exports.assignQuestionsToExam = async (req, res) => {
  try {
    const examId = Number(req.params.id);
    const { questionIds } = req.body;

    if (!Array.isArray(questionIds) || questionIds.length === 0) {
      return res.status(400).json({ message: 'Provide at least one question ID.' });
    }

    const [existing] = await db.query('SELECT id FROM exams WHERE id = ?', [examId]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Examination not found.' });
    }

    const placeholders = questionIds.map(() => '?').join(',');
    await db.query(
      `UPDATE questions SET exam_id = ? WHERE id IN (${placeholders})`,
      [examId, ...questionIds.map(Number)]
    );

    res.json({ message: 'Questions assigned to examination.' });
  } catch (error) {
    console.error('assignQuestionsToExam error:', error);
    res.status(500).json({ message: 'Failed to assign questions.' });
  }
};
