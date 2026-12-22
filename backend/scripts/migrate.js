const fs = require('fs');
const path = require('path');
const db = require('../config/db');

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
    console.log(`Added column ${tableName}.${columnName}`);
  }
}

async function addIndexIfMissing(tableName, indexName, statement) {
  if (!(await indexExists(tableName, indexName))) {
    await db.query(statement);
    console.log(`Added index ${indexName} on ${tableName}`);
  }
}

async function runMigrations() {
  const sqlPath = path.resolve(__dirname, '../../database/migrations/001_upgrade_exam_platform.sql');
  const rawSql = fs.readFileSync(sqlPath, 'utf8');
  const statements = rawSql
    .split(/;\s*(?:\r?\n|$)/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !s.startsWith('--'));

  for (const stmt of statements) {
    await db.query(stmt);
  }
  console.log('Core tables verified/created.');

  // Safely extend admins table
  await addColumnIfMissing('admins', 'email', 'VARCHAR(255) NULL UNIQUE');
  await addColumnIfMissing('admins', 'name', 'VARCHAR(255) NULL');
  await addColumnIfMissing('admins', 'role', "VARCHAR(50) NOT NULL DEFAULT 'admin'");

  // Safely extend questions table
  await addColumnIfMissing('questions', 'exam_id', 'INT NULL');
  await addColumnIfMissing('questions', 'marks', 'DECIMAL(6,2) NOT NULL DEFAULT 1.00');
  await addColumnIfMissing('questions', 'negative_marks', 'DECIMAL(6,2) NOT NULL DEFAULT 0.00');
  await addColumnIfMissing('questions', 'question_hash', 'VARCHAR(64) NULL');
  await addColumnIfMissing('questions', 'created_at', 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP');

  await addIndexIfMissing('questions', 'idx_questions_exam_id', 'ALTER TABLE questions ADD INDEX idx_questions_exam_id (exam_id)');
  await addIndexIfMissing('questions', 'idx_questions_hash', 'ALTER TABLE questions ADD INDEX idx_questions_hash (question_hash)');

  console.log('Database migration completed successfully.');
  process.exit(0);
}

runMigrations().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
