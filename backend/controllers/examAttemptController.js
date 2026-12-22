const db = require('../config/db');
const { evaluateAttempt } = require('../services/evaluationService');

exports.getAssignedExam = async (req, res) => {
  try {
    const userId = req.user.id;
    const examId = req.user.examId;

    if (!examId) {
      return res.json({ exam: null, attempt: null, result: null });
    }

    const [exams] = await db.query(
      `SELECT id, title, description, instructions, exam_date, start_time, end_time,
              duration_minutes, passing_percentage, negative_marking_enabled, results_published, status
       FROM exams WHERE id = ? LIMIT 1`,
      [examId]
    );
    if (exams.length === 0) {
      return res.status(404).json({ message: 'Assigned examination not found.' });
    }
    const exam = exams[0];

    const [[qCount]] = await db.query(
      'SELECT COUNT(*) AS total_questions FROM questions WHERE exam_id = ?',
      [examId]
    );

    const [attempts] = await db.query(
      'SELECT id, status, started_at, expires_at, submitted_at FROM exam_attempts WHERE user_id = ? AND exam_id = ? LIMIT 1',
      [userId, examId]
    );
    const attempt = attempts[0] || null;

    let result = null;
    if (attempt && attempt.status !== 'in_progress') {
      const [resRows] = await db.query(
        `SELECT er.*, qs.auto_status, qs.manual_status, qs.admin_remarks, qs.is_published
         FROM exam_results er
         LEFT JOIN qualification_status qs ON qs.result_id = er.id
         WHERE er.attempt_id = ? LIMIT 1`,
        [attempt.id]
      );
      if (resRows.length > 0 && resRows[0].is_published) {
        result = resRows[0];
      }
    }

    return res.json({
      exam: { ...exam, total_questions: qCount?.total_questions || 0 },
      attempt,
      result,
      resultLocked: Boolean(attempt && attempt.status !== 'in_progress' && !result),
    });
  } catch (error) {
    console.error('getAssignedExam error:', error);
    return res.status(500).json({ message: 'Failed to load assigned examination.' });
  }
};

exports.startOrResumeExam = async (req, res) => {
  const userId = req.user.id;
  const examId = Number(req.params.examId);
  const roomId = req.user.roomId || null;

  if (req.user.examId && Number(req.user.examId) !== examId) {
    return res.status(403).json({ message: 'You are not authorized for this examination.' });
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    const [exams] = await connection.query(
      `SELECT id, title, description, instructions, duration_minutes, passing_percentage,
              negative_marking_enabled, status
       FROM exams WHERE id = ? LIMIT 1`,
      [examId]
    );
    if (exams.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Examination not found.' });
    }
    const exam = exams[0];

    if (!['active', 'scheduled'].includes(exam.status)) {
      await connection.rollback();
      return res.status(403).json({ message: 'This examination is not currently open.' });
    }

    const [existingAttempts] = await connection.query(
      'SELECT *, TIMESTAMPDIFF(SECOND, NOW(), expires_at) AS remaining_seconds FROM exam_attempts WHERE user_id = ? AND exam_id = ? FOR UPDATE',
      [userId, examId]
    );

    let attempt;
    if (existingAttempts.length > 0) {
      attempt = existingAttempts[0];
      if (attempt.status !== 'in_progress') {
        await connection.rollback();
        return res.status(409).json({ message: 'You have already submitted this examination.' });
      }
      if (attempt.remaining_seconds <= 0) {
        await connection.query(
          "UPDATE exam_attempts SET status = 'auto_submitted', submitted_at = NOW() WHERE id = ?",
          [attempt.id]
        );
        await evaluateAttempt(connection, attempt.id);
        await connection.commit();
        return res.status(409).json({ message: 'Examination time expired. Your answers were auto-submitted.' });
      }
    } else {
      const [insertRes] = await connection.query(
        `INSERT INTO exam_attempts (user_id, exam_id, room_id, started_at, expires_at, status)
         VALUES (?, ?, ?, NOW(), DATE_ADD(NOW(), INTERVAL ? MINUTE), 'in_progress')`,
        [userId, examId, roomId, exam.duration_minutes]
      );
      const [created] = await connection.query(
        'SELECT *, TIMESTAMPDIFF(SECOND, NOW(), expires_at) AS remaining_seconds FROM exam_attempts WHERE id = ?',
        [insertRes.insertId]
      );
      attempt = created[0];
    }

    // Never expose correct_answer to examinee
    const [questions] = await connection.query(
      `SELECT id, exam_id, question, option_a, option_b, option_c, option_d, marks, negative_marks
       FROM questions WHERE exam_id = ? ORDER BY id ASC`,
      [examId]
    );

    const [savedAnswers] = await connection.query(
      'SELECT question_id, selected_answer, is_marked_for_review FROM user_answers WHERE attempt_id = ?',
      [attempt.id]
    );

    await connection.commit();

    return res.json({
      attempt: {
        id: attempt.id,
        started_at: attempt.started_at,
        expires_at: attempt.expires_at,
        remaining_seconds: Math.max(0, Number(attempt.remaining_seconds)),
        status: attempt.status,
      },
      exam,
      questions,
      savedAnswers,
    });
  } catch (error) {
    await connection.rollback();
    console.error('startOrResumeExam error:', error);
    return res.status(500).json({ message: 'Failed to start examination.' });
  } finally {
    connection.release();
  }
};

exports.saveAnswer = async (req, res) => {
  try {
    const attemptId = Number(req.params.attemptId);
    const userId = req.user.id;
    const { question_id, selected_answer = null, is_marked_for_review = false } = req.body;

    if (!question_id) {
      return res.status(400).json({ message: 'question_id is required.' });
    }

    const normalizedAnswer = selected_answer
      ? String(selected_answer).trim().toUpperCase()
      : null;
    if (normalizedAnswer && !['A', 'B', 'C', 'D'].includes(normalizedAnswer)) {
      return res.status(400).json({ message: 'Invalid answer option.' });
    }

    const [attempts] = await db.query(
      'SELECT id, user_id, status, TIMESTAMPDIFF(SECOND, NOW(), expires_at) AS remaining_seconds FROM exam_attempts WHERE id = ? LIMIT 1',
      [attemptId]
    );
    if (attempts.length === 0) {
      return res.status(404).json({ message: 'Attempt not found.' });
    }
    const attempt = attempts[0];
    if (attempt.user_id !== userId) {
      return res.status(403).json({ message: 'Unauthorized attempt access.' });
    }
    if (attempt.status !== 'in_progress') {
      return res.status(409).json({ message: 'This examination has already been submitted.' });
    }
    if (attempt.remaining_seconds < -5) {
      return res.status(403).json({ message: 'Examination time has expired.' });
    }

    await db.query(
      `INSERT INTO user_answers (attempt_id, question_id, selected_answer, is_marked_for_review)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         selected_answer = VALUES(selected_answer),
         is_marked_for_review = VALUES(is_marked_for_review)`,
      [attemptId, Number(question_id), normalizedAnswer, is_marked_for_review ? 1 : 0]
    );

    return res.json({ saved: true, remaining_seconds: Math.max(0, Number(attempt.remaining_seconds)) });
  } catch (error) {
    console.error('saveAnswer error:', error);
    return res.status(500).json({ message: 'Failed to save answer.' });
  }
};

exports.submitExam = async (req, res) => {
  const attemptId = Number(req.params.attemptId);
  const userId = req.user.id;
  const isAuto = Boolean(req.body?.autoSubmitted);

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    const [attempts] = await connection.query(
      'SELECT * FROM exam_attempts WHERE id = ? FOR UPDATE',
      [attemptId]
    );
    if (attempts.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Attempt not found.' });
    }

    const attempt = attempts[0];
    if (attempt.user_id !== userId) {
      await connection.rollback();
      return res.status(403).json({ message: 'Unauthorized attempt submission.' });
    }
    if (attempt.status !== 'in_progress') {
      await connection.rollback();
      return res.status(409).json({ message: 'This examination has already been submitted.' });
    }

    const finalStatus = isAuto ? 'auto_submitted' : 'submitted';
    await connection.query(
      'UPDATE exam_attempts SET status = ?, submitted_at = NOW() WHERE id = ?',
      [finalStatus, attemptId]
    );

    const evaluated = await evaluateAttempt(connection, attemptId);
    await connection.commit();

    return res.json({
      message: isAuto
        ? 'Time expired. Your examination was automatically submitted.'
        : 'Examination submitted successfully.',
      status: finalStatus,
      resultsPublished: evaluated.is_published,
      result: evaluated.is_published ? evaluated : null,
    });
  } catch (error) {
    await connection.rollback();
    console.error('submitExam error:', error);
    return res.status(500).json({ message: 'Failed to submit examination.' });
  } finally {
    connection.release();
  }
};
