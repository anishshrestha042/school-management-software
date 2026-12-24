/**
 * Idempotent PostgreSQL DDL used to bootstrap both PGlite (embedded PostgreSQL)
 * and fresh external PostgreSQL instances on first run.
 */
export const BOOTSTRAP_SQL = `
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','ACCOUNTANT','TEACHER','STUDENT','PARENT');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE subscription_status AS ENUM ('TRIAL','ACTIVE','EXPIRED','CANCELLED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE payment_provider AS ENUM ('STRIPE','ESEWA','KHALTI');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE attendance_status AS ENUM ('PRESENT','ABSENT','LATE','LEAVE');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE invoice_status AS ENUM ('PAID','PARTIAL','PENDING','OVERDUE');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE fee_type AS ENUM ('TUITION','ADMISSION','EXAM','TRANSPORT','OTHER');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE leave_status AS ENUM ('PENDING','APPROVED','REJECTED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE student_status AS ENUM ('ACTIVE','PROMOTED','TRANSFERRED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS schools (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  name_np TEXT NOT NULL DEFAULT '',
  slug TEXT NOT NULL UNIQUE,
  district TEXT NOT NULL DEFAULT 'Kathmandu',
  address TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  established_bs TEXT NOT NULL DEFAULT '2065 BS',
  subscription_status subscription_status NOT NULL DEFAULT 'TRIAL',
  plan TEXT NOT NULL DEFAULT 'TRIAL',
  trial_ends_at TIMESTAMP NOT NULL,
  subscription_ends_at TIMESTAMP,
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  school_id TEXT REFERENCES schools(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  name_np TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role user_role NOT NULL,
  preferred_language TEXT NOT NULL DEFAULT 'en',
  preferred_calendar TEXT NOT NULL DEFAULT 'BS',
  phone TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS subscription_payments (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  amount_usd DOUBLE PRECISION NOT NULL DEFAULT 15,
  provider payment_provider NOT NULL DEFAULT 'STRIPE',
  status TEXT NOT NULL DEFAULT 'PAID',
  external_ref TEXT NOT NULL DEFAULT '',
  period_start TIMESTAMP NOT NULL,
  period_end TIMESTAMP NOT NULL,
  description TEXT NOT NULL DEFAULT 'ShikshaHub Pro — Monthly',
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS academic_sessions (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  is_current BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS classes (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  name_np TEXT NOT NULL DEFAULT '',
  grade_order INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS departments (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  name_np TEXT NOT NULL DEFAULT '',
  head_name TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS staff (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  employee_id TEXT NOT NULL,
  full_name TEXT NOT NULL,
  full_name_np TEXT NOT NULL DEFAULT '',
  department_id TEXT REFERENCES departments(id) ON DELETE SET NULL,
  designation TEXT NOT NULL DEFAULT 'Teacher',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  salary_npr DOUBLE PRECISION NOT NULL DEFAULT 0,
  join_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sections (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  room_no TEXT NOT NULL DEFAULT '',
  capacity INTEGER NOT NULL DEFAULT 40,
  class_teacher_id TEXT REFERENCES staff(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS subjects (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  name_np TEXT NOT NULL DEFAULT '',
  code TEXT NOT NULL DEFAULT '',
  full_marks INTEGER NOT NULL DEFAULT 100,
  pass_marks INTEGER NOT NULL DEFAULT 35,
  teacher_id TEXT REFERENCES staff(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS routines (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  section_id TEXT REFERENCES sections(id) ON DELETE SET NULL,
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  teacher_id TEXT REFERENCES staff(id) ON DELETE SET NULL,
  day_of_week TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  room_no TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS students (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  parent_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  admission_no TEXT NOT NULL,
  roll_no INTEGER NOT NULL DEFAULT 1,
  full_name TEXT NOT NULL,
  full_name_np TEXT NOT NULL DEFAULT '',
  gender TEXT NOT NULL DEFAULT 'MALE',
  dob TEXT NOT NULL DEFAULT '2012-01-01',
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE RESTRICT,
  section_id TEXT REFERENCES sections(id) ON DELETE SET NULL,
  guardian_name TEXT NOT NULL DEFAULT '',
  guardian_phone TEXT NOT NULL DEFAULT '',
  guardian_email TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  blood_group TEXT NOT NULL DEFAULT 'O+',
  documents_note TEXT NOT NULL DEFAULT 'Birth certificate verified',
  status student_status NOT NULL DEFAULT 'ACTIVE',
  admission_date TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS salary_payments (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  staff_id TEXT NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
  month_label TEXT NOT NULL,
  amount_npr DOUBLE PRECISION NOT NULL,
  paid_date TEXT NOT NULL,
  method TEXT NOT NULL DEFAULT 'BANK',
  status TEXT NOT NULL DEFAULT 'PAID',
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS leave_requests (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  staff_id TEXT NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
  leave_type TEXT NOT NULL DEFAULT 'Casual',
  from_date TEXT NOT NULL,
  to_date TEXT NOT NULL,
  reason TEXT NOT NULL DEFAULT '',
  status leave_status NOT NULL DEFAULT 'PENDING',
  reviewed_by TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS student_attendance (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  section_id TEXT REFERENCES sections(id) ON DELETE SET NULL,
  date TEXT NOT NULL,
  status attendance_status NOT NULL DEFAULT 'PRESENT',
  note TEXT NOT NULL DEFAULT '',
  notified_parent BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS student_att_unique ON student_attendance(school_id, student_id, date);

CREATE TABLE IF NOT EXISTS staff_attendance (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  staff_id TEXT NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  status attendance_status NOT NULL DEFAULT 'PRESENT',
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS staff_att_unique ON staff_attendance(school_id, staff_id, date);

CREATE TABLE IF NOT EXISTS fee_structures (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  class_id TEXT REFERENCES classes(id) ON DELETE CASCADE,
  fee_type fee_type NOT NULL DEFAULT 'TUITION',
  title TEXT NOT NULL,
  title_np TEXT NOT NULL DEFAULT '',
  amount_npr DOUBLE PRECISION NOT NULL,
  frequency TEXT NOT NULL DEFAULT 'Monthly',
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  invoice_no TEXT NOT NULL,
  fee_type fee_type NOT NULL DEFAULT 'TUITION',
  title TEXT NOT NULL,
  title_np TEXT NOT NULL DEFAULT '',
  amount_npr DOUBLE PRECISION NOT NULL,
  discount_npr DOUBLE PRECISION NOT NULL DEFAULT 0,
  total_npr DOUBLE PRECISION NOT NULL,
  paid_npr DOUBLE PRECISION NOT NULL DEFAULT 0,
  status invoice_status NOT NULL DEFAULT 'PENDING',
  due_date TEXT NOT NULL,
  paid_date TEXT,
  payment_method TEXT NOT NULL DEFAULT 'CASH',
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS expenses (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Operations',
  amount_npr DOUBLE PRECISION NOT NULL,
  date TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  recorded_by TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS exams (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  name_np TEXT NOT NULL DEFAULT '',
  term TEXT NOT NULL DEFAULT 'First Term',
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS exam_marks (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  exam_id TEXT NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  marks_obtained DOUBLE PRECISION NOT NULL,
  full_marks DOUBLE PRECISION NOT NULL DEFAULT 100,
  grade TEXT NOT NULL DEFAULT 'A',
  gpa DOUBLE PRECISION NOT NULL DEFAULT 3.6,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS exam_mark_unique ON exam_marks(school_id, exam_id, student_id, subject_id);

CREATE TABLE IF NOT EXISTS homework (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  section_id TEXT REFERENCES sections(id) ON DELETE SET NULL,
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  teacher_id TEXT REFERENCES staff(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  due_date TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notices (
  id TEXT PRIMARY KEY,
  school_id TEXT REFERENCES schools(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  title_np TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL,
  content_np TEXT NOT NULL DEFAULT '',
  audience TEXT NOT NULL DEFAULT 'ALL',
  priority TEXT NOT NULL DEFAULT 'NORMAL',
  created_by TEXT NOT NULL DEFAULT 'System',
  is_trial_alert BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
`;
