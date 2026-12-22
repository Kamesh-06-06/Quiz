/**
 * Server-side examination evaluation engine.
 * Never trusts client-supplied scores or answers.
 */
async function evaluateAttempt(connection, attemptId) {
  const [attemptRows] = await connection.query(
    `SELECT ea.*, e.passing_percentage, e.negative_marking_enabled, e.results_published
     FROM exam_attempts ea
     JOIN exams e ON e.id = ea.exam_id
     WHERE ea.id = ?
     LIMIT 1`,
    [attemptId]
  );

  if (attemptRows.length === 0) {
    throw new Error('Attempt not found for evaluation.');
  }

  const attempt = attemptRows[0];
  const [questions] = await connection.query(
    'SELECT id, correct_answer, marks, negative_marks FROM questions WHERE exam_id = ?',
    [attempt.exam_id]
  );

  const [savedAnswers] = await connection.query(
    'SELECT question_id, selected_answer FROM user_answers WHERE attempt_id = ?',
    [attemptId]
  );

  const answerMap = new Map(
    savedAnswers.map((a) => [a.question_id, a.selected_answer ? a.selected_answer.toUpperCase() : null])
  );

  let correctAnswers = 0;
  let incorrectAnswers = 0;
  let unansweredQuestions = 0;
  let obtainedMarks = 0;
  let maxMarks = 0;

  for (const q of questions) {
    const qMarks = Number(q.marks) || 1;
    const qNeg = attempt.negative_marking_enabled ? Number(q.negative_marks) || 0 : 0;
    maxMarks += qMarks;

    const selected = answerMap.get(q.id);
    if (!selected) {
      unansweredQuestions += 1;
    } else if (selected === String(q.correct_answer).toUpperCase()) {
      correctAnswers += 1;
      obtainedMarks += qMarks;
    } else {
      incorrectAnswers += 1;
      obtainedMarks -= qNeg;
    }
  }

  const percentage = maxMarks > 0 ? Math.max(0, (obtainedMarks / maxMarks) * 100) : 0;
  const roundedObtained = Number(obtainedMarks.toFixed(2));
  const roundedMax = Number(maxMarks.toFixed(2));
  const roundedPct = Number(percentage.toFixed(2));

  await connection.query(
    `INSERT INTO exam_results
       (attempt_id, user_id, exam_id, total_questions, correct_answers, incorrect_answers, unanswered_questions, obtained_marks, max_marks, percentage)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       total_questions = VALUES(total_questions),
       correct_answers = VALUES(correct_answers),
       incorrect_answers = VALUES(incorrect_answers),
       unanswered_questions = VALUES(unanswered_questions),
       obtained_marks = VALUES(obtained_marks),
       max_marks = VALUES(max_marks),
       percentage = VALUES(percentage),
       calculated_at = CURRENT_TIMESTAMP`,
    [
      attempt.id,
      attempt.user_id,
      attempt.exam_id,
      questions.length,
      correctAnswers,
      incorrectAnswers,
      unansweredQuestions,
      roundedObtained,
      roundedMax,
      roundedPct,
    ]
  );

  const [resultRows] = await connection.query(
    'SELECT id FROM exam_results WHERE attempt_id = ? LIMIT 1',
    [attempt.id]
  );
  const resultId = resultRows[0].id;
  const autoStatus = roundedPct >= Number(attempt.passing_percentage) ? 'qualified' : 'not_qualified';

  await connection.query(
    `INSERT INTO qualification_status (result_id, auto_status, manual_status, is_published)
     VALUES (?, ?, 'pending', ?)
     ON DUPLICATE KEY UPDATE
       auto_status = VALUES(auto_status)`,
    [resultId, autoStatus, attempt.results_published ? 1 : 0]
  );

  return {
    resultId,
    total_questions: questions.length,
    correct_answers: correctAnswers,
    incorrect_answers: incorrectAnswers,
    unanswered_questions: unansweredQuestions,
    obtained_marks: roundedObtained,
    max_marks: roundedMax,
    percentage: roundedPct,
    auto_status: autoStatus,
    is_published: Boolean(attempt.results_published),
  };
}

module.exports = { evaluateAttempt };
