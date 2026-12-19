export type Status = 'Active' | 'Inactive'
export type Gender = 'Male' | 'Female'
export type EnrollmentStatus = 'Active' | 'Pending' | 'Completed' | 'Withdrawn' | 'Suspended' | 'Graduated'
export type EmploymentStatus = 'Active' | 'On Leave' | 'Inactive'
export type PaymentStatus = 'Paid' | 'Partial' | 'Pending'
export type PaymentMethod = 'Cash' | 'Bank Transfer' | 'Mobile Money'
export type AttendanceStatus = 'Present' | 'Absent' | 'Late' | 'Excused'
export type ExamType = 'Quiz' | 'Assignment' | 'Midterm' | 'Final' | 'Practical'
export type AnnouncementCategory = 'General' | 'Academic' | 'Examination' | 'Financial' | 'Events'
export type Audience = 'Everyone' | 'Students' | 'Teachers' | 'Administrators' | 'Specific Department'
export type StaffRole = 'Driver' | 'Librarian' | 'Lab Assistant' | 'Security Guard' | 'Cleaner' | 'Support Staff' | 'IT Support' | 'Nurse' | 'Accountant' | 'Other'

export type InstitutionType = 'high_school' | 'college' | 'university' | 'training_center'

export interface InstitutionFeatures {
  parentPortal: boolean
  messaging: boolean
  transport: boolean
  hostel: boolean
  research: boolean
  library: boolean
}

export interface Tenant {
  id: string
  name: string
  type: InstitutionType
  features: InstitutionFeatures
  logoText: string
  address: string
  email: string
  phone: string
  website: string
  status: Status
  createdAt: string
  updatedAt: string
}

export type UserRole =
  | 'Platform Admin'
  | 'Super Administrator'
  | 'Institution Administrator'
  | 'Academic Dean'
  | 'Registrar'
  | 'Finance Administrator'
  | 'Department Head'
  | 'Logistics Manager'
  | 'Librarian'
  | 'Teacher'
  | 'Student'
  | 'Parent'

export interface CurrentSession {
  userId: string
  tenantId?: string
  role: UserRole
  name: string
  email: string
}

export interface BaseEntity { id: string; createdAt: string; updatedAt: string }

export interface Student extends BaseEntity {
  tenantId?: string;
  studentId: string; firstName: string; middleName: string; lastName: string; gender: Gender; password: string;
  dateOfBirth: string; nationality: string; photo?: string; email: string; phone: string; address: string;
  departmentId: string; programId: string; academicYear: string; semester: string; enrollmentDate: string; status: EnrollmentStatus;
  emergencyName: string; emergencyRelation: string; emergencyPhone: string;
  guardianName?: string; guardianRelation?: string; guardianPhone?: string; guardianEmail?: string;
  previousSchool?: string; previousQualification?: string; previousCompletionYear?: string;
}
export interface Teacher extends BaseEntity {
  tenantId?: string;
  teacherId: string; firstName: string; middleName: string; lastName: string; gender: Gender; password: string;
  dateOfBirth: string; email: string; phone: string; address: string;
  departmentId: string; specialization: string; qualification: string; employmentDate: string; status: EmploymentStatus; photo?: string;
}
export interface Administrator extends BaseEntity {
  tenantId?: string;
  adminId: string; fullName: string; photo?: string; email: string; phone: string; position: string; password: string;
  role: 'Platform Admin' | 'Super Administrator' | 'Institution Administrator' | 'Academic Dean' | 'Registrar' | 'Finance Administrator' | 'Department Head' | 'Logistics Manager' | 'Librarian';
  departmentId?: string; employmentDate: string; status: EmploymentStatus;
}
export interface Staff extends BaseEntity {
  tenantId?: string;
  staffId: string; fullName: string; photo?: string; email: string; phone: string; password: string;
  gender: Gender; dateOfBirth: string; address: string;
  role: StaffRole; department?: string; employmentDate: string; status: EmploymentStatus;
  licenseNumber?: string; 
  specialNotes?: string;
}
export interface Department extends BaseEntity {
  code: string; name: string; headTeacherId?: string; description: string; status: Status;
}
export interface Program extends BaseEntity {
  code: string; name: string; departmentId: string; description: string; duration: string; level: string; status: Status;
}
export interface Course extends BaseEntity {
  code: string; name: string; description: string; departmentId: string; programId: string;
  creditHours: number; semester: string; academicYear: string; teacherId?: string; status: Status;
}
export interface Enrollment extends BaseEntity {
  studentId: string; courseId: string; programId: string; academicYear: string; semester: string; enrollmentDate: string; status: EnrollmentStatus; section?: string;
}
export interface AttendanceRecord extends BaseEntity {
  date: string; courseId: string; departmentId: string; studentId: string; status: AttendanceStatus; note?: string;
}
export interface Examination extends BaseEntity {
  name: string; courseId: string; type: ExamType; date: string; maxMarks: number; academicYear: string; semester: string; status: 'Scheduled' | 'Completed' | 'Cancelled';
  duration?: number; 
  isOnline?: boolean;
  instructions?: string;
  questions?: ExamQuestion[]; 
}

export type QuestionType = 'Multiple Choice' | 'True/False' | 'Short Answer' | 'Essay'

export interface Question extends BaseEntity {
  courseId: string
  type: QuestionType
  question: string
  points: number
  options?: string[] 
  correctAnswer?: string | number 
  explanation?: string
  createdBy: string 
}

export interface ExamQuestion {
  id: string
  type: QuestionType
  question: string
  points: number
  options?: string[]
  correctAnswer?: string | number
  imageUrl?: string
}

export interface ExamSubmission extends BaseEntity {
  examId: string
  studentId: string
  answers: { questionId: string; answer: string | number }[]
  submittedAt: string
  score?: number
  gradedBy?: string
  gradedAt?: string
  feedback?: string
}

export interface Grade extends BaseEntity {
  examId: string; studentId: string; courseId: string; marks: number; remarks?: string;
  submissionId?: string; // Link to exam submission if online
}
export interface TimetableEntry extends BaseEntity {
  courseId: string; teacherId: string; classroomId: string; departmentId: string; programId: string;
  day: 'Monday'|'Tuesday'|'Wednesday'|'Thursday'|'Friday'|'Saturday';
  startTime: string; endTime: string; academicYear: string; semester: string;
}
export interface Classroom extends BaseEntity {
  roomId: string; name: string; building: string; floor: string; capacity: number; type: string; status: 'Available' | 'Maintenance' | 'Occupied';
}
export interface FeeStructure extends BaseEntity {
  name: string; programId?: string; amount: number; academicYear: string; semester: string; type: string;
}

export interface Discount extends BaseEntity {
  studentId: string
  type: 'Scholarship' | 'Discount' | 'Waiver'
  name: string
  amount: number
  isPercentage: boolean
  academicYear: string
  semester: string
  reason: string
  approvedBy: string
  status: 'Active' | 'Inactive'
}

export interface Invoice extends BaseEntity {
  invoiceId: string
  studentId: string
  items: { description: string; amount: number }[]
  totalAmount: number
  discountAmount: number
  netAmount: number
  academicYear: string
  semester: string
  dueDate: string
  status: 'Unpaid' | 'Partial' | 'Paid'
  paidAmount: number
  penaltyAmount: number
}

export interface InstallmentPlan extends BaseEntity {
  planId: string
  studentId: string
  invoiceId: string
  totalAmount: number
  installments: { dueDate: string; amount: number; status: 'Pending' | 'Paid' }[]
  academicYear: string
  semester: string
  status: 'Active' | 'Completed' | 'Cancelled'
}
export interface Payment extends BaseEntity {
  paymentId: string; studentId: string; feeType: string; amount: number; date: string; method: PaymentMethod; reference: string; status: PaymentStatus; semester: string; academicYear: string;
}
export interface Announcement extends BaseEntity {
  title: string; description: string; category: AnnouncementCategory; publishDate: string; audience: Audience; departmentId?: string; author: string;
}
export interface AppNotification extends BaseEntity {
  title: string; message: string; type: 'info' | 'success' | 'warning'; read: boolean; link?: string; userId?: string;
}
export interface Settings {
  tenantId?: string;
  collegeName: string; logoText: string; address: string; email: string; phone: string; website: string;
  academicYear: string; semester: string;
  gradingScale: { grade: string; min: number; max: number; points: number }[];
  attendanceRules: { lateThresholdMinutes: number; minimumAttendancePercent: number };
  finance?: { penaltyPerDay: number; currency: string };
  permissions?: Record<string, string[]>;
  appearance: { theme: 'light' | 'dark'; sidebarCollapsed: boolean };
  currentRole: 'Super Administrator' | 'Academic Dean' | 'Registrar' | 'Finance Administrator' | 'Department Head';
  libraryIncidentsSeen: number;
  currentSession: CurrentSession | null;
}
export interface Book extends BaseEntity {
  bookId: string; title: string; author: string; publisher: string; isbn: string; category: string; totalCopies: number; availableCopies: number; status: 'Available' | 'Out of Stock'
}

export interface BorrowRecord extends BaseEntity {
  borrowId: string; bookId: string; studentId: string; borrowDate: string; dueDate: string; returnDate?: string; status: 'Borrowed' | 'Returned' | 'Overdue' | 'Lost' | 'Damaged'; fine: number
}

export type MaterialType = 'PDF' | 'Video' | 'Audio' | 'Presentation' | 'Document' | 'Link' | 'Other'

export interface CourseMaterial extends BaseEntity {
  courseId: string
  title: string
  description: string
  type: MaterialType
  url: string
  topic: string
  uploadedBy: string
  academicYear: string
  semester: string
}

export type AssignmentStatus = 'Draft' | 'Published' | 'Closed'
export type SubmissionStatus = 'Submitted' | 'Late' | 'Graded' | 'Missing'

export interface Assignment extends BaseEntity {
  courseId: string
  title: string
  instructions: string
  dueDate: string
  maxMarks: number
  status: AssignmentStatus
  academicYear: string
  semester: string
  createdBy: string
}

export interface AssignmentSubmission extends BaseEntity {
  assignmentId: string
  studentId: string
  submittedAt: string
  content: string
  status: SubmissionStatus
  marks?: number
  feedback?: string
}

export interface OnlineClass extends BaseEntity {
  sessionId: string
  courseId: string
  teacherId: string
  title: string
  description: string
  scheduledDate: string
  startTime: string
  endTime: string
  meetingLink: string
  platform: 'Jitsi' | 'Zoom' | 'Google Meet' | 'Microsoft Teams' | 'Other'
  status: 'Scheduled' | 'Live' | 'Completed' | 'Cancelled'
  academicYear: string
  semester: string
}

export interface Parent extends BaseEntity {
  parentId: string
  fullName: string
  email: string
  phone: string
  password: string
  studentIds: string[]
  relationship: string
  address?: string
}

export type MessageType = 'Direct' | 'Group' | 'Announcement'
export type MessageStatus = 'Sent' | 'Delivered' | 'Read'
export type CommunicationChannel = 'in-app' | 'email' | 'sms' | 'push'

export interface Message extends BaseEntity {
  messageId: string
  type: MessageType
  senderId: string
  senderRole: UserRole
  recipientId?: string
  recipientIds?: string[]
  recipientRole?: UserRole
  subject?: string
  body: string
  status: MessageStatus
  readBy: string[]
  channels: CommunicationChannel[]
  sentAt: string
  parentMessageId?: string
}

export interface MessageThread extends BaseEntity {
  threadId: string
  subject: string
  participantIds: string[]
  lastMessageAt: string
  unreadCount: Record<string, number>
}

export type VehicleStatus = 'Active' | 'Maintenance' | 'Inactive'
export type DriverStatus = 'Active' | 'On Leave' | 'Inactive'
export type TransportStatus = 'Active' | 'Inactive'

export interface Vehicle extends BaseEntity {
  vehicleId: string
  vehicleNumber: string
  type: string
  model: string
  year: number
  capacity: number
  registrationNumber: string
  driverId?: string
  status: VehicleStatus
}

export interface Driver extends BaseEntity {
  driverId: string
  fullName: string
  licenseNumber: string
  licenseExpiry: string
  phone: string
  email: string
  employmentDate: string
  status: DriverStatus
}

export interface TransportRoute extends BaseEntity {
  routeCode: string
  name: string
  startLocation: string
  endLocation: string
  stops: string[]
  distance: number
  estimatedDuration: number
  status: TransportStatus
}

export interface TransportSchedule extends BaseEntity {
  routeId: string
  vehicleId: string
  driverId: string
  departureTime: string
  arrivalTime?: string
  days: string[]
  status: TransportStatus
}

export interface TransportAssignment extends BaseEntity {
  studentId: string
  routeId: string
  pickupStop: string
  dropoffStop: string
  startDate: string
  endDate?: string
  monthlyFee: number
  academicYear: string
  semester: string
  status: TransportStatus
}

export interface ChapaTransaction extends BaseEntity {
  transactionId: string
  amount: number
  currency: string
  email: string
  firstName: string
  lastName: string
  status: string
}

export interface ChapaConfig {
  publicKey: string
  secretKey: string
  callbackUrl: string
  returnUrl?: string
  enabled: boolean
}

export interface EmailConfig {
  host: string
  port: number
  secure: boolean
  auth: { user: string; pass: string }
  enabled: boolean
  provider?: string
  fromEmail?: string
}

export interface SMSConfig {
  apiKey: string
  senderId: string
  apiUrl: string
  enabled: boolean
  provider?: string
}

export interface CommunicationLog extends BaseEntity {
  type?: CommunicationChannel
  channel?: CommunicationChannel
  recipientId: string
  recipientEmail?: string
  recipientPhone?: string
  subject: string
  message: string
  status: 'Sent' | 'Failed' | 'Pending'
  sentAt?: string
  errorMessage?: string
}

export type AdmissionStatus = 'Pending' | 'Under Review' | 'Accepted' | 'Rejected'

export interface AdmissionApplication extends BaseEntity {
  applicationId: string
  firstName: string; middleName: string; lastName: string; gender: Gender; dateOfBirth: string; nationality: string
  email: string; phone: string; address: string
  departmentId: string; programId: string; academicYear: string
  appliedDate: string
  status: AdmissionStatus
  note?: string
}

export interface StudentDocument extends BaseEntity {
  studentId: string
  type: string
  name: string
  submittedDate: string
  status: 'Verified' | 'Pending' | 'Missing' | 'Rejected'
  remarks?: string
  fileName?: string
  fileData?: string
}

export interface StudentTransfer extends BaseEntity {
  studentId: string
  fromProgramId: string
  toProgramId: string
  reason: string
  date: string
  status: 'Completed'
}

export type StaffAttendanceStatus = 'Present' | 'Absent' | 'Late' | 'Leave'

export interface StaffQualification extends BaseEntity {
  staffId: string
  staffType: 'Teacher' | 'Administrator' | 'Staff'
  degree: string
  field: string
  institution: string
  completionYear: string
}

export interface StaffAttendanceRecord extends BaseEntity {
  date: string
  staffId: string
  staffType: 'Teacher' | 'Administrator' | 'Staff'
  status: StaffAttendanceStatus
  note?: string
}

export interface AppData {
  tenants: Tenant[];
  admissions: AdmissionApplication[]; studentDocuments: StudentDocument[]; transfers: StudentTransfer[];
  staffQualifications: StaffQualification[]; staffAttendance: StaffAttendanceRecord[];
  parents: Parent[];
  messages: Message[]; messageThreads: MessageThread[];
  vehicles: Vehicle[]; drivers: Driver[]; transportRoutes: TransportRoute[]; transportSchedules: TransportSchedule[]; transportAssignments: TransportAssignment[];
  books: Book[]; borrowRecords: BorrowRecord[];
  materials: CourseMaterial[]; assignments: Assignment[]; submissions: AssignmentSubmission[];
  onlineClasses: OnlineClass[];
  discounts: Discount[]; invoices: Invoice[]; installmentPlans: InstallmentPlan[];
  students: Student[]; teachers: Teacher[]; admins: Administrator[]; staff: Staff[]; departments: Department[];
  programs: Program[]; courses: Course[]; enrollments: Enrollment[]; attendance: AttendanceRecord[];
  examinations: Examination[]; grades: Grade[]; timetables: TimetableEntry[]; classrooms: Classroom[];
  fees: FeeStructure[]; payments: Payment[]; announcements: Announcement[]; notifications: AppNotification[];
  questions: Question[]; examSubmissions: ExamSubmission[];
  settings: Settings;
}
