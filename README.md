# Zion Technology College Management System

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

## 📊 Role-Based Access

### Super Administrator
- Complete system access
- All modules and features
- User management
- System settings

### Institution Administrator (HR Admin)
- HR and staff management
- Transport management
- Timetable access
- Document generation
- Institution settings

### Academic Administrator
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
