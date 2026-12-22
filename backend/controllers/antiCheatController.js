const db = require('../config/db');

const ALLOWED_EVENTS = new Set([
  'tab_switch',
  'focus_loss',
  'fullscreen_exit',
  'copy_attempt',
  'paste_attempt',
  'context_menu',
  'navigation_attempt',
  'offline',
  'online',
]);

exports.recordEvent = async (req, res) => {
  try {
    const userId = req.user.id;
    const roomId = req.user.roomId || null;
    const examId = Number(req.body.exam_id || req.user.examId);
    const attemptId = req.body.attempt_id ? Number(req.body.attempt_id) : null;
    const eventType = String(req.body.event_type || '').trim();
    const details = req.body.details ? String(req.body.details).slice(0, 500) : null;

    if (!examId || !ALLOWED_EVENTS.has(eventType)) {
      return res.status(400).json({ message: 'Valid exam_id and event_type are required.' });
    }

    const [[countRow]] = await db.query(
      'SELECT COUNT(*) AS total FROM anti_cheat_logs WHERE user_id = ? AND exam_id = ?',
      [userId, examId]
    );

    const violationCount = (countRow?.total || 0) + 1;
    const reviewStatus = violationCount >= 3 ? 'flagged' : 'pending';

    await db.query(
      `INSERT INTO anti_cheat_logs
         (user_id, exam_id, room_id, attempt_id, event_type, violation_count, details, review_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, examId, roomId, attemptId, eventType, violationCount, details, reviewStatus]
    );

    let warningMessage = '';
    if (violationCount === 1) {
      warningMessage = 'Warning (1/3): Stay on the examination tab and keep the window focused.';
    } else if (violationCount === 2) {
      warningMessage = 'Final Warning (2/3): Repeated focus/tab/clipboard events will flag your session for review.';
    } else {
      warningMessage = `Notice (${violationCount}): Your session has been flagged for administrator review.`;
    }

    return res.status(201).json({
      violationCount,
      flaggedForReview: violationCount >= 3,
      warningMessage,
    });
  } catch (error) {
    console.error('recordEvent error:', error);
    return res.status(500).json({ message: 'Failed to record monitoring event.' });
  }
};

exports.getReports = async (req, res) => {
  try {
    const examId = req.query.exam_id ? Number(req.query.exam_id) : null;
    const where = examId ? 'WHERE acl.exam_id = ?' : '';
    const params = examId ? [examId] : [];

    const [rows] = await db.query(
      `SELECT
         acl.user_id,
         acl.exam_id,
         u.name AS user_name,
         u.email AS user_email,
         e.title AS exam_title,
         (SELECT rc.code FROM room_codes rc WHERE rc.room_id = MAX(acl.room_id) ORDER BY rc.id ASC LIMIT 1) AS room_code,
         SUM(CASE WHEN acl.event_type = 'tab_switch' THEN 1 ELSE 0 END) AS tab_switch_count,
         SUM(CASE WHEN acl.event_type = 'focus_loss' THEN 1 ELSE 0 END) AS focus_loss_count,
         SUM(CASE WHEN acl.event_type IN ('copy_attempt', 'paste_attempt', 'context_menu') THEN 1 ELSE 0 END) AS copy_paste_count,
         SUM(CASE WHEN acl.event_type = 'fullscreen_exit' THEN 1 ELSE 0 END) AS fullscreen_exit_count,
         COUNT(*) AS total_violations,
         MAX(acl.created_at) AS latest_event_at,
         SUBSTRING_INDEX(GROUP_CONCAT(acl.review_status ORDER BY acl.id DESC), ',', 1) AS review_status,
         SUBSTRING_INDEX(GROUP_CONCAT(COALESCE(acl.admin_remarks, '') ORDER BY acl.id DESC), ',', 1) AS admin_remarks
       FROM anti_cheat_logs acl
       JOIN users u ON u.id = acl.user_id
       JOIN exams e ON e.id = acl.exam_id
       ${where}
       GROUP BY acl.user_id, acl.exam_id, u.name, u.email, e.title
       ORDER BY latest_event_at DESC`,
      params
    );

    res.json(rows);
  } catch (error) {
    console.error('getReports error:', error);
    res.status(500).json({ message: 'Failed to load anti-cheat reports.' });
  }
};

exports.getEventHistory = async (req, res) => {
  try {
    const userId = Number(req.params.userId);
    const examId = Number(req.params.examId);
    const [rows] = await db.query(
      `SELECT id, event_type, violation_count, details, review_status, admin_remarks, created_at
       FROM anti_cheat_logs
       WHERE user_id = ? AND exam_id = ?
       ORDER BY created_at DESC`,
      [userId, examId]
    );
    res.json(rows);
  } catch (error) {
    console.error('getEventHistory error:', error);
    res.status(500).json({ message: 'Failed to load event history.' });
  }
};

exports.updateReviewStatus = async (req, res) => {
  try {
    const userId = Number(req.params.userId);
    const examId = Number(req.params.examId);
    const { review_status, admin_remarks = null } = req.body;

    if (!['pending', 'reviewed', 'flagged', 'approved', 'disqualified'].includes(review_status)) {
      return res.status(400).json({ message: 'Invalid review status.' });
    }

    await db.query(
      `UPDATE anti_cheat_logs
       SET review_status = ?, admin_remarks = ?, reviewed_by = ?
       WHERE user_id = ? AND exam_id = ?`,
      [review_status, admin_remarks ? String(admin_remarks).trim() : null, req.user.id, userId, examId]
    );

    res.json({ message: 'Anti-cheat review status updated.' });
  } catch (error) {
    console.error('updateReviewStatus error:', error);
    res.status(500).json({ message: 'Failed to update review status.' });
  }
};
