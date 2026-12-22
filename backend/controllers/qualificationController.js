const db = require('../config/db');

exports.listQualifications = async (req, res) => {
  try {
    const { exam_id, auto_status, manual_status } = req.query;
    const conditions = [];
    const params = [];

    if (exam_id) {
      conditions.push('er.exam_id = ?');
      params.push(Number(exam_id));
    }
    if (auto_status) {
      conditions.push('qs.auto_status = ?');
      params.push(auto_status);
    }
    if (manual_status) {
      conditions.push('qs.manual_status = ?');
      params.push(manual_status);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [rows] = await db.query(
      `SELECT
         qs.*,
         er.attempt_id,
         er.user_id,
         er.exam_id,
         er.obtained_marks,
         er.max_marks,
         er.percentage,
         u.name AS user_name,
         u.email AS user_email,
         e.title AS exam_title,
         e.passing_percentage,
         (SELECT rc.code FROM room_codes rc
          JOIN exam_attempts ea ON ea.room_id = rc.room_id
          WHERE ea.id = er.attempt_id
          ORDER BY rc.id ASC LIMIT 1) AS room_code
       FROM qualification_status qs
       JOIN exam_results er ON er.id = qs.result_id
       JOIN users u ON u.id = er.user_id
       JOIN exams e ON e.id = er.exam_id
       ${where}
       ORDER BY qs.updated_at DESC`,
      params
    );

    res.json(rows);
  } catch (error) {
    console.error('listQualifications error:', error);
    res.status(500).json({ message: 'Failed to load qualification records.' });
  }
};

exports.updateQualification = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { manual_status, admin_remarks = null } = req.body;

    if (!['pending', 'approved', 'rejected'].includes(manual_status)) {
      return res.status(400).json({ message: 'Invalid manual qualification status.' });
    }

    const [result] = await db.query(
      `UPDATE qualification_status
       SET manual_status = ?, admin_remarks = ?, reviewed_by = ?, reviewed_at = NOW()
       WHERE id = ?`,
      [manual_status, admin_remarks ? String(admin_remarks).trim() : null, req.user.id, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Qualification record not found.' });
    }

    res.json({ message: 'Qualification decision saved.' });
  } catch (error) {
    console.error('updateQualification error:', error);
    res.status(500).json({ message: 'Failed to update qualification decision.' });
  }
};

exports.bulkUpdate = async (req, res) => {
  const { ids = [], manual_status = null, admin_remarks = null, is_published = null } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ message: 'Select at least one record.' });
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const cleanIds = ids.map(Number).filter(Number.isFinite);
    const placeholders = cleanIds.map(() => '?').join(',');

    if (manual_status && ['pending', 'approved', 'rejected'].includes(manual_status)) {
      await connection.query(
        `UPDATE qualification_status
         SET manual_status = ?, admin_remarks = COALESCE(?, admin_remarks), reviewed_by = ?, reviewed_at = NOW()
         WHERE id IN (${placeholders})`,
        [manual_status, admin_remarks || null, req.user.id, ...cleanIds]
      );
    }

    if (typeof is_published === 'boolean') {
      await connection.query(
        `UPDATE qualification_status SET is_published = ? WHERE id IN (${placeholders})`,
        [is_published ? 1 : 0, ...cleanIds]
      );
    }

    await connection.commit();
    res.json({ message: `Updated ${cleanIds.length} record(s).` });
  } catch (error) {
    await connection.rollback();
    console.error('bulkUpdate error:', error);
    res.status(500).json({ message: 'Bulk update failed.' });
  } finally {
    connection.release();
  }
};

exports.publishExamResults = async (req, res) => {
  const { exam_id, publish = true } = req.body;
  if (!exam_id) {
    return res.status(400).json({ message: 'exam_id is required.' });
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const pubVal = publish ? 1 : 0;

    await connection.query('UPDATE exams SET results_published = ? WHERE id = ?', [
      pubVal,
      Number(exam_id),
    ]);

    await connection.query(
      `UPDATE qualification_status qs
       JOIN exam_results er ON er.id = qs.result_id
       SET qs.is_published = ?
       WHERE er.exam_id = ?`,
      [pubVal, Number(exam_id)]
    );

    await connection.commit();
    res.json({
      message: publish
        ? 'Examination results published to candidates.'
        : 'Examination results locked from candidates.',
    });
  } catch (error) {
    await connection.rollback();
    console.error('publishExamResults error:', error);
    res.status(500).json({ message: 'Failed to update publication status.' });
  } finally {
    connection.release();
  }
};
