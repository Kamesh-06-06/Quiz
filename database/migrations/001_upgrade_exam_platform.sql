-- Phase 2: Non-destructive upgrade to Online Examination Platform
-- Preserves existing tables: students, admins, quizzes, questions, quiz_attempts, answers

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NULL,
  institution VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_users_name (name),
  INDEX idx_users_email (email)
);

CREATE TABLE IF NOT EXISTS exams (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT NULL,
  instructions TEXT NULL,
  exam_date DATE NULL,
  start_time DATETIME NULL,
  end_time DATETIME NULL,
  duration_minutes INT NOT NULL DEFAULT 30,
  passing_percentage DECIMAL(5,2) NOT NULL DEFAULT 40.00,
  negative_marking_enabled TINYINT(1) NOT NULL DEFAULT 0,
  results_published TINYINT(1) NOT NULL DEFAULT 0,
  status ENUM('draft', 'scheduled', 'active', 'completed', 'archived') NOT NULL DEFAULT 'draft',
  created_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_exams_status (status),
  INDEX idx_exams_date (exam_date),
  FOREIGN KEY (created_by) REFERENCES admins(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS exam_rooms (
  id INT AUTO_INCREMENT PRIMARY KEY,
  exam_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  max_capacity INT NOT NULL DEFAULT 100,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  expires_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_exam_rooms_exam (exam_id),
  FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS room_codes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  room_id INT NOT NULL,
  code VARCHAR(32) NOT NULL UNIQUE,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  expires_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_room_codes_room (room_id),
  FOREIGN KEY (room_id) REFERENCES exam_rooms(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS room_users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  room_id INT NOT NULL,
  user_id INT NOT NULL,
  joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_room_user (room_id, user_id),
  FOREIGN KEY (room_id) REFERENCES exam_rooms(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS exam_attempts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  exam_id INT NOT NULL,
  room_id INT NULL,
  started_at DATETIME NOT NULL,
  expires_at DATETIME NOT NULL,
  submitted_at DATETIME NULL,
  status ENUM('in_progress', 'submitted', 'auto_submitted') NOT NULL DEFAULT 'in_progress',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_user_exam_attempt (user_id, exam_id),
  INDEX idx_exam_attempts_exam (exam_id),
  INDEX idx_exam_attempts_status (status),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
  FOREIGN KEY (room_id) REFERENCES exam_rooms(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS user_answers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  attempt_id INT NOT NULL,
  question_id INT NOT NULL,
  selected_answer CHAR(1) NULL,
  is_marked_for_review TINYINT(1) NOT NULL DEFAULT 0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_attempt_question (attempt_id, question_id),
  FOREIGN KEY (attempt_id) REFERENCES exam_attempts(id) ON DELETE CASCADE,
  FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS exam_results (
  id INT AUTO_INCREMENT PRIMARY KEY,
  attempt_id INT NOT NULL UNIQUE,
  user_id INT NOT NULL,
  exam_id INT NOT NULL,
  total_questions INT NOT NULL DEFAULT 0,
  correct_answers INT NOT NULL DEFAULT 0,
  incorrect_answers INT NOT NULL DEFAULT 0,
  unanswered_questions INT NOT NULL DEFAULT 0,
  obtained_marks DECIMAL(8,2) NOT NULL DEFAULT 0.00,
  max_marks DECIMAL(8,2) NOT NULL DEFAULT 0.00,
  percentage DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  calculated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_exam_results_exam (exam_id),
  INDEX idx_exam_results_user (user_id),
  FOREIGN KEY (attempt_id) REFERENCES exam_attempts(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS qualification_status (
  id INT AUTO_INCREMENT PRIMARY KEY,
  result_id INT NOT NULL UNIQUE,
  auto_status ENUM('qualified', 'not_qualified') NOT NULL,
  manual_status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  admin_remarks TEXT NULL,
  reviewed_by INT NULL,
  reviewed_at DATETIME NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (result_id) REFERENCES exam_results(id) ON DELETE CASCADE,
  FOREIGN KEY (reviewed_by) REFERENCES admins(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS anti_cheat_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  exam_id INT NOT NULL,
  room_id INT NULL,
  attempt_id INT NULL,
  event_type VARCHAR(64) NOT NULL,
  violation_count INT NOT NULL DEFAULT 1,
  details TEXT NULL,
  review_status ENUM('pending', 'reviewed', 'flagged', 'approved', 'disqualified') NOT NULL DEFAULT 'pending',
  admin_remarks TEXT NULL,
  reviewed_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_anticheat_user_exam (user_id, exam_id),
  INDEX idx_anticheat_review (review_status),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
  FOREIGN KEY (room_id) REFERENCES exam_rooms(id) ON DELETE SET NULL,
  FOREIGN KEY (attempt_id) REFERENCES exam_attempts(id) ON DELETE SET NULL,
  FOREIGN KEY (reviewed_by) REFERENCES admins(id) ON DELETE SET NULL
);
