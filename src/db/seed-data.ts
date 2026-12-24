import bcrypt from "bcryptjs";
import { count } from "drizzle-orm";
import type { AppDB } from "./index";
import * as schema from "./schema";
import { calculateGrade } from "@/lib/grading";

function daysFromNow(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

function isoDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

function isoDaysAhead(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export async function seedIfEmpty(db: AppDB) {
  const existing = await db.select({ total: count() }).from(schema.schools);
  if ((existing[0]?.total ?? 0) > 0) return;

  const passwordHash = await bcrypt.hash("Demo@123", 10);

  // 1. Schools (Multi-tenant SaaS)
  await db.insert(schema.schools).values([
    {
      id: "sch-everest",
      name: "Everest Valley Secondary School",
      nameNp: "एभरेष्ट भ्याली माध्यमिक विद्यालय",
      slug: "everest-valley",
      district: "Kathmandu",
      address: "Baneshwor-10, Kathmandu, Nepal",
      phone: "+977-01-4482100",
      email: "info@everest.edu.np",
      establishedBs: "2058 BS",
      subscriptionStatus: "TRIAL",
      plan: "TRIAL",
      trialEndsAt: daysFromNow(5),
      subscriptionEndsAt: null,
      isActive: true,
    },
    {
      id: "sch-annapurna",
      name: "Annapurna Model Academy",
      nameNp: "अन्नपूर्ण मोडेल एकेडेमी",
      slug: "annapurna-model",
      district: "Kaski (Pokhara)",
      address: "Lakeside-6, Pokhara, Nepal",
      phone: "+977-061-462390",
      email: "info@annapurna.edu.np",
      establishedBs: "2062 BS",
      subscriptionStatus: "ACTIVE",
      plan: "PRO",
      trialEndsAt: daysFromNow(-23),
      subscriptionEndsAt: daysFromNow(22),
      stripeCustomerId: "cus_demo_annapurna",
      stripeSubscriptionId: "sub_demo_annapurna",
      isActive: true,
    },
    {
      id: "sch-lumbini",
      name: "Lumbini Sunrise School",
      nameNp: "लुम्बिनी सनराइज विद्यालय",
      slug: "lumbini-sunrise",
      district: "Rupandehi",
      address: "Butwal-8, Rupandehi, Nepal",
      phone: "+977-071-541220",
      email: "info@lumbini.edu.np",
      establishedBs: "2070 BS",
      subscriptionStatus: "EXPIRED",
      plan: "TRIAL",
      trialEndsAt: daysFromNow(-3),
      subscriptionEndsAt: null,
      isActive: true,
    },
  ]);

  // 2. Users (All 7 roles)
  await db.insert(schema.users).values([
    {
      id: "usr-super",
      schoolId: null,
      name: "Roshan Karki",
      nameNp: "रोशन कार्की",
      email: "super@shikshahub.np",
      passwordHash,
      role: "SUPER_ADMIN",
      preferredLanguage: "en",
      preferredCalendar: "BS",
      phone: "+977-9851000001",
    },
    {
      id: "usr-ev-admin",
      schoolId: "sch-everest",
      name: "Nirmala Adhikari",
      nameNp: "निर्मला अधिकारी",
      email: "admin@everest.edu.np",
      passwordHash,
      role: "SCHOOL_ADMIN",
      preferredLanguage: "en",
      preferredCalendar: "BS",
      phone: "+977-9841223344",
    },
    {
      id: "usr-ev-principal",
      schoolId: "sch-everest",
      name: "Dr. Prakash Poudel",
      nameNp: "डा. प्रकाश पौडेल",
      email: "principal@everest.edu.np",
      passwordHash,
      role: "PRINCIPAL",
      preferredLanguage: "en",
      preferredCalendar: "BS",
      phone: "+977-9851122334",
    },
    {
      id: "usr-ev-accountant",
      schoolId: "sch-everest",
      name: "Suman Bhattarai",
      nameNp: "सुमन भट्टराई",
      email: "accountant@everest.edu.np",
      passwordHash,
      role: "ACCOUNTANT",
      preferredLanguage: "en",
      preferredCalendar: "BS",
      phone: "+977-9841334455",
    },
    {
      id: "usr-ev-teacher",
      schoolId: "sch-everest",
      name: "Bikash Gurung",
      nameNp: "बिकास गुरुङ",
      email: "teacher@everest.edu.np",
      passwordHash,
      role: "TEACHER",
      preferredLanguage: "en",
      preferredCalendar: "BS",
      phone: "+977-9841445566",
    },
    {
      id: "usr-ev-student",
      schoolId: "sch-everest",
      name: "Aarav Sharma",
      nameNp: "आरव शर्मा",
      email: "student@everest.edu.np",
      passwordHash,
      role: "STUDENT",
      preferredLanguage: "en",
      preferredCalendar: "BS",
      phone: "+977-9841556677",
    },
    {
      id: "usr-ev-parent",
      schoolId: "sch-everest",
      name: "Hari Prasad Sharma",
      nameNp: "हरिप्रसाद शर्मा",
      email: "parent@everest.edu.np",
      passwordHash,
      role: "PARENT",
      preferredLanguage: "np",
      preferredCalendar: "BS",
      phone: "+977-9841667788",
    },
    {
      id: "usr-an-admin",
      schoolId: "sch-annapurna",
      name: "Kavita Thapa",
      nameNp: "कविता थापा",
      email: "admin@annapurna.edu.np",
      passwordHash,
      role: "SCHOOL_ADMIN",
      preferredLanguage: "en",
      preferredCalendar: "BS",
      phone: "+977-9856011223",
    },
    {
      id: "usr-lu-admin",
      schoolId: "sch-lumbini",
      name: "Dipendra Yadav",
      nameNp: "दिपेन्द्र यादव",
      email: "admin@lumbini.edu.np",
      passwordHash,
      role: "SCHOOL_ADMIN",
      preferredLanguage: "en",
      preferredCalendar: "BS",
      phone: "+977-9857011223",
    },
  ]);

  // 3. Subscription Payments
  await db.insert(schema.subscriptionPayments).values([
    {
      id: "sp-1",
      schoolId: "sch-annapurna",
      amountUsd: 15,
      provider: "STRIPE",
      status: "PAID",
      externalRef: "cs_test_annapurna_001",
      periodStart: daysFromNow(-38),
      periodEnd: daysFromNow(-8),
      description: "ShikshaHub Pro — Monthly Subscription",
    },
    {
      id: "sp-2",
      schoolId: "sch-annapurna",
      amountUsd: 15,
      provider: "STRIPE",
      status: "PAID",
      externalRef: "cs_test_annapurna_002",
      periodStart: daysFromNow(-8),
      periodEnd: daysFromNow(22),
      description: "ShikshaHub Pro — Monthly Renewal",
    },
  ]);

  // 4. Academic Sessions
  await db.insert(schema.academicSessions).values([
    {
      id: "ses-ev-2082",
      schoolId: "sch-everest",
      name: "2082 BS",
      startDate: "2025-04-14",
      endDate: "2026-04-13",
      isCurrent: false,
    },
    {
      id: "ses-ev-2083",
      schoolId: "sch-everest",
      name: "2083 BS",
      startDate: "2026-04-14",
      endDate: "2027-04-13",
      isCurrent: true,
    },
    {
      id: "ses-an-2083",
      schoolId: "sch-annapurna",
      name: "2083 BS",
      startDate: "2026-04-14",
      endDate: "2027-04-13",
      isCurrent: true,
    },
  ]);

  // 5. Departments
  await db.insert(schema.departments).values([
    { id: "dep-ev-sci", schoolId: "sch-everest", name: "Science & Math", nameNp: "विज्ञान र गणित", headName: "Bikash Gurung" },
    { id: "dep-ev-lang", schoolId: "sch-everest", name: "Languages", nameNp: "भाषा विभाग", headName: "Sarita Koirala" },
    { id: "dep-ev-soc", schoolId: "sch-everest", name: "Social Studies", nameNp: "सामाजिक अध्ययन", headName: "Ramesh Shrestha" },
    { id: "dep-ev-adm", schoolId: "sch-everest", name: "Administration", nameNp: "प्रशासन विभाग", headName: "Nirmala Adhikari" },
    { id: "dep-an-sci", schoolId: "sch-annapurna", name: "Science", nameNp: "विज्ञान", headName: "Milan Pun" },
  ]);

  // 6. Staff
  await db.insert(schema.staff).values([
    {
      id: "stf-ev-1",
      schoolId: "sch-everest",
      userId: "usr-ev-teacher",
      employeeId: "EMP-101",
      fullName: "Bikash Gurung",
      fullNameNp: "बिकास गुरुङ",
      departmentId: "dep-ev-sci",
      designation: "Senior Mathematics Teacher",
      phone: "9841445566",
      email: "teacher@everest.edu.np",
      salaryNpr: 42000,
      joinDate: "2022-04-15",
      status: "ACTIVE",
    },
    {
      id: "stf-ev-2",
      schoolId: "sch-everest",
      employeeId: "EMP-102",
      fullName: "Sarita Koirala",
      fullNameNp: "सरिता कोइराला",
      departmentId: "dep-ev-lang",
      designation: "English Teacher",
      phone: "9841221199",
      email: "sarita@everest.edu.np",
      salaryNpr: 38000,
      joinDate: "2021-05-01",
      status: "ACTIVE",
    },
    {
      id: "stf-ev-3",
      schoolId: "sch-everest",
      employeeId: "EMP-103",
      fullName: "Ramesh Shrestha",
      fullNameNp: "रमेश श्रेष्ठ",
      departmentId: "dep-ev-soc",
      designation: "Social Studies Teacher",
      phone: "9841338877",
      email: "ramesh@everest.edu.np",
      salaryNpr: 36000,
      joinDate: "2023-04-20",
      status: "ACTIVE",
    },
    {
      id: "stf-ev-4",
      schoolId: "sch-everest",
      employeeId: "EMP-104",
      fullName: "Anita Maharjan",
      fullNameNp: "अनिता महर्जन",
      departmentId: "dep-ev-lang",
      designation: "Nepali Teacher",
      phone: "9841776655",
      email: "anita@everest.edu.np",
      salaryNpr: 35000,
      joinDate: "2020-04-14",
      status: "ACTIVE",
    },
    {
      id: "stf-ev-5",
      schoolId: "sch-everest",
      employeeId: "EMP-105",
      fullName: "Deepak Rai",
      fullNameNp: "दिपक राई",
      departmentId: "dep-ev-sci",
      designation: "Science Teacher",
      phone: "9841990011",
      email: "deepak@everest.edu.np",
      salaryNpr: 40000,
      joinDate: "2022-06-10",
      status: "ACTIVE",
    },
    {
      id: "stf-ev-6",
      schoolId: "sch-everest",
      userId: "usr-ev-accountant",
      employeeId: "EMP-106",
      fullName: "Suman Bhattarai",
      fullNameNp: "सुमन भट्टराई",
      departmentId: "dep-ev-adm",
      designation: "Senior Accountant",
      phone: "9841334455",
      email: "accountant@everest.edu.np",
      salaryNpr: 45000,
      joinDate: "2019-04-14",
      status: "ACTIVE",
    },
    {
      id: "stf-an-1",
      schoolId: "sch-annapurna",
      employeeId: "AMA-001",
      fullName: "Milan Pun",
      fullNameNp: "मिलन पुन",
      departmentId: "dep-an-sci",
      designation: "Head of Science",
      phone: "9856022334",
      email: "milan@annapurna.edu.np",
      salaryNpr: 44000,
      joinDate: "2021-04-14",
      status: "ACTIVE",
    },
  ]);

  // 7. Classes
  await db.insert(schema.classes).values([
    { id: "cls-ev-8", schoolId: "sch-everest", name: "Grade 8", nameNp: "कक्षा ८", gradeOrder: 8 },
    { id: "cls-ev-9", schoolId: "sch-everest", name: "Grade 9", nameNp: "कक्षा ९", gradeOrder: 9 },
    { id: "cls-ev-10", schoolId: "sch-everest", name: "Grade 10", nameNp: "कक्षा १०", gradeOrder: 10 },
    { id: "cls-an-10", schoolId: "sch-annapurna", name: "Grade 10", nameNp: "कक्षा १०", gradeOrder: 10 },
  ]);

  // 8. Sections
  await db.insert(schema.sections).values([
    { id: "sec-ev-8a", schoolId: "sch-everest", classId: "cls-ev-8", name: "A", roomNo: "201", capacity: 35, classTeacherId: "stf-ev-4" },
    { id: "sec-ev-9a", schoolId: "sch-everest", classId: "cls-ev-9", name: "A", roomNo: "301", capacity: 35, classTeacherId: "stf-ev-3" },
    { id: "sec-ev-10a", schoolId: "sch-everest", classId: "cls-ev-10", name: "A", roomNo: "401", capacity: 36, classTeacherId: "stf-ev-1" },
    { id: "sec-ev-10b", schoolId: "sch-everest", classId: "cls-ev-10", name: "B", roomNo: "402", capacity: 36, classTeacherId: "stf-ev-2" },
    { id: "sec-an-10a", schoolId: "sch-annapurna", classId: "cls-an-10", name: "A", roomNo: "101", capacity: 30, classTeacherId: "stf-an-1" },
  ]);

  // 9. Subjects
  await db.insert(schema.subjects).values([
    { id: "sub-ev-10-math", schoolId: "sch-everest", classId: "cls-ev-10", name: "Mathematics", nameNp: "गणित", code: "MTH-10", fullMarks: 100, passMarks: 35, teacherId: "stf-ev-1" },
    { id: "sub-ev-10-sci", schoolId: "sch-everest", classId: "cls-ev-10", name: "Science & Technology", nameNp: "विज्ञान तथा प्रविधि", code: "SCI-10", fullMarks: 100, passMarks: 35, teacherId: "stf-ev-5" },
    { id: "sub-ev-10-eng", schoolId: "sch-everest", classId: "cls-ev-10", name: "Compulsory English", nameNp: "अनिवार्य अंग्रेजी", code: "ENG-10", fullMarks: 100, passMarks: 35, teacherId: "stf-ev-2" },
    { id: "sub-ev-10-nep", schoolId: "sch-everest", classId: "cls-ev-10", name: "Compulsory Nepali", nameNp: "अनिवार्य नेपाली", code: "NEP-10", fullMarks: 100, passMarks: 35, teacherId: "stf-ev-4" },
    { id: "sub-ev-10-soc", schoolId: "sch-everest", classId: "cls-ev-10", name: "Social Studies", nameNp: "सामाजिक अध्ययन", code: "SOC-10", fullMarks: 100, passMarks: 35, teacherId: "stf-ev-3" },
    { id: "sub-ev-9-math", schoolId: "sch-everest", classId: "cls-ev-9", name: "Mathematics", nameNp: "गणित", code: "MTH-09", fullMarks: 100, passMarks: 35, teacherId: "stf-ev-1" },
    { id: "sub-ev-8-math", schoolId: "sch-everest", classId: "cls-ev-8", name: "Mathematics", nameNp: "गणित", code: "MTH-08", fullMarks: 100, passMarks: 35, teacherId: "stf-ev-1" },
    { id: "sub-an-10-sci", schoolId: "sch-annapurna", classId: "cls-an-10", name: "Science", nameNp: "विज्ञान", code: "SCI-10", fullMarks: 100, passMarks: 35, teacherId: "stf-an-1" },
  ]);

  // 10. Class Routine (Nepal school week: Sunday to Friday)
  await db.insert(schema.routines).values([
    { id: "rt-1", schoolId: "sch-everest", classId: "cls-ev-10", sectionId: "sec-ev-10a", subjectId: "sub-ev-10-math", teacherId: "stf-ev-1", dayOfWeek: "Sunday", startTime: "10:00", endTime: "10:45", roomNo: "401" },
    { id: "rt-2", schoolId: "sch-everest", classId: "cls-ev-10", sectionId: "sec-ev-10a", subjectId: "sub-ev-10-sci", teacherId: "stf-ev-5", dayOfWeek: "Sunday", startTime: "10:45", endTime: "11:30", roomNo: "401" },
    { id: "rt-3", schoolId: "sch-everest", classId: "cls-ev-10", sectionId: "sec-ev-10a", subjectId: "sub-ev-10-eng", teacherId: "stf-ev-2", dayOfWeek: "Sunday", startTime: "11:30", endTime: "12:15", roomNo: "401" },
    { id: "rt-4", schoolId: "sch-everest", classId: "cls-ev-10", sectionId: "sec-ev-10a", subjectId: "sub-ev-10-nep", teacherId: "stf-ev-4", dayOfWeek: "Monday", startTime: "10:00", endTime: "10:45", roomNo: "401" },
    { id: "rt-5", schoolId: "sch-everest", classId: "cls-ev-10", sectionId: "sec-ev-10a", subjectId: "sub-ev-10-soc", teacherId: "stf-ev-3", dayOfWeek: "Monday", startTime: "10:45", endTime: "11:30", roomNo: "401" },
    { id: "rt-6", schoolId: "sch-everest", classId: "cls-ev-10", sectionId: "sec-ev-10a", subjectId: "sub-ev-10-math", teacherId: "stf-ev-1", dayOfWeek: "Tuesday", startTime: "10:00", endTime: "10:45", roomNo: "401" },
    { id: "rt-7", schoolId: "sch-everest", classId: "cls-ev-10", sectionId: "sec-ev-10a", subjectId: "sub-ev-10-sci", teacherId: "stf-ev-5", dayOfWeek: "Wednesday", startTime: "10:00", endTime: "10:45", roomNo: "Lab 1" },
    { id: "rt-8", schoolId: "sch-everest", classId: "cls-ev-10", sectionId: "sec-ev-10a", subjectId: "sub-ev-10-eng", teacherId: "stf-ev-2", dayOfWeek: "Thursday", startTime: "10:00", endTime: "10:45", roomNo: "401" },
    { id: "rt-9", schoolId: "sch-everest", classId: "cls-ev-10", sectionId: "sec-ev-10a", subjectId: "sub-ev-10-nep", teacherId: "stf-ev-4", dayOfWeek: "Friday", startTime: "10:00", endTime: "10:45", roomNo: "401" },
  ]);

  // 11. Students (Isolated per tenant!)
  const everestStudents = [
    { id: "stu-ev-1", userId: "usr-ev-student", parentUserId: "usr-ev-parent", admissionNo: "EV-2083-001", rollNo: 1, fullName: "Aarav Sharma", fullNameNp: "आरव शर्मा", gender: "MALE", dob: "2010-08-15", classId: "cls-ev-10", sectionId: "sec-ev-10a", guardianName: "Hari Prasad Sharma", guardianPhone: "9841667788", guardianEmail: "parent@everest.edu.np", address: "New Baneshwor, Kathmandu", bloodGroup: "O+", admissionDate: "2024-04-14" },
    { id: "stu-ev-2", userId: null, parentUserId: null, admissionNo: "EV-2083-002", rollNo: 2, fullName: "Sita Tamang", fullNameNp: "सीता तामाङ", gender: "FEMALE", dob: "2010-05-22", classId: "cls-ev-10", sectionId: "sec-ev-10a", guardianName: "Pemba Tamang", guardianPhone: "9841223311", guardianEmail: "pemba@example.com", address: "Koteshwor, Kathmandu", bloodGroup: "A+", admissionDate: "2024-04-14" },
    { id: "stu-ev-3", userId: null, parentUserId: null, admissionNo: "EV-2083-003", rollNo: 3, fullName: "Pranav Shrestha", fullNameNp: "प्रणव श्रेष्ठ", gender: "MALE", dob: "2010-11-03", classId: "cls-ev-10", sectionId: "sec-ev-10a", guardianName: "Rajesh Shrestha", guardianPhone: "9841554422", guardianEmail: "rajesh@example.com", address: "Patan, Lalitpur", bloodGroup: "B+", admissionDate: "2024-04-16" },
    { id: "stu-ev-4", userId: null, parentUserId: null, admissionNo: "EV-2083-004", rollNo: 4, fullName: "Ananya Koirala", fullNameNp: "अनन्या कोइराला", gender: "FEMALE", dob: "2010-09-12", classId: "cls-ev-10", sectionId: "sec-ev-10a", guardianName: "Mohan Koirala", guardianPhone: "9841778899", guardianEmail: "mohan@example.com", address: "Chabahil, Kathmandu", bloodGroup: "AB+", admissionDate: "2024-04-14" },
    { id: "stu-ev-5", userId: null, parentUserId: null, admissionNo: "EV-2083-005", rollNo: 5, fullName: "Bibek Magar", fullNameNp: "विवेक मगर", gender: "MALE", dob: "2010-03-19", classId: "cls-ev-10", sectionId: "sec-ev-10a", guardianName: "Kamal Magar", guardianPhone: "9841889900", guardianEmail: "kamal@example.com", address: "Bhaktapur-4, Bhaktapur", bloodGroup: "O-", admissionDate: "2024-04-18" },
    { id: "stu-ev-6", userId: null, parentUserId: null, admissionNo: "EV-2083-006", rollNo: 6, fullName: "Nisha Subedi", fullNameNp: "निशा सुवेदी", gender: "FEMALE", dob: "2010-07-07", classId: "cls-ev-10", sectionId: "sec-ev-10a", guardianName: "Bishnu Subedi", guardianPhone: "9841112233", guardianEmail: "bishnu@example.com", address: "Kalanki, Kathmandu", bloodGroup: "A-", admissionDate: "2024-04-14" },
    { id: "stu-ev-7", userId: null, parentUserId: null, admissionNo: "EV-2083-007", rollNo: 1, fullName: "Rohan Basnet", fullNameNp: "रोहन बस्नेत", gender: "MALE", dob: "2011-04-10", classId: "cls-ev-9", sectionId: "sec-ev-9a", guardianName: "Narayan Basnet", guardianPhone: "9841441122", guardianEmail: "narayan@example.com", address: "Maharajgunj, Kathmandu", bloodGroup: "B+", admissionDate: "2025-04-14" },
    { id: "stu-ev-8", userId: null, parentUserId: "usr-ev-parent", admissionNo: "EV-2083-008", rollNo: 1, fullName: "Aanya Sharma", fullNameNp: "आन्या शर्मा", gender: "FEMALE", dob: "2012-10-25", classId: "cls-ev-8", sectionId: "sec-ev-8a", guardianName: "Hari Prasad Sharma", guardianPhone: "9841667788", guardianEmail: "parent@everest.edu.np", address: "New Baneshwor, Kathmandu", bloodGroup: "O+", admissionDate: "2025-04-14" },
    { id: "stu-ev-9", userId: null, parentUserId: null, admissionNo: "EV-2083-009", rollNo: 2, fullName: "Kritika Dahal", fullNameNp: "कृतिका दाहाल", gender: "FEMALE", dob: "2012-01-18", classId: "cls-ev-8", sectionId: "sec-ev-8a", guardianName: "Shiva Dahal", guardianPhone: "9841665544", guardianEmail: "shiva@example.com", address: "Boudha, Kathmandu", bloodGroup: "A+", admissionDate: "2025-04-15" },
    { id: "stu-ev-10", userId: null, parentUserId: null, admissionNo: "EV-2083-010", rollNo: 2, fullName: "Sushant Lama", fullNameNp: "सुशान्त लामा", gender: "MALE", dob: "2011-12-02", classId: "cls-ev-9", sectionId: "sec-ev-9a", guardianName: "Dawa Lama", guardianPhone: "9841998877", guardianEmail: "dawa@example.com", address: "Jorpati, Kathmandu", bloodGroup: "B-", admissionDate: "2025-04-14" },
  ];

  await db.insert(schema.students).values([
    ...everestStudents.map((s) => ({
      ...s,
      schoolId: "sch-everest",
      status: "ACTIVE" as const,
      documentsNote: "Birth certificate & transfer slip verified",
    })),
    {
      id: "stu-an-1",
      schoolId: "sch-annapurna",
      userId: null,
      parentUserId: null,
      admissionNo: "AMA-2083-001",
      rollNo: 1,
      fullName: "Subham Gurung",
      fullNameNp: "शुभम गुरुङ",
      gender: "MALE",
      dob: "2010-06-15",
      classId: "cls-an-10",
      sectionId: "sec-an-10a",
      guardianName: "Dilip Gurung",
      guardianPhone: "9856099887",
      guardianEmail: "dilip@example.com",
      address: "Lakeside, Pokhara",
      bloodGroup: "O+",
      documentsNote: "Verified",
      status: "ACTIVE",
      admissionDate: "2024-04-14",
    },
    {
      id: "stu-an-2",
      schoolId: "sch-annapurna",
      userId: null,
      parentUserId: null,
      admissionNo: "AMA-2083-002",
      rollNo: 2,
      fullName: "Meera Adhikari",
      fullNameNp: "मीरा अधिकारी",
      gender: "FEMALE",
      dob: "2010-09-21",
      classId: "cls-an-10",
      sectionId: "sec-an-10a",
      guardianName: "Gopal Adhikari",
      guardianPhone: "9856077665",
      guardianEmail: "gopal@example.com",
      address: "Mahendrapul, Pokhara",
      bloodGroup: "A+",
      documentsNote: "Verified",
      status: "ACTIVE",
      admissionDate: "2024-04-15",
    },
  ]);

  // 12. Fee Structures
  await db.insert(schema.feeStructures).values([
    { id: "fs-1", schoolId: "sch-everest", classId: "cls-ev-10", feeType: "TUITION", title: "Monthly Tuition Fee (Grade 10)", titleNp: "मासिक शिक्षण शुल्क (कक्षा १०)", amountNpr: 4500, frequency: "Monthly" },
    { id: "fs-2", schoolId: "sch-everest", classId: "cls-ev-10", feeType: "EXAM", title: "Terminal Examination Fee", titleNp: "त्रैमासिक परीक्षा शुल्क", amountNpr: 1200, frequency: "Termly" },
    { id: "fs-3", schoolId: "sch-everest", classId: null, feeType: "ADMISSION", title: "Annual Admission Fee", titleNp: "वार्षिक भर्ना शुल्क", amountNpr: 10000, frequency: "Yearly" },
    { id: "fs-4", schoolId: "sch-everest", classId: null, feeType: "TRANSPORT", title: "School Bus Fee (Zone A)", titleNp: "विद्यालय बस शुल्क", amountNpr: 2200, frequency: "Monthly" },
  ]);

  // 13. Invoices
  await db.insert(schema.invoices).values([
    { id: "inv-1", schoolId: "sch-everest", studentId: "stu-ev-1", invoiceNo: "INV-2083-1001", feeType: "TUITION", title: "Mangsir 2083 Tuition Fee", titleNp: "मंसिर २०८३ शिक्षण शुल्क", amountNpr: 4500, discountNpr: 500, totalNpr: 4000, paidNpr: 4000, status: "PAID", dueDate: isoDaysAgo(5), paidDate: isoDaysAgo(7), paymentMethod: "ESEWA", notes: "Merit scholarship NPR 500 applied" },
    { id: "inv-2", schoolId: "sch-everest", studentId: "stu-ev-1", invoiceNo: "INV-2083-1002", feeType: "EXAM", title: "First Term Exam Fee", titleNp: "प्रथम त्रैमासिक परीक्षा शुल्क", amountNpr: 1200, discountNpr: 0, totalNpr: 1200, paidNpr: 0, status: "PENDING", dueDate: isoDaysAhead(10), paidDate: null, paymentMethod: "CASH", notes: "" },
    { id: "inv-3", schoolId: "sch-everest", studentId: "stu-ev-2", invoiceNo: "INV-2083-1003", feeType: "TUITION", title: "Mangsir 2083 Tuition Fee", titleNp: "मंसिर २०८३ शिक्षण शुल्क", amountNpr: 4500, discountNpr: 0, totalNpr: 4500, paidNpr: 4500, status: "PAID", dueDate: isoDaysAgo(5), paidDate: isoDaysAgo(6), paymentMethod: "KHALTI", notes: "" },
    { id: "inv-4", schoolId: "sch-everest", studentId: "stu-ev-3", invoiceNo: "INV-2083-1004", feeType: "TUITION", title: "Mangsir 2083 Tuition Fee", titleNp: "मंसिर २०८३ शिक्षण शुल्क", amountNpr: 4500, discountNpr: 0, totalNpr: 4500, paidNpr: 2000, status: "PARTIAL", dueDate: isoDaysAgo(3), paidDate: isoDaysAgo(3), paymentMethod: "BANK", notes: "Partial deposit received" },
    { id: "inv-5", schoolId: "sch-everest", studentId: "stu-ev-4", invoiceNo: "INV-2083-1005", feeType: "TRANSPORT", title: "Bus Fee — Poush 2083", titleNp: "बस शुल्क — पौष २०८३", amountNpr: 2200, discountNpr: 0, totalNpr: 2200, paidNpr: 0, status: "OVERDUE", dueDate: isoDaysAgo(8), paidDate: null, paymentMethod: "CASH", notes: "Reminder sent" },
    { id: "inv-6", schoolId: "sch-everest", studentId: "stu-ev-5", invoiceNo: "INV-2083-1006", feeType: "ADMISSION", title: "Annual Admission Renewal", titleNp: "वार्षिक भर्ना नवीकरण", amountNpr: 10000, discountNpr: 1000, totalNpr: 9000, paidNpr: 9000, status: "PAID", dueDate: isoDaysAgo(15), paidDate: isoDaysAgo(18), paymentMethod: "BANK", notes: "Sibling discount 10%" },
    { id: "inv-7", schoolId: "sch-everest", studentId: "stu-ev-8", invoiceNo: "INV-2083-1007", feeType: "TUITION", title: "Mangsir 2083 Tuition Fee", titleNp: "मंसिर २०८३ शिक्षण शुल्क", amountNpr: 3800, discountNpr: 300, totalNpr: 3500, paidNpr: 3500, status: "PAID", dueDate: isoDaysAgo(5), paidDate: isoDaysAgo(4), paymentMethod: "ESEWA", notes: "Sibling discount applied" },
  ]);

  // 14. Expenses
  await db.insert(schema.expenses).values([
    { id: "exp-1", schoolId: "sch-everest", title: "Staff Salaries — Kartik 2083", category: "Payroll", amountNpr: 236000, date: isoDaysAgo(20), notes: "Bank disbursement completed", recordedBy: "Suman Bhattarai" },
    { id: "exp-2", schoolId: "sch-everest", title: "Electricity & Internet Bill", category: "Utilities", amountNpr: 18500, date: isoDaysAgo(12), notes: "NEA + WorldLink Fiber", recordedBy: "Suman Bhattarai" },
    { id: "exp-3", schoolId: "sch-everest", title: "Physics Lab Equipment", category: "Academic", amountNpr: 32000, date: isoDaysAgo(8), notes: "Microscopes & glass slides", recordedBy: "Suman Bhattarai" },
    { id: "exp-4", schoolId: "sch-everest", title: "School Bus Fuel & Service", category: "Transport", amountNpr: 24500, date: isoDaysAgo(4), notes: "Monthly diesel & servicing", recordedBy: "Suman Bhattarai" },
  ]);

  // 15. Salary Payments & Leave Requests
  await db.insert(schema.salaryPayments).values([
    { id: "sal-1", schoolId: "sch-everest", staffId: "stf-ev-1", monthLabel: "Mangsir 2083", amountNpr: 42000, paidDate: isoDaysAgo(14), method: "BANK", status: "PAID" },
    { id: "sal-2", schoolId: "sch-everest", staffId: "stf-ev-2", monthLabel: "Mangsir 2083", amountNpr: 38000, paidDate: isoDaysAgo(14), method: "BANK", status: "PAID" },
    { id: "sal-3", schoolId: "sch-everest", staffId: "stf-ev-6", monthLabel: "Mangsir 2083", amountNpr: 45000, paidDate: isoDaysAgo(14), method: "BANK", status: "PAID" },
  ]);

  await db.insert(schema.leaveRequests).values([
    { id: "lv-1", schoolId: "sch-everest", staffId: "stf-ev-3", leaveType: "Sick Leave", fromDate: isoDaysAhead(2), toDate: isoDaysAhead(3), reason: "Medical checkup at Teaching Hospital", status: "PENDING" },
    { id: "lv-2", schoolId: "sch-everest", staffId: "stf-ev-4", leaveType: "Casual", fromDate: isoDaysAgo(10), toDate: isoDaysAgo(9), reason: "Family function", status: "APPROVED", reviewedBy: "Dr. Prakash Poudel" },
  ]);

  // 16. Attendance (Last 5 days for Everest students & staff)
  const attRows: (typeof schema.studentAttendance.$inferInsert)[] = [];
  for (let d = 4; d >= 0; d--) {
    const dateStr = isoDaysAgo(d);
    everestStudents.forEach((st, idx) => {
      let status: "PRESENT" | "ABSENT" | "LATE" | "LEAVE" = "PRESENT";
      if ((idx === 4 && d === 0) || (idx === 2 && d === 2)) status = "ABSENT";
      else if (idx === 5 && d === 1) status = "LATE";
      else if (idx === 3 && d === 3) status = "LEAVE";
      attRows.push({
        id: `sa-${st.id}-${d}`,
        schoolId: "sch-everest",
        studentId: st.id,
        classId: st.classId,
        sectionId: st.sectionId,
        date: dateStr,
        status,
        note: status === "ABSENT" ? "No prior notice" : "",
        notifiedParent: status === "ABSENT",
      });
    });
  }
  await db.insert(schema.studentAttendance).values(attRows);

  const staffIds = ["stf-ev-1", "stf-ev-2", "stf-ev-3", "stf-ev-4", "stf-ev-5", "stf-ev-6"];
  await db.insert(schema.staffAttendance).values(
    staffIds.map((sid, idx) => ({
      id: `sta-${sid}-0`,
      schoolId: "sch-everest",
      staffId: sid,
      date: isoDaysAgo(0),
      status: idx === 2 ? ("LATE" as const) : ("PRESENT" as const),
      note: idx === 2 ? "Traffic delay" : "",
    }))
  );

  // 17. Exams & Marks (NEB/SEE GPA grading)
  await db.insert(schema.exams).values([
    {
      id: "exm-ev-1",
      schoolId: "sch-everest",
      name: "First Terminal Examination 2083",
      nameNp: "प्रथम त्रैमासिक परीक्षा २०८३",
      term: "First Term",
      classId: "cls-ev-10",
      startDate: isoDaysAgo(25),
      endDate: isoDaysAgo(18),
      published: true,
    },
    {
      id: "exm-ev-2",
      schoolId: "sch-everest",
      name: "Second Terminal Examination 2083",
      nameNp: "दोस्रो त्रैमासिक परीक्षा २०८३",
      term: "Second Term",
      classId: "cls-ev-10",
      startDate: isoDaysAhead(14),
      endDate: isoDaysAhead(21),
      published: false,
    },
  ]);

  const grade10Subjects = ["sub-ev-10-math", "sub-ev-10-sci", "sub-ev-10-eng", "sub-ev-10-nep", "sub-ev-10-soc"];
  const scoreMatrix: Record<string, number[]> = {
    "stu-ev-1": [92, 88, 84, 82, 86],
    "stu-ev-2": [78, 81, 86, 90, 79],
    "stu-ev-3": [95, 91, 76, 74, 80],
    "stu-ev-4": [68, 72, 88, 85, 77],
    "stu-ev-5": [54, 62, 60, 65, 58],
    "stu-ev-6": [84, 79, 92, 88, 83],
  };

  const markRows: (typeof schema.examMarks.$inferInsert)[] = [];
  for (const [studentId, scores] of Object.entries(scoreMatrix)) {
    scores.forEach((score, i) => {
      const g = calculateGrade(score, 100);
      markRows.push({
        id: `mk-${studentId}-${i}`,
        schoolId: "sch-everest",
        examId: "exm-ev-1",
        studentId,
        subjectId: grade10Subjects[i],
        marksObtained: score,
        fullMarks: 100,
        grade: g.grade,
        gpa: g.gpa,
      });
    });
  }
  await db.insert(schema.examMarks).values(markRows);

  // 18. Homework
  await db.insert(schema.homework).values([
    { id: "hw-1", schoolId: "sch-everest", classId: "cls-ev-10", sectionId: "sec-ev-10a", subjectId: "sub-ev-10-math", teacherId: "stf-ev-1", title: "Trigonometry Exercise 5.2 (Q1–Q10)", description: "Solve all height and distance word problems neatly in your notebook.", dueDate: isoDaysAhead(2) },
    { id: "hw-2", schoolId: "sch-everest", classId: "cls-ev-10", sectionId: "sec-ev-10a", subjectId: "sub-ev-10-sci", teacherId: "stf-ev-5", title: "Newton's Laws Lab Report", description: "Submit observations and force diagram from today's experiment.", dueDate: isoDaysAhead(3) },
    { id: "hw-3", schoolId: "sch-everest", classId: "cls-ev-10", sectionId: "sec-ev-10a", subjectId: "sub-ev-10-nep", teacherId: "stf-ev-4", title: "निबन्ध: डिजिटल शिक्षाको महत्व", description: "कम्तिमा ३०० शब्दमा स्वच्छ अक्षरमा निबन्ध लेख्नुहोस्।", dueDate: isoDaysAhead(4) },
  ]);

  // 19. Notices (incl. Trial expiration alert!)
  await db.insert(schema.notices).values([
    {
      id: "not-trial-1",
      schoolId: "sch-everest",
      title: "Free Trial Ends in 5 Days",
      titleNp: "निःशुल्क परीक्षण ५ दिनमा समाप्त हुँदैछ",
      content: "Your 7-day free trial of ShikshaHub will expire soon. Upgrade to the Pro Plan ($15/month) from Subscription settings to avoid service interruption.",
      contentNp: "तपाईंको शिक्षा हबको ७-दिनको निःशुल्क परीक्षण छिट्टै समाप्त हुँदैछ। सेवा निरन्तर राख्न सदस्यता पृष्ठबाट प्रो प्लान ($१५/महिना) मा अपग्रेड गर्नुहोस्।",
      audience: "ADMIN",
      priority: "URGENT",
      createdBy: "ShikshaHub Billing",
      isTrialAlert: true,
    },
    {
      id: "not-1",
      schoolId: "sch-everest",
      title: "Second Terminal Exam Routine Published",
      titleNp: "दोस्रो त्रैमासिक परीक्षाको तालिका प्रकाशित",
      content: "The Second Terminal Examination for Grade 8–10 begins in two weeks. Parents are requested to clear pending dues before admit card distribution.",
      contentNp: "कक्षा ८–१० को दोस्रो त्रैमासिक परीक्षा दुई हप्तापछि सुरु हुँदैछ। प्रवेशपत्र वितरण अगाडि बाँकी शुल्क बुझाउन अभिभावकहरूलाई अनुरोध गरिन्छ।",
      audience: "ALL",
      priority: "HIGH",
      createdBy: "Dr. Prakash Poudel",
      isTrialAlert: false,
    },
    {
      id: "not-2",
      schoolId: "sch-everest",
      title: "Parent-Teacher Meeting — Saturday 10:00 AM",
      titleNp: "अभिभावक-शिक्षक बैठक — शनिबार बिहान १०:०० बजे",
      content: "All parents of Grade 10 students are invited to review First Terminal GPA reports and SEE preparation roadmap.",
      contentNp: "कक्षा १० का सम्पूर्ण अभिभावकहरूलाई प्रथम त्रैमासिक नतिजा र SEE तयारीबारे छलफल गर्न आमन्त्रण गरिन्छ।",
      audience: "PARENTS",
      priority: "NORMAL",
      createdBy: "Nirmala Adhikari",
      isTrialAlert: false,
    },
    {
      id: "not-3",
      schoolId: "sch-everest",
      title: "Winter Vacation Notice",
      titleNp: "हिउँदे बिदा सम्बन्धी सूचना",
      content: "School will remain closed for 10 days starting from 15 Poush 2083 BS. Extra SEE coaching classes will continue online.",
      contentNp: "पौष १५, २०८३ देखि १० दिन विद्यालय बिदा रहनेछ। SEE तयारी कक्षा अनलाइन सञ्चालन हुनेछ।",
      audience: "ALL",
      priority: "NORMAL",
      createdBy: "Administration",
      isTrialAlert: false,
    },
  ]);
}
