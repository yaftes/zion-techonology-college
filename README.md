# 🎓 Zion Technology College Management System

> **Enterprise-grade, multi-tenant educational institution management platform with 12 user roles, online examinations, payment integration, and granular permission control.**

[![React](https://img.shields.io/badge/React-18-blue)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/License-Proprietary-red)](LICENSE)
[![Status](https://img.shields.io/badge/Status-Demo%20Ready-green)](README.md)

---

## 🌟 What Makes This System Unique?

### **Multi-Tenant Architecture** 🌐
Host multiple institutions (high schools, colleges, universities) on a single platform with isolated data and custom feature configurations.

### **12 Distinct User Roles** 👥
From Platform Admin managing multiple institutions to Parents paying their child's fees - each role has a purpose-built interface.

### **Online Examination System** 📝
Teachers create exams with multiple question types. Students take exams with live countdown timer and auto-grading for instant results.

### **Payment Integration** 💳
Students and parents can pay fees via Chapa payment gateway with invoice management and payment tracking.

### **Granular Permission Control** 🔐
Super Admin can control what EACH individual user can access, overriding default role permissions.

### **Smart Notifications** 🔔
Role-based notification system ensures each user receives only relevant alerts.

---

A comprehensive college management system built with React, TypeScript, and Zustand for state management. This system provides complete solutions for academic administration, student management, finance, HR, library, messaging, and transport management.

## 🚀 Features

### Core Modules
- **Dashboard** - Role-specific dashboards with analytics and insights
- **Student Management** - Comprehensive student profiles, enrollment, and tracking
- **Teacher Management** - Faculty profiles, assignments, and performance
- **Academic Management** - Departments, programs, courses, and enrollments
- **Attendance** - Track student and staff attendance
- **Examinations & Grading** - Exam scheduling, grading, and result management
- **Timetable** - Class scheduling with conflict detection
- **Finance** - Fee management, payments, invoices, installments, discounts
- **Library** - Book management, borrowing, returns, and fines
- **HR & Staff** - Employee management, qualifications, attendance, documents
- **Registrar** - Admissions, student documents, and transfers
- **Transport Management** - Vehicle, driver, route, schedule, and student assignment management
- **Messaging** - Relationship-based communication (teachers ↔ students ↔ parents)
- **Learning Management** - Course materials, assignments, submissions, online classes
- **AI Chatbot** - Natural language assistant for queries
- **Announcements** - Institution-wide notifications and events
- **Reports** - Comprehensive reporting and analytics

### Advanced Features
- 🔐 **Role-Based Access Control** - 10 distinct user roles with granular permissions
- 🔔 **Smart Notifications** - Real-time notifications for all major events
- 📱 **Responsive Design** - Works seamlessly on desktop, tablet, and mobile
- 🌓 **Dark Mode** - Full dark mode support
- 💾 **Data Persistence** - localStorage-based data storage
- 📊 **Analytics & Charts** - Visual representations using Recharts
- 📄 **Document Generation** - Generate transcripts, certificates, ID cards, admission letters
- 🚌 **Transport Management** - Complete transport operations management
- 💬 **Messaging System** - Course enrollment-based messaging with parents
- 📈 **Financial Management** - Invoices, payments, discounts, installments, penalties

## 🛠️ Tech Stack

- **Frontend Framework**: React 18 with TypeScript
- **Build Tool**: Vite
- **State Management**: Zustand
- **Routing**: React Router v6
- **UI Components**: Custom components with Radix UI primitives
- **Styling**: Tailwind CSS
- **Charts**: Recharts
- **Icons**: Lucide React
- **Forms**: React Hook Form
- **Notifications**: Sonner
- **Data Persistence**: localStorage

## 📦 Installation

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/zion-technology-college.git
   cd zion-technology-college
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm run dev
   ```

4. **Open in browser**
   ```
   http://localhost:5173
   ```

---

## 🔐 Administrator Hierarchy Explained

### **Platform Administrator** 🌐 (Multi-Tenant Level)
The **Platform Admin** sits at the highest level and manages the **entire platform** that can host multiple institutions.

**Key Responsibilities:**
- Create and manage multiple institutions (high schools, colleges, universities)
- Configure which features each institution can access
- Enable/disable modules per institution (Parent Portal, Transport, Messaging, Hostel, Research, Library)
- Set institution status (Active/Inactive)
- Manage institution-level settings and branding
- **Does NOT manage individual users or day-to-day operations**

**When to Use:** 
- If you're a SaaS provider hosting multiple schools/colleges
- If you have multiple campuses or branches
- If you want to offer different feature sets to different institutions

**Login Credentials:**
- **Email**: platform@admin.com
- **Password**: platform123
- **Route**: After login, automatically redirects to `/platform`

**Example Use Case:**
You operate an EdTech platform that serves 50+ schools across Ethiopia. Each school gets their own isolated system with custom features:
- High schools enable: Parent Portal, Transport, Messaging
- Colleges enable: Research, Library, Hostel
- Universities enable: All features

---

### **Super Administrator** 🔑 (Institution Level)
The **Super Admin** manages a **single institution** and all its operations.

**Key Responsibilities:**
- Manage individual user permissions (grant/revoke module access per user)
- Access all system modules within the institution
- Configure system settings (academic year, semester, appearance)
- View all reports and analytics
- Manage all users (students, teachers, staff, parents)
- Full control over institution data

**When to Use:** 
- Day-to-day management of a single institution
- Managing users, courses, departments, enrollments
- Controlling what each individual user can see/do

**Login Credentials:**
- **Email**: girma.wolde@ziontech.edu.et
- **Password**: admin123
- **Route**: After login, goes to `/dashboard`

**Example Use Case:**
You're the IT administrator at Zion Technology College. You need to:
- Give the new registrar access to admissions but not finance
- Restrict a department head to only their department's data
- Grant temporary access to HR module for an auditor

---

### **Key Differences: Platform Admin vs Super Admin**

| Aspect | Platform Admin 🌐 | Super Admin 🔑 |
|--------|-------------------|----------------|
| **Scope** | Multiple institutions | Single institution |
| **Manages** | Institutions, features | Users, permissions, data |
| **Creates** | New institutions | Students, teachers, courses |
| **Configures** | Feature toggles | User access, settings |
| **Access Level** | Platform-wide | Institution-wide |
| **Login Route** | `/platform` | `/dashboard` |
| **Typical User** | SaaS provider, Platform owner | College IT admin, Principal |
| **Example Task** | "Create ABC High School with Transport module" | "Give John access to Finance module" |

---

## 🔑 Demo Credentials

After cloning and running the project, the system automatically initializes with demo data. Use these credentials to login:

### Administrator Accounts

| Role | Email | Password |
|------|-------|----------|
| **Super Administrator** | girma.wolde@ziontech.edu.et | admin123 |
| **Institution / HR Admin** | aster.tesfaye@ziontech.edu.et | admin123 |
| **Academic Administrator** | almaz.bekele@ziontech.edu.et | admin123 |
| **Finance Administrator** | tigist.hailu@ziontech.edu.et | admin123 |
| **Registrar** | mulugeta.assefa@ziontech.edu.et | admin123 |
| **Librarian** | yohannes.kebede@ziontech.edu.et | admin123 |

### User Accounts

| Role | Email | Password |
|------|-------|----------|
| **Teacher** | solomon.haile@ziontech.edu.et | teacher123 |
| **Student** | abel.ayalew0@student.ziontech.edu.et | student123 |
| **Parent** | ayalew.bekele@parent.ziontech.edu.et | parent123 |

## 🐛 Troubleshooting

### "Invalid email or password" on fresh clone

If you see this error after cloning, it means the demo data didn't initialize properly.

**Solution 1: Use the Reset Button**
- After a failed login, a **"⚠️ Reset Demo Data"** button appears on the login page
- Click it to reinitialize all demo data

**Solution 2: Clear Browser Storage**
1. Open Browser DevTools (F12)
2. Go to Console tab
3. Run: `localStorage.clear()`
4. Reload the page (Ctrl+R or F5)

**Solution 3: Hard Refresh**
- Windows/Linux: `Ctrl + Shift + R`
- Mac: `Cmd + Shift + R`

### Data not persisting after refresh

Check localStorage:
```javascript
// In browser console
localStorage.getItem('zion_cms_data_v1')
```

If it returns `null`, clear and reload:
```javascript
localStorage.clear()
location.reload()
```

### Build errors after pulling updates

```bash
# Clean install
rm -rf node_modules package-lock.json
npm install
npm run build
```

## 🏗️ Project Structure

```
src/
├── app/
│   └── router.tsx              # Application routing
├── components/
│   ├── common/                 # Reusable components
│   ├── layout/                 # Layout components
│   └── ui/                     # UI primitives
├── features/                   # Feature modules
│   ├── auth/                   # Authentication
│   ├── dashboard/              # Dashboard views
│   ├── students/               # Student management
│   ├── teachers/               # Teacher management
│   ├── finance/                # Finance management
│   ├── transport/              # Transport management
│   ├── messaging/              # Messaging system
│   └── ...                     # Other features
├── lib/
│   ├── utils.ts                # Utility functions
│   ├── permissions.ts          # RBAC configuration
│   └── notifications.ts        # Notification templates
├── services/
│   ├── seed.service.ts         # Demo data generation
│   ├── storage.service.ts      # localStorage wrapper
│   ├── messaging.service.ts    # Messaging logic
│   └── chatbot.service.ts      # AI chatbot logic
├── stores/
│   └── app.store.ts            # Zustand global store
├── types/
│   └── index.ts                # TypeScript type definitions
└── main.tsx                    # Application entry point
```

## 🎯 Key Features Guide

### Transport Management

**HR Admin** can:
- Register and manage vehicles
- Hire and manage drivers
- Create routes with multiple stops
- Schedule vehicles with drivers
- Assign students to transport routes
- Set monthly transportation fees
- Export transport reports

**Students & Parents** can:
- View assigned transport routes
- See pickup and dropoff locations
- Check vehicle and driver details
- View transportation fees
- Receive notifications about transport changes

### Messaging System

**Relationship-Based Permissions:**
- Teachers can only message students in their courses + their parents
- Students can only message teachers they're enrolled with
- Parents can only message their children's teachers
- Admins can message anyone

**Features:**
- Inbox and Sent folders
- Compose messages with recipient filtering
- Reply functionality
- Read/unread status
- Message threads
- Notifications for new messages

### Smart Notifications

The system automatically sends notifications for:
- Student enrollment changes
- Attendance records
- Exam schedules and results
- Assignment deadlines and grading
- Payment reminders and receipts
- Timetable changes
- Transport assignments and updates
- Library activities
- Document submissions

**Smart Targeting:**
- Only affected users receive notifications
- Parents notified about their children
- Teachers notified about their courses
- Students notified about their enrollments

### Document Generation

HR Admin can generate:
- **Student Transcripts** - Complete grade history with GPA
- **Enrollment Certificates** - Official enrollment verification
- **Admission Letters** - Acceptance letters for new students
- **Student ID Cards** - Printable ID cards with photo placeholders

All documents are print-ready and professionally formatted.

## 📊 Complete Role-Based Access Guide

### 🌐 **Platform Administrator** (Multi-Tenant Level)
**Purpose**: Manage multiple institutions on the same platform

**Dashboard Features:**
- Create new institutions (high schools, colleges, universities, training centers)
- Configure institution details (name, type, logo, contact info, website)
- Toggle features per institution:
  - Parent Portal (for K-12 schools)
  - Transport Management (buses, routes, assignments)
  - Messaging System (internal communication)
  - Hostel Management (dormitories, room assignments)
  - Research Module (projects, publications, grants)
  - Library System (book cataloging, borrowing)
- Set institution status (Active/Inactive)
- View platform-wide metrics:
  - Total institutions
  - Active institutions
  - Institutions by type
- Manage multiple tenants from one interface

**Use Case**: You're a SaaS provider hosting 50+ schools. Each school gets isolated data with custom features.

**Login**: platform@admin.com / platform123 → Redirects to `/platform`

---

### 🔑 **Super Administrator** (Institution Level)
**Purpose**: Complete control over a single institution

**Full Access To:**
- All system modules and features
- User permissions management (Settings → User Permissions Management)
  - View all users with their roles
  - Grant/revoke module access per individual user
  - Override default role permissions
  - Search users and manage custom permissions
- System configuration
  - Academic year and semester settings
  - Theme and appearance (dark mode)
  - Institution branding
- All reports and analytics
- Data backup and import/export

**Dashboard Features:**
- Institution-wide statistics (students, teachers, departments, courses)
- Today's attendance rate
- Financial summary (collected vs expected revenue)
- Recent activities across all modules
- Quick access to all features

**Key Power**: Can control what every individual user can access, regardless of their role

**Login**: girma.wolde@ziontech.edu.et / admin123 → Redirects to `/dashboard`

---

### 🎓 **Academic Dean**
**Purpose**: Oversee academic operations and quality

**Can Access:**
- Departments - View and manage all academic departments
- Programs - Degree programs and curricula
- Courses - Course catalog and management
- Enrollments - Student course enrollments
- Attendance - View attendance across all courses
- Examinations & Grading - Monitor exam schedules and results
- LMS - Learning management system oversight
- Assignments - Track assignment submissions
- Reports - Academic performance analytics

**Dashboard Features:**
- Department-wise performance metrics
- Course enrollment statistics
- Overall attendance trends
- Exam completion rates
- Academic calendar overview

**Cannot Access:**
- Finance (payments, invoices)
- HR (staff management)
- Transport (logistics)
- Student admissions

**Login**: almaz.bekele@ziontech.edu.et / admin123

---

### 💰 **Finance Administrator**
**Purpose**: Manage all financial operations

**Can Access:**
- Finance Dashboard - Revenue, expenses, outstanding fees
- Fee Structures - Define tuition and other fees per program
- Payments - Process and record payments
- Invoices - Generate and manage student invoices
- Discounts - Manage percentage and fixed discounts
- Installment Plans - Set up payment schedules
- Financial Reports - Revenue analysis, payment tracking
- Settings (Financial section only)

**Dashboard Features:**
- Total revenue collected
- Outstanding fees by student
- Payment trends and analytics
- Overdue accounts
- Discount utilization

**Key Features:**
- **Chapa Payment Integration** - View payments from Chapa gateway
- **Automatic Invoice Generation** - Based on fee structures
- **Penalty Calculation** - For overdue payments
- **Discount Management** - Apply scholarships and financial aid

**Cannot Access:**
- Academic management (exams, grades, attendance)
- HR operations
- Student admissions
- Transport logistics

**Login**: tigist.hailu@ziontech.edu.et / admin123

---

### 📋 **Registrar**
**Purpose**: Manage student admissions and registration

**Can Access:**
- Registrar Dashboard - Application pipeline overview
- Admissions - Review and process applications
- Student Documents - Verify transcripts, certificates, IDs
- Student Enrollments - Monitor enrollment status
- Student Transfers - Process inter-program transfers
- Student Management - View student profiles
- Document Generation:
  - Admission letters
  - Enrollment certificates
  - Student ID cards
  - Official transcripts

**Dashboard Features:**
- Pending applications count
- Applications by status (Pending, Under Review, Accepted, Rejected)
- Recent admissions
- Document verification queue

**Key Responsibilities:**
- Review admission applications
- Verify submitted documents
- Accept/reject applications
- Generate official documents
- Process enrollment status changes

**Cannot Access:**
- Finance (payments, invoices)
- HR operations
- Exam grading
- Day-to-day attendance

**Login**: mulugeta.assefa@ziontech.edu.et / admin123

---

### 🏢 **Institution / HR Administrator**
**Purpose**: Manage human resources and facilities

**Can Access:**
- HR Dashboard - Staff overview
- Staff Management - Employee profiles, qualifications
- Staff Attendance - Track employee attendance
- Transport Management - **Complete transport operations**:
  - Vehicles - Register buses and vans
  - Drivers - Hire and manage drivers
  - Routes - Create routes with multiple stops
  - Schedules - Assign vehicles and drivers
  - Student Assignments - Assign students to routes
  - Monthly Fees - Set transportation charges
  - Reports - Export transport data
- Timetable - Class scheduling
- Settings (Appearance, Change Password)
- Document Generation - Staff ID cards, certificates

**Dashboard Features:**
- Total staff count
- Active vehicles and routes
- Students using transport
- Staff attendance summary

**Key Feature - Transport Management:**
1. Register vehicle (license plate, model, capacity, status)
2. Add driver (name, license, contact, assignment)
3. Create route (name, stops with times, monthly fee)
4. Schedule vehicle + driver for route
5. Assign students to routes
6. Generate transport reports

**Cannot Access:**
- Student finances
- Exam management
- Academic operations
- Admissions

**Login**: aster.tesfaye@ziontech.edu.et / admin123

---

### 🏛️ **Department Head**
**Purpose**: Manage a specific academic department

**Can Access:**
- Department Dashboard - **Only their department's data**
- Courses - Only courses in their department
- Teachers - Only teachers in their department
- Students - Only students enrolled in department courses
- Attendance - Department course attendance
- Examinations - Department exam schedules
- Reports - Department performance analytics

**Dashboard Features:**
- Department course enrollment
- Department faculty count
- Department attendance rate
- Department exam statistics

**Restricted Access:**
- Can only see data for their assigned department
- Cannot manage other departments
- Cannot access finance or HR
- Cannot manage admissions

**Login**: kirubel.tadesse@ziontech.edu.et / admin123

---

### 🚚 **Logistics Manager**
**Purpose**: Manage physical resources and facilities

**Can Access:**
- Classrooms - Manage rooms, capacity, equipment
- Transport - View transport operations
- Facilities - Building and resource management

**Dashboard Features:**
- Total classrooms and capacity
- Room utilization rates
- Maintenance schedules
- Resource allocation

**Key Responsibilities:**
- Schedule classroom usage
- Coordinate facility maintenance
- Manage resource allocation
- Track equipment inventory

**Login**: dawit.negash@ziontech.edu.et / admin123

---

### 📚 **Librarian**
- HR and staff management
- Transport management
- Timetable access
- Document generation
- Institution settings

### 📚 **Librarian**
**Purpose**: Manage library operations

**Can Access:**
- Library Dashboard - Books, borrowing statistics
- Books - Catalog management (title, author, ISBN, quantity)
- Borrowing Records - Issue and return books
- Fines - Calculate and collect late fees
- Student Borrowing History - Track student activity

**Dashboard Features:**
- Total books in catalog
- Books currently borrowed
- Overdue books count
- Total fines collected

**Key Features:**
- Book cataloging with ISBN support
- Issue books to students
- Process returns
- Automatic fine calculation for overdue books
- Track borrowing history
- Manage book status (Available, Borrowed, Lost, Damaged)

**Login**: yohannes.kebede@ziontech.edu.et / admin123

---

### 👨‍🏫 **Teacher**
**Purpose**: Teach courses and manage classroom activities

**Can Access:**
- Teacher Dashboard - Personal courses and students
- Courses - **Only assigned courses**
- Students - **Only students in their courses**
- Attendance - Mark attendance for their classes
- Examinations - **Create online exams with auto-grading** ⭐
  - Add multiple questions (MCQ, True/False, Short Answer, Essay)
  - Set correct answers for auto-grading
  - Configure exam duration and timer
  - View exam submissions and results
- Grades - Enter and manage grades
- Assignments - Create and grade assignments
- Course Materials - Upload learning resources
- Online Classes - Schedule virtual sessions
- Messaging - **Can only message**:
  - Students enrolled in their courses
  - Parents of those students

**Dashboard Features:**
- My courses (assigned classes)
- My students (from enrolled courses)
- Today's classes with schedule
- Upcoming exams
- Attendance rate for my courses
- Pending grades to submit

**Key Feature - Online Exam Creation** ⭐:
1. Create exam with name, course, date, duration
2. Add questions using question builder:
   - Choose question type (MCQ, True/False, Short Answer, Essay)
   - Enter question text
   - Add options for MCQ
   - Select correct answer (auto-grading)
   - Set points per question
   - Add images (optional)
3. Publish exam
4. Students take exam with countdown timer
5. System auto-grades MCQ and True/False
6. Teacher manually grades Short Answer and Essay

**Cannot Access:**
- Other teachers' courses or students
- Finance operations
- HR management
- Admissions
- Transport

**Login**: solomon.haile@ziontech.edu.et / teacher123

---

### 🎓 **Student**
**Purpose**: Attend classes and manage academic life

**Can Access:**
- Student Dashboard - Personal academic overview
- Courses - **Only enrolled courses**
- Attendance - View personal attendance records
- Examinations - **Take online exams with timer** ⭐
  - View available exams
  - Start exam (triggers countdown timer)
  - Answer questions
  - Auto-submit when time expires
  - View results with auto-graded scores
- Grades - View exam results and GPA
- Assignments - View and submit assignments
- Course Materials - Access learning resources
- Online Classes - Join virtual sessions
- Library - Borrow books, view history, pay fines
- My Payments - **View and pay fees via Chapa** ⭐
  - View outstanding fees
  - See payment history
  - Pay invoices with Chapa gateway
- Timetable - View class schedule
- Messaging - **Can only message enrolled course teachers**

**Dashboard Features:**
- Enrolled courses count
- Attendance rate (with color indicators)
- Outstanding fees
- Unread notifications
- My grades and GPA
- Upcoming exams
- Today's classes
- Recent results

**Key Features**:
- **Online Exam Taking** ⭐:
  - See list of available exams
  - Click "Start Exam" to begin
  - Live countdown timer (blue → orange → red as time runs out)
  - Pulsing warning when < 1 minute left
  - Auto-submits when timer reaches 0
  - Instant results for auto-graded questions
  
- **Payment Portal** ⭐:
  - View all invoices (unpaid, partial, paid, overdue)
  - See invoice details (items, discounts, penalties)
  - Filter by payment type and status
  - Click "Pay with Chapa" button
  - Redirects to Chapa payment gateway
  - View payment history

**Cannot Access:**
- Other students' data
- Teacher course management
- Any administrative functions
- Finance management
- HR operations

**Login**: abel.ayalew0@student.ziontech.edu.et / student123

---

### 👨‍👩‍👧‍👦 **Parent**
**Purpose**: Monitor children's academic progress

**Can Access:**
- Parent Dashboard - Children's overview
- My Children - View child profiles and performance
- My Payments - **Pay children's fees via Chapa** ⭐
  - Select child from dropdown
  - View child's invoices and outstanding fees
  - See payment history per child
  - Pay invoices with Chapa gateway
- Messaging - **Can only message children's teachers**
- Settings (Appearance, Change Password)

**Dashboard Features:**
- Children list with quick stats
- Outstanding fees per child
- Recent notifications about children
- Academic performance summary
- Attendance alerts

**Key Feature - Payment Portal** ⭐:
1. Login as parent
2. Navigate to "My Payments"
3. Select child from dropdown (can view all children or specific child)
4. View child's invoices:
   - Outstanding amount
   - Overdue payments (highlighted in red)
   - Payment history
5. Click "Pay with Chapa" on any unpaid invoice
6. Redirects to Chapa payment gateway
7. Complete payment
8. View receipt and updated balance

**Notifications Received**:
- Child's attendance alerts
- Child's low grades
- Payment reminders for child's fees
- Teacher messages about child

**Cannot Access:**
- Other parents' children
- Other students' data
- Administrative functions
- Academic management
- HR operations

**Login**: ayalew.bekele@parent.ziontech.edu.et / parent123

---
- Academic modules
- Student and teacher management
- Courses, enrollments, attendance
- Exams and grading
- LMS and assignments

### Registrar
- Student admissions
- Document verification
- Student enrollment status
- Transfer management

### Finance Administrator
- Fee management
- Payment processing
- Invoice generation
- Discount management
- Financial reports

### Librarian
- Library management
- Book cataloging
- Borrowing and returns
- Fine management

### Teacher
- Course materials
- Assignment creation and grading
- Attendance marking
- Student messaging
- Exam result entry

### Student
- Course enrollment
- Attendance view
- Exam results
- Assignment submission
- Library access
- Messaging with teachers

### Parent
- Children's performance monitoring
- Attendance tracking
- Financial information
- Messaging with teachers
- Transport information

## 🔧 Development

### Available Scripts

```bash
# Development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Type checking
npm run type-check

# Lint code
npm run lint
```

### Environment Variables

Create a `.env` file for custom configuration:

```env
VITE_APP_NAME=Zion Technology College
VITE_API_URL=http://localhost:3000/api
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'feat: add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Commit Convention

We follow conventional commits:
- `feat:` - New features
- `fix:` - Bug fixes
- `docs:` - Documentation changes
- `style:` - Code style changes (formatting, etc.)
- `refactor:` - Code refactoring
- `test:` - Adding or updating tests
- `chore:` - Maintenance tasks

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- Built with React and TypeScript
- UI components inspired by shadcn/ui
- Icons from Lucide React
- Charts powered by Recharts

## 📧 Support

For issues and questions:
- Open an issue on GitHub
- Email: support@ziontech.edu.et

## 🗺️ Roadmap

- [ ] Backend API integration
- [ ] Real-time updates with WebSockets
- [ ] Email and SMS integration
- [ ] Mobile apps (iOS/Android)
- [ ] Advanced analytics and reporting
- [ ] Integration with payment gateways
- [ ] Video conferencing for online classes
- [ ] Multi-language support

---

**Made with ❤️ by the Zion Technology College Development Team**


---

## 🎬 Demo Script for Presentation

### **Complete Feature Walkthrough (15-20 minutes)**

**1. Platform Administration** (2 mins)
- Login as **Platform Admin**: platform@admin.com / platform123
- Show multi-tenant dashboard with institution count
- Click "Add Institution" to demonstrate
- Show feature toggles (Parent Portal, Transport, Messaging, Hostel, Research, Library)
- Explain: "This level manages multiple schools on one platform"

**2. Super Admin - User Permissions** (3 mins)
- Logout → Login as **Super Admin**: girma.wolde@ziontech.edu.et / admin123
- Navigate to **Settings → User Permissions Management**
- Search for a user (e.g., "solomon")
- Click "Manage Permissions"
- Show: Default permissions pre-loaded from role
- Grant custom access to a module
- Save changes
- Explain: "Super Admin controls EACH individual user's access"

**3. Teacher - Create Online Exam** (3 mins)
- Logout → Login as **Teacher**: solomon.haile@ziontech.edu.et / teacher123
- Navigate to **Examinations**
- Click **"Create Exam"**
- Fill details:
  - Exam name: "Introduction to Programming - Quiz 1"
  - Course: Select from dropdown
  - Date: Choose future date
  - Duration: 30 minutes
  - Type: Online
- Add questions using question builder:
  - **MCQ Question**: "What is a variable?"
    - Add 4 options
    - Click radio button next to correct answer (show green checkmark)
  - **True/False**: "Python is case-sensitive"
    - Select True as correct answer
  - **Short Answer**: "Explain the concept of loops"
- Save exam
- Explain: "Visual feedback shows which answer is marked correct"

**4. Student - Take Online Exam** (3 mins)
- Logout → Login as **Student**: abel.ayalew0@student.ziontech.edu.et / student123
- Navigate to **Examinations → Online Exams tab**
- Find the exam just created
- Click **"Start Exam"**
- **Point out the countdown timer** (shows 30:00)
- Answer first question
- Show timer color: Blue (> 10 min remaining)
- Explain: "Timer turns orange at 5-10 min, red at < 5 min"
- Explain: "Auto-submits when timer hits zero"
- Click **"Submit Exam"**
- View results showing auto-graded score
- Explain: "MCQ and True/False auto-graded instantly"

**5. Student - Payment Portal** (2 mins)
- Stay logged in as Student
- Navigate to **"My Payments"** (in sidebar)
- Show dashboard cards:
  - Outstanding: ETB amount
  - Overdue: ETB amount (red)
  - Total Paid: ETB amount (green)
- Scroll to invoices list
- Show invoice details (items, discounts, penalties, due date)
- Click **"Pay with Chapa"** button on unpaid invoice
- Show redirect to Chapa payment gateway
- Explain: "In production, this processes real payments via Chapa API"

**6. Parent - Child Monitoring & Payments** (2 mins)
- Logout → Login as **Parent**: ayalew.bekele@parent.ziontech.edu.et / parent123
- Show parent dashboard with child info
- Navigate to **"My Payments"**
- **Show child selector dropdown**
- Select child: "Liya Tadesse Wolde"
- View child's invoices and outstanding fees
- Show payment history table
- Click **"Pay with Chapa"** for child's invoice
- Click bell icon in topbar
- Show notifications - only about their child
- Explain: "Parents can monitor and pay for multiple children"

**7. Role-Based Notifications** (2 mins)
Quick role switches to demonstrate:

- **Registrar** (mulugeta.assefa@ziontech.edu.et / admin123)
  - Bell icon → Shows "New student registered"
  
- **Finance Admin** (tigist.hailu@ziontech.edu.et / admin123)
  - Bell icon → Shows "Payment received"
  
- **Teacher** (solomon.haile@ziontech.edu.et / teacher123)
  - Bell icon → Shows "Low attendance alert", "Assignment submitted"
  
- **Student** (abel.ayalew0@student.ziontech.edu.et / student123)
  - Bell icon → Shows "Exam scheduled", "Payment reminder"

- Explain: "Each user sees ONLY notifications relevant to their role"

**8. Responsive Design & Theme** (1 min)
- Press F12 to open DevTools
- Click device toolbar icon (mobile view)
- Resize to mobile dimensions
- Show sidebar collapse, responsive cards
- Close DevTools
- Click **moon/sun icon** in topbar
- Toggle dark mode
- Explain: "Full responsive design + dark mode support"

---

### **Quick 5-Minute Demo** (For Time-Constrained Presentations)

1. **Platform Admin** (1 min)
   - Show multi-tenant dashboard
   - Quick feature toggle demo

2. **Super Admin** (1 min)
   - User permission management
   - Grant custom access to one user

3. **Teacher → Student Exam Flow** (2 mins)
   - Teacher creates exam with 2 questions
   - Student takes exam with timer
   - Show auto-grading result

4. **Payment Portal** (1 min)
   - Student OR Parent pays invoice via Chapa

---

### **Pre-Demo Checklist** ✅

**Before Opening Browser:**
- [ ] Close unnecessary applications
- [ ] Connect to stable internet
- [ ] Have credentials list ready (print or second screen)
- [ ] Test audio/video if presenting remotely
- [ ] Close email, Slack, notifications

**In Browser:**
1. [ ] Open http://localhost:5173 in private/incognito window
2. [ ] Click **"🔄 Reset to Fresh Demo Data"** button on login page
3. [ ] Confirm reset completed successfully
4. [ ] Test one login (Platform Admin) to verify data loaded
5. [ ] Press **F11 for fullscreen** mode (hide address bar)
6. [ ] Close all other browser tabs

**Quick Test Run:**
- [ ] Login as Platform Admin → verify institutions visible
- [ ] Login as Super Admin → verify user permissions page loads
- [ ] Login as Teacher → verify exam creation works
- [ ] Login as Student → verify payment page shows invoices

**Have Ready:**
- [ ] Credentials list (all 12 roles)
- [ ] Hierarchy diagram explanation
- [ ] Answers to common questions (see below)

---

### **Common Demo Questions & Answers**

**Q: "What's the difference between Platform Admin and Super Admin?"**
A: Platform Admin manages multiple institutions on the same platform (SaaS model). Super Admin manages a single institution's day-to-day operations and individual user permissions.

**Q: "Can we customize permissions?"**
A: Yes! Super Admin can grant or revoke access to any module for any individual user, overriding their default role permissions.

**Q: "Is the payment integration real?"**
A: The Chapa integration is currently a placeholder for the demo. Full integration requires backend API to securely call Chapa's servers with transaction verification.

**Q: "How scalable is this system?"**
A: The current version uses localStorage (great for demo, 10-50 users). For production with 1000s of users, we'll migrate to a backend API with PostgreSQL database.

**Q: "Can parents pay for multiple children?"**
A: Yes! Parents see a dropdown to select which child's fees to view/pay. They can manage multiple children from one account.

**Q: "What happens when exam time expires?"**
A: The countdown timer automatically submits the exam when it reaches zero. Students cannot continue answering after auto-submit.

**Q: "How does auto-grading work?"**
A: Multiple Choice and True/False questions are auto-graded by comparing student's answer with teacher's marked correct answer. Short Answer and Essay questions require manual grading by the teacher.

**Q: "What about data security?"**
A: The system has role-based access control. Each user can only access what their role and individual permissions allow. For production, we'll add encryption, audit logs, and comply with data protection regulations.

**Q: "Can this work offline?"**
A: Since it uses localStorage, the app can load offline once cached. But for production with real backend, online connection is required for data sync.

**Q: "What technologies are used?"**
A: React 18 + TypeScript + Vite (frontend), Zustand (state management), Tailwind CSS (styling), Recharts (analytics). For production, we'll add Node.js + Express + PostgreSQL backend.

---

### **Post-Demo Discussion Points**

**What We've Built:**
- ✅ Complete multi-tenant platform (Platform Admin)
- ✅ Granular user permission system (Super Admin)
- ✅ Online examination with auto-grading (Teachers & Students)
- ✅ Payment integration with Chapa (Students & Parents)
- ✅ Role-based notification system (All users)
- ✅ Transport management (HR Admin)
- ✅ Comprehensive academic modules (All roles)
- ✅ Responsive design + dark mode
- ✅ 12 distinct user roles with custom dashboards

**Next Steps for Production:**
1. Backend API Development (Node.js + Express)
2. PostgreSQL Database Migration
3. Full Chapa Payment Integration with Webhooks
4. Email & SMS Notification Services
5. Real-time Updates with WebSockets
6. Mobile Apps (React Native)
7. Advanced Analytics & AI Insights
8. Multi-language Support (Amharic, Oromo)
9. Biometric Attendance Integration
10. Video Conferencing for Online Classes

**Timeline Estimate:**
- Backend + Database: 6-8 weeks
- Payment Integration: 2-3 weeks
- Mobile Apps: 8-10 weeks
- Testing & Deployment: 3-4 weeks
- **Total**: 5-6 months for production-ready system

**Investment Required:**
- Development Team: 3-4 developers
- Infrastructure: Cloud hosting (AWS/Azure)
- Third-party Services: Chapa, SMS gateway, Email service
- Testing: QA team + beta testing with real users

---

**Last Updated**: December 15, 2026  
**Demo Version**: 2.0.0  
**Status**: ✅ Ready for Presentation

