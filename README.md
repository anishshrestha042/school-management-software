# ShikshaHub (शिक्षा हब) — Multi-Tenant School Management System (SaaS) for Nepal

A modern, full-stack, bilingual (**English + नेपाली**) multi-tenant School Management System built specifically for schools in Nepal, featuring **Bikram Sambat (BS) calendar**, **7-day free trial & \$15/month SaaS billing**, **7 role-specific dashboards**, **NEB/SEE GPA grading**, and **PostgreSQL multi-tenant data isolation**.

## Technology Stack
- **Frontend**: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, shadcn/ui-inspired component system, Recharts, Lucide Icons.
- **Backend**: Node.js / Next.js Route Handlers with Zod validation, HttpOnly JWT sessions (`jose`), bcrypt password hashing (`bcryptjs`), and RBAC enforcement.
- **Database**: **PostgreSQL** via Drizzle ORM (`src/db/schema.ts`). Supports both:
  - **Production PostgreSQL** (`DATABASE_URL=postgresql://...` — includes `docker-compose.yml` & `drizzle.config.ts`).
  - **Zero-setup local embedded PostgreSQL** (`@electric-sql/pglite` persisted to `./.data/pgdata`) when `DATABASE_URL` is omitted!
- **Fonts**: `Inter` (Latin) + `Noto Sans Devanagari` (crisp Nepali Unicode) with offline fallbacks (`Nirmala UI` / `Mangal`).

## Quick Start

```bash
npm install
npm run db:seed    # Initializes PostgreSQL schema & seeds 3 isolated Nepal schools + 7 roles
npm run dev        # Opens at http://localhost:3000
```

### Using External PostgreSQL (Production / Docker)
```bash
docker compose up -d
cp .env.example .env
# Uncomment DATABASE_URL in .env
npm run db:push
npm run db:seed
npm run build
npm start
```

## Demo Credentials (Password for all: `Demo@123`)

| Role | Email | Tenant School | Plan / Notes |
| --- | --- | --- | --- |
| **Super Admin** | `super@shikshahub.np` | Platform-wide | Manage all schools, trials, MRR |
| **School Admin** | `admin@everest.edu.np` | Everest Valley Secondary (Kathmandu) | **7-day Trial (5 days left)** |
| **Principal** | `principal@everest.edu.np` | Everest Valley Secondary | Operations & leave approvals |
| **Accountant** | `accountant@everest.edu.np` | Everest Valley Secondary | Fees, receipts, expenses & payroll |
| **Teacher** | `teacher@everest.edu.np` | Everest Valley Secondary | Attendance, marks, homework |
| **Student** | `student@everest.edu.np` | Everest Valley Secondary | Aarav Sharma (Grade 10-A) |
| **Parent** | `parent@everest.edu.np` | Everest Valley Secondary | 2 children, **Nepali (नेपाली) default** |
| **School Admin (Isolated Tenant)** | `admin@annapurna.edu.np` | Annapurna Model Academy (Pokhara) | **Pro Plan Active (\$15/mo)** |
| **School Admin (Expired Trial)** | `admin@lumbini.edu.np` | Lumbini Sunrise School (Rupandehi) | **Expired (`402` gating active)** |

## Key Features Implemented

1. **Multi-Tenant Isolation**: Every table and API query is scoped by `schoolId` from the verified HttpOnly session cookie. Schools cannot access each other's data.
2. **Bilingual EN / नेपाली & Bikram Sambat Calendar**:
   - Instant topbar switcher for **English (`EN`) / नेपाली (`NP`)** and **BS (`वि.सं.`) / AD (`ई.सं.`)** persisted per user in PostgreSQL.
   - Accurate BS ↔ AD converter (`src/lib/bs-calendar.ts`) covering BS 2070–2090 with Nepali digits (`०१२३४५६७८९`).
   - Bilingual printable reports: Student ID cards, Fee invoices/receipts, and NEB/SEE GPA Grade Sheets.
3. **SaaS Subscription System**:
   - Self-service school registration (`/register`) grants a **7-day free trial** with no card required and creates a welcome trial-alert notice.
   - Live trial countdown banner & automatic expiry restriction (`HTTP 402` on premium APIs while keeping `/subscription`, `/settings`, and `/notices` accessible).
   - **\$15/month Pro Plan** with **Stripe Checkout + webhook** (`src/app/api/subscription/webhook/route.ts`) and sandbox fallback when `STRIPE_SECRET_KEY` is unset.
   - Clean payment adapter interface (`src/lib/payments.ts`) ready for **eSewa** and **Khalti** NPR wallet integration. Card details are never stored.
4. **All School Management Modules**:
   - **Students** (`/students`): Registration, admission/roll numbers, guardian details, promote, transfer, search/filter, printable ID cards.
   - **Teachers & Staff** (`/staff`): Directory, departments, leave management (apply + approve/reject), salary & payroll ledger.
   - **Academics** (`/academics`): BS academic sessions, classes & sections, subjects & teacher assignments, Sunday–Friday class routines.
   - **Attendance** (`/attendance`): Daily student & teacher attendance (`Present`, `Absent`, `Late`, `Leave`), mark-all-present, automated parent absence notice alerts, printable monthly report.
   - **Fees & Accounting** (`/fees`): Fee structure (`Tuition`, `Admission`, `Exam`, `Transport`), scholarships/discounts, invoice creation, payments (`Cash`, `Bank`, `eSewa`, `Khalti`, `Stripe`), income/expense tracking, outstanding dues report, printable receipts.
   - **Exams & Results** (`/exams`): Exam schedules, publish toggle, marks entry matrix with live **NEB/SEE 4.0 GPA & Letter Grade** calculation, printable bilingual marksheets.
   - **Homework** (`/homework`) & **Notices** (`/notices`): Daily assignments, school circulars, and trial-expiration alerts.
   - **Super Admin Console** (`/super-admin`): All schools, MRR tracking, extend trial (+7d), activate Pro, expire tenants, payment ledger.
