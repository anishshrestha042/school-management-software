import {
  pgTable,
  text,
  integer,
  doublePrecision,
  boolean,
  timestamp,
  pgEnum,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const roleEnum = pgEnum("user_role", [
  "SUPER_ADMIN",
  "SCHOOL_ADMIN",
  "PRINCIPAL",
  "ACCOUNTANT",
  "TEACHER",
  "STUDENT",
  "PARENT",
]);

export const subscriptionStatusEnum = pgEnum("subscription_status", [
  "TRIAL",
  "ACTIVE",
  "EXPIRED",
  "CANCELLED",
]);

export const paymentProviderEnum = pgEnum("payment_provider", [
  "STRIPE",
  "ESEWA",
  "KHALTI",
]);

export const attendanceStatusEnum = pgEnum("attendance_status", [
  "PRESENT",
  "ABSENT",
  "LATE",
  "LEAVE",
]);

export const invoiceStatusEnum = pgEnum("invoice_status", [
  "PAID",
  "PARTIAL",
  "PENDING",
  "OVERDUE",
]);

export const feeTypeEnum = pgEnum("fee_type", [
  "TUITION",
  "ADMISSION",
  "EXAM",
  "TRANSPORT",
  "OTHER",
]);

export const leaveStatusEnum = pgEnum("leave_status", [
  "PENDING",
  "APPROVED",
  "REJECTED",
]);

export const studentStatusEnum = pgEnum("student_status", [
  "ACTIVE",
  "PROMOTED",
  "TRANSFERRED",
]);

export const schools = pgTable("schools", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  nameNp: text("name_np").notNull().default(""),
  slug: text("slug").notNull().unique(),
  district: text("district").notNull().default("Kathmandu"),
  address: text("address").notNull().default(""),
  phone: text("phone").notNull().default(""),
  email: text("email").notNull().default(""),
  establishedBs: text("established_bs").notNull().default("2065 BS"),
  subscriptionStatus: subscriptionStatusEnum("subscription_status").notNull().default("TRIAL"),
  plan: text("plan").notNull().default("TRIAL"), // TRIAL | PRO
  trialEndsAt: timestamp("trial_ends_at").notNull(),
  subscriptionEndsAt: timestamp("subscription_ends_at"),
  stripeCustomerId: text("stripe_customer_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").references(() => schools.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  nameNp: text("name_np").notNull().default(""),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: roleEnum("role").notNull(),
  preferredLanguage: text("preferred_language").notNull().default("en"), // en | np
  preferredCalendar: text("preferred_calendar").notNull().default("BS"), // BS | AD
  phone: text("phone").notNull().default(""),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const subscriptionPayments = pgTable("subscription_payments", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").notNull().references(() => schools.id, { onDelete: "cascade" }),
  amountUsd: doublePrecision("amount_usd").notNull().default(15),
  provider: paymentProviderEnum("provider").notNull().default("STRIPE"),
  status: text("status").notNull().default("PAID"), // PAID | PENDING | FAILED
  externalRef: text("external_ref").notNull().default(""),
  periodStart: timestamp("period_start").notNull(),
  periodEnd: timestamp("period_end").notNull(),
  description: text("description").notNull().default("ShikshaHub Pro — Monthly"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const academicSessions = pgTable("academic_sessions", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").notNull().references(() => schools.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
  isCurrent: boolean("is_current").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const classes = pgTable("classes", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").notNull().references(() => schools.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  nameNp: text("name_np").notNull().default(""),
  gradeOrder: integer("grade_order").notNull().default(1),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const departments = pgTable("departments", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").notNull().references(() => schools.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  nameNp: text("name_np").notNull().default(""),
  headName: text("head_name").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const staff = pgTable("staff", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").notNull().references(() => schools.id, { onDelete: "cascade" }),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  employeeId: text("employee_id").notNull(),
  fullName: text("full_name").notNull(),
  fullNameNp: text("full_name_np").notNull().default(""),
  departmentId: text("department_id").references(() => departments.id, { onDelete: "set null" }),
  designation: text("designation").notNull().default("Teacher"),
  phone: text("phone").notNull().default(""),
  email: text("email").notNull().default(""),
  salaryNpr: doublePrecision("salary_npr").notNull().default(0),
  joinDate: text("join_date").notNull(),
  status: text("status").notNull().default("ACTIVE"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const sections = pgTable("sections", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").notNull().references(() => schools.id, { onDelete: "cascade" }),
  classId: text("class_id").notNull().references(() => classes.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  roomNo: text("room_no").notNull().default(""),
  capacity: integer("capacity").notNull().default(40),
  classTeacherId: text("class_teacher_id").references(() => staff.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const subjects = pgTable("subjects", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").notNull().references(() => schools.id, { onDelete: "cascade" }),
  classId: text("class_id").notNull().references(() => classes.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  nameNp: text("name_np").notNull().default(""),
  code: text("code").notNull().default(""),
  fullMarks: integer("full_marks").notNull().default(100),
  passMarks: integer("pass_marks").notNull().default(35),
  teacherId: text("teacher_id").references(() => staff.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const routines = pgTable("routines", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").notNull().references(() => schools.id, { onDelete: "cascade" }),
  classId: text("class_id").notNull().references(() => classes.id, { onDelete: "cascade" }),
  sectionId: text("section_id").references(() => sections.id, { onDelete: "set null" }),
  subjectId: text("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  teacherId: text("teacher_id").references(() => staff.id, { onDelete: "set null" }),
  dayOfWeek: text("day_of_week").notNull(), // Sunday..Friday
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  roomNo: text("room_no").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const students = pgTable("students", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").notNull().references(() => schools.id, { onDelete: "cascade" }),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  parentUserId: text("parent_user_id").references(() => users.id, { onDelete: "set null" }),
  admissionNo: text("admission_no").notNull(),
  rollNo: integer("roll_no").notNull().default(1),
  fullName: text("full_name").notNull(),
  fullNameNp: text("full_name_np").notNull().default(""),
  gender: text("gender").notNull().default("MALE"),
  dob: text("dob").notNull().default("2012-01-01"),
  classId: text("class_id").notNull().references(() => classes.id, { onDelete: "restrict" }),
  sectionId: text("section_id").references(() => sections.id, { onDelete: "set null" }),
  guardianName: text("guardian_name").notNull().default(""),
  guardianPhone: text("guardian_phone").notNull().default(""),
  guardianEmail: text("guardian_email").notNull().default(""),
  address: text("address").notNull().default(""),
  bloodGroup: text("blood_group").notNull().default("O+"),
  documentsNote: text("documents_note").notNull().default("Birth certificate verified"),
  status: studentStatusEnum("status").notNull().default("ACTIVE"),
  admissionDate: text("admission_date").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const salaryPayments = pgTable("salary_payments", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").notNull().references(() => schools.id, { onDelete: "cascade" }),
  staffId: text("staff_id").notNull().references(() => staff.id, { onDelete: "cascade" }),
  monthLabel: text("month_label").notNull(),
  amountNpr: doublePrecision("amount_npr").notNull(),
  paidDate: text("paid_date").notNull(),
  method: text("method").notNull().default("BANK"),
  status: text("status").notNull().default("PAID"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const leaveRequests = pgTable("leave_requests", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").notNull().references(() => schools.id, { onDelete: "cascade" }),
  staffId: text("staff_id").notNull().references(() => staff.id, { onDelete: "cascade" }),
  leaveType: text("leave_type").notNull().default("Casual"),
  fromDate: text("from_date").notNull(),
  toDate: text("to_date").notNull(),
  reason: text("reason").notNull().default(""),
  status: leaveStatusEnum("status").notNull().default("PENDING"),
  reviewedBy: text("reviewed_by"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const studentAttendance = pgTable(
  "student_attendance",
  {
    id: text("id").primaryKey(),
    schoolId: text("school_id").notNull().references(() => schools.id, { onDelete: "cascade" }),
    studentId: text("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
    classId: text("class_id").notNull().references(() => classes.id, { onDelete: "cascade" }),
    sectionId: text("section_id").references(() => sections.id, { onDelete: "set null" }),
    date: text("date").notNull(),
    status: attendanceStatusEnum("status").notNull().default("PRESENT"),
    note: text("note").notNull().default(""),
    notifiedParent: boolean("notified_parent").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [uniqueIndex("student_att_unique").on(table.schoolId, table.studentId, table.date)]
);

export const staffAttendance = pgTable(
  "staff_attendance",
  {
    id: text("id").primaryKey(),
    schoolId: text("school_id").notNull().references(() => schools.id, { onDelete: "cascade" }),
    staffId: text("staff_id").notNull().references(() => staff.id, { onDelete: "cascade" }),
    date: text("date").notNull(),
    status: attendanceStatusEnum("status").notNull().default("PRESENT"),
    note: text("note").notNull().default(""),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [uniqueIndex("staff_att_unique").on(table.schoolId, table.staffId, table.date)]
);

export const feeStructures = pgTable("fee_structures", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").notNull().references(() => schools.id, { onDelete: "cascade" }),
  classId: text("class_id").references(() => classes.id, { onDelete: "cascade" }),
  feeType: feeTypeEnum("fee_type").notNull().default("TUITION"),
  title: text("title").notNull(),
  titleNp: text("title_np").notNull().default(""),
  amountNpr: doublePrecision("amount_npr").notNull(),
  frequency: text("frequency").notNull().default("Monthly"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const invoices = pgTable("invoices", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").notNull().references(() => schools.id, { onDelete: "cascade" }),
  studentId: text("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  invoiceNo: text("invoice_no").notNull(),
  feeType: feeTypeEnum("fee_type").notNull().default("TUITION"),
  title: text("title").notNull(),
  titleNp: text("title_np").notNull().default(""),
  amountNpr: doublePrecision("amount_npr").notNull(),
  discountNpr: doublePrecision("discount_npr").notNull().default(0),
  totalNpr: doublePrecision("total_npr").notNull(),
  paidNpr: doublePrecision("paid_npr").notNull().default(0),
  status: invoiceStatusEnum("status").notNull().default("PENDING"),
  dueDate: text("due_date").notNull(),
  paidDate: text("paid_date"),
  paymentMethod: text("payment_method").notNull().default("CASH"),
  notes: text("notes").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const expenses = pgTable("expenses", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").notNull().references(() => schools.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  category: text("category").notNull().default("Operations"),
  amountNpr: doublePrecision("amount_npr").notNull(),
  date: text("date").notNull(),
  notes: text("notes").notNull().default(""),
  recordedBy: text("recorded_by"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const exams = pgTable("exams", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").notNull().references(() => schools.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  nameNp: text("name_np").notNull().default(""),
  term: text("term").notNull().default("First Term"),
  classId: text("class_id").notNull().references(() => classes.id, { onDelete: "cascade" }),
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
  published: boolean("published").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const examMarks = pgTable(
  "exam_marks",
  {
    id: text("id").primaryKey(),
    schoolId: text("school_id").notNull().references(() => schools.id, { onDelete: "cascade" }),
    examId: text("exam_id").notNull().references(() => exams.id, { onDelete: "cascade" }),
    studentId: text("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
    subjectId: text("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
    marksObtained: doublePrecision("marks_obtained").notNull(),
    fullMarks: doublePrecision("full_marks").notNull().default(100),
    grade: text("grade").notNull().default("A"),
    gpa: doublePrecision("gpa").notNull().default(3.6),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [uniqueIndex("exam_mark_unique").on(table.schoolId, table.examId, table.studentId, table.subjectId)]
);

export const homework = pgTable("homework", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").notNull().references(() => schools.id, { onDelete: "cascade" }),
  classId: text("class_id").notNull().references(() => classes.id, { onDelete: "cascade" }),
  sectionId: text("section_id").references(() => sections.id, { onDelete: "set null" }),
  subjectId: text("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  teacherId: text("teacher_id").references(() => staff.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  dueDate: text("due_date").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const notices = pgTable("notices", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").references(() => schools.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  titleNp: text("title_np").notNull().default(""),
  content: text("content").notNull(),
  contentNp: text("content_np").notNull().default(""),
  audience: text("audience").notNull().default("ALL"), // ALL | TEACHERS | STUDENTS | PARENTS | ADMIN
  priority: text("priority").notNull().default("NORMAL"), // NORMAL | HIGH | URGENT
  createdBy: text("created_by").notNull().default("System"),
  isTrialAlert: boolean("is_trial_alert").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
