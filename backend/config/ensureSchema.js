const fs = require('fs');
const path = require('path');
const db = require('./db');

let schemaReadyPromise = null;

async function columnExists(tableName, columnName) {
  const [rows] = await db.query(
    `SELECT 1 FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ? LIMIT 1`,
    [tableName, columnName]
  );
  return rows.length > 0;
}

async function indexExists(tableName, indexName) {
  const [rows] = await db.query(
    `SELECT 1 FROM information_schema.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ? LIMIT 1`,
    [tableName, indexName]
  );
  return rows.length > 0;
}

async function addColumnIfMissing(tableName, columnName, definition) {
  if (!(await columnExists(tableName, columnName))) {
    await db.query(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${definition}`);
  }
}

async function addIndexIfMissing(tableName, indexName, statement) {
  if (!(await indexExists(tableName, indexName))) {
    await db.query(statement);
  }
}

async function runSchemaSync() {
  // Ensure base tables exist if starting from a fresh database
  await db.query(`
    CREATE TABLE IF NOT EXISTS students (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      phone VARCHAR(20),
      institution VARCHAR(255),
      department VARCHAR(255),
      password VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS admins (
      id INT AUTO_INCREMENT PRIMARY KEY,
      username VARCHAR(255) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS quizzes (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      description TEXT,
      duration INT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS questions (
      id INT AUTO_INCREMENT PRIMARY KEY,
      quiz_id INT,
      question TEXT NOT NULL,
      option_a VARCHAR(255) NOT NULL,
      option_b VARCHAR(255) NOT NULL,
      option_c VARCHAR(255) NOT NULL,
      option_d VARCHAR(255) NOT NULL,
      correct_answer CHAR(1) NOT NULL
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS quiz_attempts (
      id INT AUTO_INCREMENT PRIMARY KEY,
      student_id INT,
      quiz_id INT,
      score INT NOT NULL,
      total_questions INT NOT NULL,
      correct_answers INT NOT NULL,
      wrong_answers INT NOT NULL,
      time_taken VARCHAR(10) NOT NULL,
      submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS answers (
      id INT AUTO_INCREMENT PRIMARY KEY,
      attempt_id INT,
      question_id INT,
      selected_answer CHAR(1),
      is_correct BOOLEAN
    )
  `);

  const sqlPath = path.resolve(__dirname, '../../database/migrations/001_upgrade_exam_platform.sql');
  const rawSql = fs.readFileSync(sqlPath, 'utf8');
  const statements = rawSql
    .split(/;\s*(?:\r?\n|$)/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !s.startsWith('--'));

  for (const stmt of statements) {
    await db.query(stmt);
  }

  await addColumnIfMissing('admins', 'email', 'VARCHAR(255) NULL UNIQUE');
  await addColumnIfMissing('admins', 'name', 'VARCHAR(255) NULL');
  await addColumnIfMissing('admins', 'role', "VARCHAR(50) NOT NULL DEFAULT 'admin'");

  await addColumnIfMissing('questions', 'exam_id', 'INT NULL');
  await addColumnIfMissing('questions', 'marks', 'DECIMAL(6,2) NOT NULL DEFAULT 1.00');
  await addColumnIfMissing('questions', 'negative_marks', 'DECIMAL(6,2) NOT NULL DEFAULT 0.00');
  await addColumnIfMissing('questions', 'question_hash', 'VARCHAR(64) NULL');
  await addColumnIfMissing('questions', 'created_at', 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP');

  await addIndexIfMissing('questions', 'idx_questions_exam_id', 'ALTER TABLE questions ADD INDEX idx_questions_exam_id (exam_id)');
  await addIndexIfMissing('questions', 'idx_questions_hash', 'ALTER TABLE questions ADD INDEX idx_questions_hash (question_hash)');
}

function ensureSchema() {
  if (!schemaReadyPromise) {
    schemaReadyPromise = runSchemaSync().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  return schemaReadyPromise;
}

module.exports = { ensureSchema };
