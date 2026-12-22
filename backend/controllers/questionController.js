const crypto = require('crypto');
const XLSX = require('xlsx');
const db = require('../config/db');

const REQUIRED_COLUMNS = [
  'Question',
  'Option A',
  'Option B',
  'Option C',
  'Option D',
  'Correct Answer',
  'Marks',
];

function computeQuestionHash(q) {
  const normalized = [
    q.question,
    q.option_a,
    q.option_b,
    q.option_c,
    q.option_d,
  ]
    .map((s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' '))
    .join('|');
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

function normalizeRow(raw) {
  const map = {};
  Object.keys(raw || {}).forEach((k) => {
    map[k.trim().toLowerCase()] = raw[k];
  });
  return {
    question: String(map['question'] ?? '').trim(),
    option_a: String(map['option a'] ?? '').trim(),
    option_b: String(map['option b'] ?? '').trim(),
    option_c: String(map['option c'] ?? '').trim(),
    option_d: String(map['option d'] ?? '').trim(),
    correct_answer: String(map['correct answer'] ?? '').trim().toUpperCase(),
    marks: map['marks'],
    negative_marks: map['negative marks'] ?? 0,
  };
}

exports.downloadTemplate = (req, res) => {
  const rows = [
    {
      Question: 'What is the time complexity of binary search?',
      'Option A': 'O(n)',
      'Option B': 'O(log n)',
      'Option C': 'O(n log n)',
      'Option D': 'O(1)',
      'Correct Answer': 'B',
      Marks: 2,
      'Negative Marks': 0.5,
    },
  ];
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'Questions');
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader('Content-Disposition', 'attachment; filename="question_template.xlsx"');
  res.send(buf);
};

exports.previewImport = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please upload an XLSX, XLS, or CSV file.' });
    }

    const examId = req.body.exam_id ? Number(req.body.exam_id) : null;
    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const firstSheet = workbook.SheetNames[0];
    if (!firstSheet) {
      return res.status(400).json({ message: 'Uploaded file contains no worksheets.' });
    }

    const rawRows = XLSX.utils.sheet_to_json(workbook.Sheets[firstSheet], { defval: '' });
    if (rawRows.length === 0) {
      return res.status(400).json({ message: 'Uploaded file has no question rows.' });
    }

    // Column validation
    const headersLower = Object.keys(rawRows[0]).map((h) => h.trim().toLowerCase());
    const missingCols = REQUIRED_COLUMNS.filter(
      (col) => !headersLower.includes(col.toLowerCase())
    );
    if (missingCols.length > 0) {
      return res.status(400).json({
        message: `Missing required columns: ${missingCols.join(', ')}`,
      });
    }

    // Fetch existing hashes for duplicate detection
    let existingHashes = new Set();
    try {
      const [existing] = examId
        ? await db.query(
            'SELECT question_hash FROM questions WHERE exam_id = ? AND question_hash IS NOT NULL',
            [examId]
          )
        : await db.query('SELECT question_hash FROM questions WHERE question_hash IS NOT NULL');
      existingHashes = new Set(existing.map((r) => r.question_hash));
    } catch {
      existingHashes = new Set();
    }

    const seenInFile = new Set();
    const preview = rawRows.map((raw, index) => {
      const rowNum = index + 2; // 1-based + header row
      const item = normalizeRow(raw);
      const errors = [];

      if (!item.question) errors.push('Question is required');
      if (!item.option_a) errors.push('Option A is required');
      if (!item.option_b) errors.push('Option B is required');
      if (!item.option_c) errors.push('Option C is required');
      if (!item.option_d) errors.push('Option D is required');
      if (!['A', 'B', 'C', 'D'].includes(item.correct_answer)) {
        errors.push('Correct Answer must be A, B, C, or D');
      }

      const marksNum = Number(item.marks);
      if (!Number.isFinite(marksNum) || marksNum <= 0) {
        errors.push('Marks must be a positive number');
      }

      const negNum = Number(item.negative_marks || 0);
      if (!Number.isFinite(negNum) || negNum < 0) {
        errors.push('Negative Marks must be 0 or greater');
      }

      const hash = computeQuestionHash(item);
      const isDuplicate = existingHashes.has(hash) || seenInFile.has(hash);
      if (errors.length === 0) {
        seenInFile.add(hash);
      }

      return {
        rowNumber: rowNum,
        ...item,
        marks: Number.isFinite(marksNum) ? marksNum : 1,
        negative_marks: Number.isFinite(negNum) ? negNum : 0,
        question_hash: hash,
        isDuplicate,
        errors,
        status: errors.length > 0 ? 'error' : isDuplicate ? 'duplicate' : 'valid',
      };
    });

    res.json({
      totalRows: preview.length,
      validRows: preview.filter((r) => r.status === 'valid').length,
      duplicateRows: preview.filter((r) => r.status === 'duplicate').length,
      errorRows: preview.filter((r) => r.status === 'error').length,
      preview,
    });
  } catch (error) {
    console.error('previewImport error:', error);
    res.status(500).json({ message: 'Failed to parse uploaded spreadsheet.' });
  }
};

exports.confirmImport = async (req, res) => {
  const { exam_id = null, questions = [] } = req.body;
  if (!Array.isArray(questions) || questions.length === 0) {
    return res.status(400).json({ message: 'No valid questions provided for import.' });
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    let inserted = 0;
    for (const q of questions) {
      const answer = String(q.correct_answer || '').trim().toUpperCase();
      const marks = Number(q.marks);
      const negMarks = Number(q.negative_marks || 0);
      if (
        !q.question ||
        !q.option_a ||
        !q.option_b ||
        !q.option_c ||
        !q.option_d ||
        !['A', 'B', 'C', 'D'].includes(answer) ||
        !Number.isFinite(marks) ||
        marks <= 0
      ) {
        continue;
      }

      const hash = q.question_hash || computeQuestionHash(q);
      await connection.query(
        `INSERT INTO questions
           (exam_id, question, option_a, option_b, option_c, option_d, correct_answer, marks, negative_marks, question_hash)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          exam_id ? Number(exam_id) : null,
          q.question.trim(),
          q.option_a.trim(),
          q.option_b.trim(),
          q.option_c.trim(),
          q.option_d.trim(),
          answer,
          marks,
          Number.isFinite(negMarks) && negMarks >= 0 ? negMarks : 0,
          hash,
        ]
      );
      inserted += 1;
    }

    await connection.commit();
    res.status(201).json({ message: `Imported ${inserted} questions.`, inserted });
  } catch (error) {
    await connection.rollback();
    console.error('confirmImport error:', error);
    res.status(500).json({ message: 'Failed to save imported questions.' });
  } finally {
    connection.release();
  }
};

exports.listQuestions = async (req, res) => {
  try {
    const examId = req.query.exam_id ? Number(req.query.exam_id) : null;
    const sql = examId
      ? `SELECT q.*, e.title AS exam_title
         FROM questions q
         LEFT JOIN exams e ON e.id = q.exam_id
         WHERE q.exam_id = ?
         ORDER BY q.id DESC`
      : `SELECT q.*, e.title AS exam_title
         FROM questions q
         LEFT JOIN exams e ON e.id = q.exam_id
         ORDER BY q.id DESC`;
    const [rows] = examId ? await db.query(sql, [examId]) : await db.query(sql);
    res.json(rows);
  } catch (error) {
    console.error('listQuestions error:', error);
    res.status(500).json({ message: 'Failed to load questions.' });
  }
};

exports.createQuestion = async (req, res) => {
  try {
    const {
      exam_id = null,
      question,
      option_a,
      option_b,
      option_c,
      option_d,
      correct_answer,
      marks = 1,
      negative_marks = 0,
    } = req.body;

    const answer = String(correct_answer || '').trim().toUpperCase();
    if (!question || !option_a || !option_b || !option_c || !option_d || !['A', 'B', 'C', 'D'].includes(answer)) {
      return res.status(400).json({ message: 'All options and a valid correct answer (A-D) are required.' });
    }

    const hash = computeQuestionHash({ question, option_a, option_b, option_c, option_d });
    const [result] = await db.query(
      `INSERT INTO questions
         (exam_id, question, option_a, option_b, option_c, option_d, correct_answer, marks, negative_marks, question_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        exam_id ? Number(exam_id) : null,
        question.trim(),
        option_a.trim(),
        option_b.trim(),
        option_c.trim(),
        option_d.trim(),
        answer,
        Number(marks) || 1,
        Number(negative_marks) || 0,
        hash,
      ]
    );

    res.status(201).json({ id: result.insertId, message: 'Question created.' });
  } catch (error) {
    console.error('createQuestion error:', error);
    res.status(500).json({ message: 'Failed to create question.' });
  }
};

exports.updateQuestion = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const {
      exam_id = null,
      question,
      option_a,
      option_b,
      option_c,
      option_d,
      correct_answer,
      marks = 1,
      negative_marks = 0,
    } = req.body;

    const answer = String(correct_answer || '').trim().toUpperCase();
    if (!question || !option_a || !option_b || !option_c || !option_d || !['A', 'B', 'C', 'D'].includes(answer)) {
      return res.status(400).json({ message: 'All options and a valid correct answer (A-D) are required.' });
    }

    const hash = computeQuestionHash({ question, option_a, option_b, option_c, option_d });
    const [result] = await db.query(
      `UPDATE questions
       SET exam_id = ?, question = ?, option_a = ?, option_b = ?, option_c = ?, option_d = ?,
           correct_answer = ?, marks = ?, negative_marks = ?, question_hash = ?
       WHERE id = ?`,
      [
        exam_id ? Number(exam_id) : null,
        question.trim(),
        option_a.trim(),
        option_b.trim(),
        option_c.trim(),
        option_d.trim(),
        answer,
        Number(marks) || 1,
        Number(negative_marks) || 0,
        hash,
        id,
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Question not found.' });
    }
    res.json({ message: 'Question updated successfully.' });
  } catch (error) {
    console.error('updateQuestion error:', error);
    res.status(500).json({ message: 'Failed to update question.' });
  }
};

exports.deleteQuestion = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [result] = await db.query('DELETE FROM questions WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Question not found.' });
    }
    res.json({ message: 'Question deleted successfully.' });
  } catch (error) {
    console.error('deleteQuestion error:', error);
    res.status(500).json({ message: 'Failed to delete question.' });
  }
};
