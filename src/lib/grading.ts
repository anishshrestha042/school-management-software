export interface GradeResult {
  grade: string;
  gpa: number;
  percentage: number;
  remarkEn: string;
  remarkNp: string;
  passed: boolean;
}

/**
 * Official Nepal NEB / SEE Letter Grading Scale (2078/2080 directive).
 */
export function calculateGrade(marksObtained: number, fullMarks: number): GradeResult {
  if (fullMarks <= 0) {
    return {
      grade: "NG",
      gpa: 0,
      percentage: 0,
      remarkEn: "Not Graded",
      remarkNp: "अवर्गीकृत",
      passed: false,
    };
  }
  const percentage = Math.round(((marksObtained / fullMarks) * 100) * 100) / 100;

  if (percentage >= 90) {
    return { grade: "A+", gpa: 4.0, percentage, remarkEn: "Outstanding", remarkNp: "सर्वोत्कृष्ट", passed: true };
  }
  if (percentage >= 80) {
    return { grade: "A", gpa: 3.6, percentage, remarkEn: "Excellent", remarkNp: "अति उत्तम", passed: true };
  }
  if (percentage >= 70) {
    return { grade: "B+", gpa: 3.2, percentage, remarkEn: "Very Good", remarkNp: "उत्तम", passed: true };
  }
  if (percentage >= 60) {
    return { grade: "B", gpa: 2.8, percentage, remarkEn: "Good", remarkNp: "राम्रो", passed: true };
  }
  if (percentage >= 50) {
    return { grade: "C+", gpa: 2.4, percentage, remarkEn: "Satisfactory", remarkNp: "सन्तोषजनक", passed: true };
  }
  if (percentage >= 40) {
    return { grade: "C", gpa: 2.0, percentage, remarkEn: "Acceptable", remarkNp: "स्वीकार्य", passed: true };
  }
  if (percentage >= 35) {
    return { grade: "D", gpa: 1.6, percentage, remarkEn: "Basic", remarkNp: "आधारभूत", passed: true };
  }
  return { grade: "NG", gpa: 0.0, percentage, remarkEn: "Not Graded", remarkNp: "अवर्गीकृत", passed: false };
}

export function calculateOverallGPA(subjectGpas: number[]): number {
  if (subjectGpas.length === 0) return 0;
  const total = subjectGpas.reduce((a, b) => a + b, 0);
  return Math.round((total / subjectGpas.length) * 100) / 100;
}

export function gradeColorClass(grade: string): string {
  switch (grade) {
    case "A+":
    case "A":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "B+":
    case "B":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "C+":
    case "C":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "D":
      return "bg-orange-50 text-orange-700 border-orange-200";
    default:
      return "bg-rose-50 text-rose-700 border-rose-200";
  }
}
