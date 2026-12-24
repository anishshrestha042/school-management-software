import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users, schools } from "@/db/schema";
import { daysUntil, isExpiredDate } from "@/lib/utils";

export const SESSION_COOKIE_NAME = "shikshahub_session";

export type UserRole =
  | "SUPER_ADMIN"
  | "SCHOOL_ADMIN"
  | "PRINCIPAL"
  | "ACCOUNTANT"
  | "TEACHER"
  | "STUDENT"
  | "PARENT";

export interface SessionPayload {
  userId: string;
  schoolId: string | null;
  role: UserRole;
  email: string;
  name: string;
}

export interface AuthContext {
  user: {
    id: string;
    schoolId: string | null;
    name: string;
    nameNp: string;
    email: string;
    role: UserRole;
    preferredLanguage: "en" | "np";
    preferredCalendar: "BS" | "AD";
    phone: string;
  };
  school: {
    id: string;
    name: string;
    nameNp: string;
    slug: string;
    district: string;
    address: string;
    phone: string;
    email: string;
    establishedBs: string;
    subscriptionStatus: "TRIAL" | "ACTIVE" | "EXPIRED" | "CANCELLED";
    plan: string;
    trialEndsAt: string;
    subscriptionEndsAt: string | null;
    daysRemaining: number;
    isAccessRestricted: boolean;
  } | null;
}

function getSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET || "shikshahub-dev-secret-change-in-production-2083";
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return await new SignJWT(payload as unknown as Record<string, unknown>)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (!payload.userId || !payload.role) return null;
    return {
      userId: String(payload.userId),
      schoolId: payload.schoolId ? String(payload.schoolId) : null,
      role: payload.role as UserRole,
      email: String(payload.email ?? ""),
      name: String(payload.name ?? ""),
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(token: string) {
  const cookieStore = await cookies();
  const isHttps = Boolean(process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://"));
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function getAuthContext(): Promise<AuthContext | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const db = await getDb();
  const [userRow] = await db.select().from(users).where(eq(users.id, payload.userId)).limit(1);
  if (!userRow || !userRow.isActive) return null;

  let schoolCtx: AuthContext["school"] = null;
  if (userRow.schoolId) {
    const [schoolRow] = await db.select().from(schools).where(eq(schools.id, userRow.schoolId)).limit(1);
    if (schoolRow) {
      let effectiveStatus = schoolRow.subscriptionStatus;
      let isRestricted = false;
      let remaining = 0;

      if (effectiveStatus === "TRIAL") {
        if (isExpiredDate(schoolRow.trialEndsAt)) {
          effectiveStatus = "EXPIRED";
          isRestricted = true;
          await db
            .update(schools)
            .set({ subscriptionStatus: "EXPIRED" })
            .where(eq(schools.id, schoolRow.id));
        } else {
          remaining = daysUntil(schoolRow.trialEndsAt);
        }
      } else if (effectiveStatus === "ACTIVE") {
        if (schoolRow.subscriptionEndsAt && isExpiredDate(schoolRow.subscriptionEndsAt)) {
          effectiveStatus = "EXPIRED";
          isRestricted = true;
          await db
            .update(schools)
            .set({ subscriptionStatus: "EXPIRED" })
            .where(eq(schools.id, schoolRow.id));
        } else {
          remaining = daysUntil(schoolRow.subscriptionEndsAt);
        }
      } else {
        isRestricted = true;
      }

      schoolCtx = {
        id: schoolRow.id,
        name: schoolRow.name,
        nameNp: schoolRow.nameNp,
        slug: schoolRow.slug,
        district: schoolRow.district,
        address: schoolRow.address,
        phone: schoolRow.phone,
        email: schoolRow.email,
        establishedBs: schoolRow.establishedBs,
        subscriptionStatus: effectiveStatus,
        plan: schoolRow.plan,
        trialEndsAt: schoolRow.trialEndsAt.toISOString(),
        subscriptionEndsAt: schoolRow.subscriptionEndsAt ? schoolRow.subscriptionEndsAt.toISOString() : null,
        daysRemaining: remaining,
        isAccessRestricted: isRestricted,
      };
    }
  }

  return {
    user: {
      id: userRow.id,
      schoolId: userRow.schoolId,
      name: userRow.name,
      nameNp: userRow.nameNp,
      email: userRow.email,
      role: userRow.role as UserRole,
      preferredLanguage: userRow.preferredLanguage === "np" ? "np" : "en",
      preferredCalendar: userRow.preferredCalendar === "AD" ? "AD" : "BS",
      phone: userRow.phone,
    },
    school: schoolCtx,
  };
}
