import type { AuthContext, UserRole } from "./auth";
import { NextResponse } from "next/server";
import { getAuthContext } from "./auth";

export const ALL_ROLES: UserRole[] = [
  "SUPER_ADMIN",
  "SCHOOL_ADMIN",
  "PRINCIPAL",
  "ACCOUNTANT",
  "TEACHER",
  "STUDENT",
  "PARENT",
];

export const ADMIN_ROLES: UserRole[] = ["SCHOOL_ADMIN", "PRINCIPAL"];
export const STAFF_ROLES: UserRole[] = ["SCHOOL_ADMIN", "PRINCIPAL", "ACCOUNTANT", "TEACHER"];

export interface RequireOptions {
  roles?: UserRole[];
  requireTenant?: boolean;
  /** Allow even when school subscription is expired (e.g. billing, notices, settings, read-only profile). */
  allowWhenExpired?: boolean;
}

export async function requireApiAuth(options: RequireOptions = {}): Promise<
  | { ok: true; ctx: AuthContext }
  | { ok: false; response: NextResponse }
> {
  const ctx = await getAuthContext();
  if (!ctx) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized. Please sign in." }, { status: 401 }),
    };
  }

  if (options.roles && !options.roles.includes(ctx.user.role)) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Forbidden: insufficient role permissions." }, { status: 403 }),
    };
  }

  if (options.requireTenant !== false && ctx.user.role !== "SUPER_ADMIN") {
    if (!ctx.user.schoolId || !ctx.school) {
      return {
        ok: false,
        response: NextResponse.json({ error: "Tenant school context missing." }, { status: 403 }),
      };
    }

    if (!options.allowWhenExpired && ctx.school.isAccessRestricted) {
      return {
        ok: false,
        response: NextResponse.json(
          {
            error: "Your school trial or subscription has expired. Please upgrade to restore access.",
            code: "SUBSCRIPTION_EXPIRED",
          },
          { status: 402 }
        ),
      };
    }
  }

  return { ok: true, ctx };
}

export function canManageStudents(role: UserRole) {
  return role === "SCHOOL_ADMIN" || role === "PRINCIPAL";
}

export function canManageFees(role: UserRole) {
  return role === "SCHOOL_ADMIN" || role === "ACCOUNTANT" || role === "PRINCIPAL";
}

export function canManageAcademics(role: UserRole) {
  return role === "SCHOOL_ADMIN" || role === "PRINCIPAL";
}

export function canMarkAttendance(role: UserRole) {
  return role === "SCHOOL_ADMIN" || role === "PRINCIPAL" || role === "TEACHER";
}

export function canManageExams(role: UserRole) {
  return role === "SCHOOL_ADMIN" || role === "PRINCIPAL" || role === "TEACHER";
}

export function canManageStaff(role: UserRole) {
  return role === "SCHOOL_ADMIN" || role === "PRINCIPAL";
}
