# Zion Technology College Management System

A premium, frontend-only college management system demo for **Zion Technology College**.  
Built with React + TypeScript + Vite, styled with Tailwind CSS, and persisted locally using browser LocalStorage.

## Features

- Executive dashboard with live KPI cards and charts (Recharts)
- Student management (CRUD, profile, filters, CSV export)
- Teacher management (CRUD, profile, assignments)
- Administrator management with demo role-based navigation
- Department, program, and course management
- Enrollment management with duplicate-prevention per course/semester/year
- Attendance recording and reports (daily/course/department views, CSV export)
- Exams and grades (mark entry, automatic percentage/letter grade, GPA estimate)
- Weekly timetable with teacher/classroom conflict prevention
- Classroom management
- Finance & payments (fees tracking, receipts, CSV export)
- Reports center (student/academic/attendance/financial summaries, CSV, print)
- Announcements and local notification center (read/unread)
- Settings: college profile, academic settings, theme/sidebar preferences, JSON backup/import/reset/clear
- Light/dark mode
- Responsive layout (desktop/tablet/mobile)
- Realistic seeded Ethiopian demo data (persisted once in LocalStorage)

## Tech Stack

- React 19 + TypeScript
- Vite
- Tailwind CSS (v4)
- Zustand (state management)
- React Router
- React Hook Form + Zod (available for validation patterns)
- Recharts
- Lucide React
- Sonner (toasts)
- date-fns (installed/available)

## Local Data / Persistence

- All data is stored in browser LocalStorage under a single key: `zion_cms_data_v1`.
- Demo data is seeded only when no existing data is found.
- CRUD operations persist immediately.
- Settings include JSON export/import, reset demo data, and clear-all (with confirmation).

> Note: LocalStorage is for demo purposes only and not suitable for production-scale data.

## Project Structure

```text
src/
  app/            # router
  components/     # layout, common UI, tables, ui primitives
  features/       # module pages (dashboard, students, finance, etc.)
  services/       # storage and seed services
  stores/         # Zustand app store
  types/          # TypeScript models
  lib/            # utilities
```

## Getting Started

### Prerequisites
- Node.js 18+ (Node 20+ recommended)
- npm

### Install
```bash
npm install
```

### Run in development
```bash
npm run dev
```
Then open the local URL shown by Vite (usually `http://localhost:5173`).

### Build for production
```bash
npm run build
```

### Preview production build
```bash
npm run preview
```

## Demo Notes

- Default academic year: **2026/2027**, Semester I.
- Demo includes students, teachers, admins, departments, programs, courses, enrollments, attendance, exams, grades, payments, classrooms, timetable entries, and announcements.
- Role switcher in the top bar demonstrates role-based navigation visibility (local demo only, no backend auth).

## Scripts

- `npm run dev` – start dev server
- `npm run build` – type-check and build
- `npm run preview` – preview production build
- `npm run lint` – run oxlint (if configured in environment)
