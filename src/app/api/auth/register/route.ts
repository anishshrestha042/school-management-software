import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  schools,
  users,
  academicSessions,
  classes,
  sections,
  notices,
} from "@/db/schema";
import { signSessionToken, setSessionCookie } from "@/lib/auth";
import { slugify } from "@/lib/utils";
import { getCurrentBSYear } from "@/lib/bs-calendar";

const registerSchema = z.object({
  schoolName: z.string().min(2).max(120),
  schoolNameNp: z.string().max(120).optional().default(""),
  district: z.string().min(2).max(60).optional().default("Kathmandu"),
  address: z.string().max(200).optional().default(""),
  phone: z.string().max(30).optional().default(""),
  adminName: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(6).max(100),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please check all required registration fields.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const db = await getDb();
    const email = parsed.data.email.trim().toLowerCase();
    const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (existing.length > 0) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }

    const schoolId = `sch-${crypto.randomUUID().slice(0, 8)}`;
    const userId = `usr-${crypto.randomUUID().slice(0, 8)}`;
    const slug = `${slugify(parsed.data.schoolName) || "school"}-${crypto.randomBytes(2).toString("hex")}`;
    const trialDays = Number(process.env.TRIAL_DAYS || 7);
    const trialEndsAt = new Date();
    trialEndsAt.setDate(trialEndsAt.getDate() + trialDays);

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);

    await db.insert(schools).values({
      id: schoolId,
      name: parsed.data.schoolName.trim(),
      nameNp: parsed.data.schoolNameNp.trim() || parsed.data.schoolName.trim(),
      slug,
      district: parsed.data.district.trim(),
      address: parsed.data.address.trim() || `${parsed.data.district.trim()}, Nepal`,
      phone: parsed.data.phone.trim(),
      email,
      establishedBs: `${getCurrentBSYear()} BS`,
      subscriptionStatus: "TRIAL",
      plan: "TRIAL",
      trialEndsAt,
      isActive: true,
    });

    await db.insert(users).values({
      id: userId,
      schoolId,
      name: parsed.data.adminName.trim(),
      nameNp: parsed.data.adminName.trim(),
      email,
      passwordHash,
      role: "SCHOOL_ADMIN",
      preferredLanguage: "en",
      preferredCalendar: "BS",
      phone: parsed.data.phone.trim(),
      isActive: true,
    });

    // Bootstrap default academic session & starter classes for immediate usability
    const bsYear = getCurrentBSYear();
    await db.insert(academicSessions).values({
      id: `ses-${crypto.randomUUID().slice(0, 8)}`,
      schoolId,
      name: `${bsYear} BS`,
      startDate: new Date().toISOString().slice(0, 10),
      endDate: new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10),
      isCurrent: true,
    });

    const starterClassId = `cls-${crypto.randomUUID().slice(0, 8)}`;
    await db.insert(classes).values({
      id: starterClassId,
      schoolId,
      name: "Grade 10",
      nameNp: "कक्षा १०",
      gradeOrder: 10,
    });
    await db.insert(sections).values({
      id: `sec-${crypto.randomUUID().slice(0, 8)}`,
      schoolId,
      classId: starterClassId,
      name: "A",
      roomNo: "101",
      capacity: 40,
    });

    // Welcome + trial notice
    await db.insert(notices).values({
      id: `not-${crypto.randomUUID().slice(0, 8)}`,
      schoolId,
      title: `Welcome! Your ${trialDays}-Day Free Trial Has Started`,
      titleNp: `स्वागत छ! तपाईंको ${trialDays}-दिने निःशुल्क परीक्षण सुरु भएको छ`,
      content: `Explore all ShikshaHub modules for ${trialDays} days with no payment required. Upgrade to Pro ($15/month) anytime from Subscription & Billing.`,
      contentNp: `${trialDays} दिनसम्म सबै सुविधा निःशुल्क प्रयोग गर्नुहोस्। जुनसुकै बेला सदस्यता पृष्ठबाट प्रो प्लान ($१५/महिना) मा अपग्रेड गर्न सक्नुहुन्छ।`,
      audience: "ADMIN",
      priority: "HIGH",
      createdBy: "ShikshaHub Billing",
      isTrialAlert: true,
    });

    const token = await signSessionToken({
      userId,
      schoolId,
      role: "SCHOOL_ADMIN",
      email,
      name: parsed.data.adminName.trim(),
    });
    await setSessionCookie(token);

    return NextResponse.json(
      {
        schoolId,
        userId,
        trialEndsAt: trialEndsAt.toISOString(),
        message: `School registered with a ${trialDays}-day free trial.`,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Registration failed." }, { status: 500 });
  }
}
