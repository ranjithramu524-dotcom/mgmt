-- ============================================================================
-- CourseFlow Student Management System — MySQL Database & Schema Script
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `student_management_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `student_management_db`;

-- ----------------------------------------------------------------------------
-- Students Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `students` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `student_id` VARCHAR(20) NOT NULL,
  `full_name` VARCHAR(100) NOT NULL,
  `profile_photo` VARCHAR(255) NOT NULL DEFAULT '',
  `date_of_birth` DATE NOT NULL,
  `gender` ENUM('Male', 'Female', 'Other') NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `mobile_number` VARCHAR(20) NOT NULL DEFAULT '',
  `department` VARCHAR(100) NOT NULL,
  `course` VARCHAR(120) NOT NULL,
  `year_of_study` ENUM('1st Year', '2nd Year', '3rd Year', '4th Year') NOT NULL,
  `semester` ENUM(
    'Semester 1',
    'Semester 2',
    'Semester 3',
    'Semester 4',
    'Semester 5',
    'Semester 6',
    'Semester 7',
    'Semester 8'
  ) NOT NULL,
  `register_number` VARCHAR(30) NOT NULL,
  `address` VARCHAR(255) NOT NULL,
  `city` VARCHAR(80) NOT NULL,
  `state` VARCHAR(80) NOT NULL,
  `pincode` VARCHAR(10) NOT NULL,
  `guardian_name` VARCHAR(100) NOT NULL,
  `guardian_contact` VARCHAR(20) NOT NULL DEFAULT '',
  `admission_date` DATE NOT NULL,
  `status` ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_students_student_id` (`student_id`),
  UNIQUE KEY `uq_students_email` (`email`),
  UNIQUE KEY `uq_students_register_number` (`register_number`),
  INDEX `idx_students_full_name` (`full_name`),
  INDEX `idx_students_department` (`department`),
  INDEX `idx_students_course` (`course`),
  INDEX `idx_students_filters` (`department`, `year_of_study`, `gender`, `status`),
  INDEX `idx_students_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Atomic Counter Table for Sequential Student IDs (STU-YYYY-XXXX)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `student_counters` (
  `counter_key` VARCHAR(40) NOT NULL,
  `seq_value` INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (`counter_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Users Table (JWT + bcrypt authentication for Admin / Student login)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `full_name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('Student', 'Admin') NOT NULL DEFAULT 'Student',
  `student_ref_id` INT UNSIGNED NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`),
  CONSTRAINT `fk_users_student_ref`
    FOREIGN KEY (`student_ref_id`) REFERENCES `students`(`id`)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- System Settings Table (Persisted UI / Institution Preferences)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `system_settings` (
  `id` TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `institution_name` VARCHAR(150) NOT NULL DEFAULT 'CourseFlow Institute of Technology',
  `academic_year` VARCHAR(30) NOT NULL DEFAULT '2026-2027',
  `default_page_size` INT UNSIGNED NOT NULL DEFAULT 10,
  `theme` ENUM('dark', 'light') NOT NULL DEFAULT 'dark',
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO `system_settings` (`id`, `institution_name`, `academic_year`, `default_page_size`, `theme`)
VALUES (1, 'CourseFlow Institute of Technology', '2026-2027', 10, 'dark');
