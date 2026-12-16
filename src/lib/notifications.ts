import type { AppNotification } from '@/types'
import { uid } from './utils'

type NotificationTemplate = Omit<AppNotification, 'id' | 'createdAt' | 'updatedAt' | 'read'>

export function createNotification(template: NotificationTemplate): AppNotification {
  return {
    ...template,
    id: uid('not'),
    read: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
}

export const NotificationTemplates = {

  studentAdmitted: (studentName: string, studentId: string, userId: string): NotificationTemplate => ({
    userId,
    title: 'Admission Confirmed',
    message: `Congratulations ${studentName}! Your admission has been confirmed. Student ID: ${studentId}`,
    type: 'success',
    link: '/students',
  }),

  paymentReceived: (amount: number, feeType: string, userId: string): NotificationTemplate => ({
    userId,
    title: 'Payment Received',
    message: `Your payment of ${amount} ETB for ${feeType} has been successfully received.`,
    type: 'success',
    link: '/finance',
  }),

  paymentReminder: (amount: number, dueDate: string, userId: string): NotificationTemplate => ({
    userId,
    title: 'Payment Reminder',
    message: `Payment of ${amount} ETB is due on ${dueDate}. Please make payment to avoid penalties.`,
    type: 'warning',
    link: '/finance',
  }),

  paymentOverdue: (amount: number, penaltyAmount: number, userId: string): NotificationTemplate => ({
    userId,
    title: 'Payment Overdue',
    message: `Your payment of ${amount} ETB is overdue. Penalty: ${penaltyAmount} ETB. Please pay immediately.`,
    type: 'warning',
    link: '/finance',
  }),

  attendanceMarked: (status: string, courseName: string, date: string, userId: string): NotificationTemplate => ({
    userId,
    title: 'Attendance Recorded',
    message: `Your attendance for ${courseName} on ${date} was marked as ${status}.`,
    type: status === 'Present' ? 'success' : 'warning',
    link: '/attendance',
  }),

  lowAttendance: (courseName: string, percentage: number, userId: string): NotificationTemplate => ({
    userId,
    title: 'Low Attendance Warning',
    message: `Your attendance in ${courseName} is ${percentage}%. Minimum required is 75%. Please attend regularly.`,
    type: 'warning',
    link: '/attendance',
  }),

  assignmentDeadline: (assignmentName: string, courseName: string, dueDate: string, userId: string): NotificationTemplate => ({
    userId,
    title: 'Assignment Deadline Approaching',
    message: `Assignment "${assignmentName}" for ${courseName} is due on ${dueDate}.`,
    type: 'info',
    link: '/assignments',
  }),

  assignmentGraded: (assignmentName: string, marks: number, totalMarks: number, userId: string): NotificationTemplate => ({
    userId,
    title: 'Assignment Graded',
    message: `Your assignment "${assignmentName}" has been graded. Score: ${marks}/${totalMarks}`,
    type: 'success',
    link: '/assignments',
  }),

  examScheduled: (examName: string, courseName: string, date: string, userId: string): NotificationTemplate => ({
    userId,
    title: 'Examination Scheduled',
    message: `${examName} for ${courseName} is scheduled on ${date}.`,
    type: 'info',
    link: '/exams',
  }),

  examResultPublished: (examName: string, courseName: string, grade: string, userId: string): NotificationTemplate => ({
    userId,
    title: 'Exam Results Published',
    message: `Your results for ${examName} (${courseName}) are now available. Grade: ${grade}`,
    type: 'success',
    link: '/exams',
  }),

  timetableChanged: (courseName: string, newTime: string, userId: string): NotificationTemplate => ({
    userId,
    title: 'Class Schedule Changed',
    message: `The schedule for ${courseName} has been updated. New time: ${newTime}`,
    type: 'warning',
    link: '/timetable',
  }),

  transportAssigned: (routeName: string, pickupStop: string, monthlyFee: number, userId: string): NotificationTemplate => ({
    userId,
    title: 'Transport Assigned',
    message: `You have been assigned to ${routeName}. Pickup: ${pickupStop}. Monthly fee: ${monthlyFee} ETB`,
    type: 'success',
    link: '/transport',
  }),

  transportUpdated: (routeName: string, change: string, userId: string): NotificationTemplate => ({
    userId,
    title: 'Transport Assignment Updated',
    message: `Your transport assignment (${routeName}) has been updated: ${change}`,
    type: 'warning',
    link: '/transport',
  }),

  transportRemoved: (routeName: string, userId: string): NotificationTemplate => ({
    userId,
    title: 'Transport Assignment Removed',
    message: `Your transport assignment to ${routeName} has been removed.`,
    type: 'warning',
    link: '/transport',
  }),

  transportRouteChanged: (oldRoute: string, newRoute: string, userId: string): NotificationTemplate => ({
    userId,
    title: 'Transport Route Changed',
    message: `Your transport route has been changed from ${oldRoute} to ${newRoute}.`,
    type: 'warning',
    link: '/transport',
  }),

  transportScheduleChanged: (routeName: string, newTime: string, userId: string): NotificationTemplate => ({
    userId,
    title: 'Transport Schedule Updated',
    message: `The pickup time for ${routeName} has changed to ${newTime}.`,
    type: 'warning',
    link: '/transport',
  }),

  classAssigned: (courseName: string, program: string, userId: string): NotificationTemplate => ({
    userId,
    title: 'Class Assigned',
    message: `You have been assigned to teach ${courseName} for ${program}.`,
    type: 'success',
    link: '/courses',
  }),

  studentAbsent: (studentName: string, courseName: string, userId: string): NotificationTemplate => ({
    userId,
    title: 'Student Absent',
    message: `${studentName} was marked absent in ${courseName} today.`,
    type: 'info',
    link: '/attendance',
  }),

  assignmentSubmitted: (studentName: string, assignmentName: string, userId: string): NotificationTemplate => ({
    userId,
    title: 'Assignment Submitted',
    message: `${studentName} submitted "${assignmentName}".`,
    type: 'info',
    link: '/assignments',
  }),

  childAbsent: (childName: string, courseName: string, date: string, userId: string): NotificationTemplate => ({
    userId,
    title: 'Child Absent from Class',
    message: `${childName} was absent from ${courseName} on ${date}.`,
    type: 'warning',
    link: '/parent',
  }),

  childLowGrade: (childName: string, courseName: string, grade: string, userId: string): NotificationTemplate => ({
    userId,
    title: 'Academic Performance Alert',
    message: `${childName} received grade ${grade} in ${courseName}. Please review their performance.`,
    type: 'warning',
    link: '/parent',
  }),

  paymentPending: (studentName: string, amount: number, userId: string): NotificationTemplate => ({
    userId,
    title: 'Payment Pending Verification',
    message: `Payment of ${amount} ETB from ${studentName} is pending verification.`,
    type: 'info',
    link: '/finance',
  }),

  applicationReceived: (applicantName: string, program: string, userId: string): NotificationTemplate => ({
    userId,
    title: 'New Application Received',
    message: `Application from ${applicantName} for ${program} requires review.`,
    type: 'info',
    link: '/registrar',
  }),

  documentSubmitted: (studentName: string, documentType: string, userId: string): NotificationTemplate => ({
    userId,
    title: 'Document Submitted',
    message: `${studentName} submitted ${documentType} for verification.`,
    type: 'info',
    link: '/registrar',
  }),

  generalAnnouncement: (title: string, category: string, userId?: string): NotificationTemplate => ({
    userId,
    title: `New ${category} Announcement`,
    message: title,
    type: 'info',
    link: '/announcements',
  }),

  profileUpdated: (fieldName: string, userId: string): NotificationTemplate => ({
    userId,
    title: 'Profile Updated',
    message: `Your ${fieldName} has been updated by administration. Please review your profile.`,
    type: 'info',
    link: '/finance',
  }),

  enrollmentStatusChanged: (status: string, courseName: string, userId: string): NotificationTemplate => ({
    userId,
    title: 'Enrollment Status Changed',
    message: `Your enrollment in ${courseName} status changed to ${status}.`,
    type: status === 'Active' ? 'success' : 'warning',
    link: '/enrollments',
  }),

  invoiceGenerated: (invoiceId: string, amount: number, dueDate: string, userId: string): NotificationTemplate => ({
    userId,
    title: 'New Invoice Generated',
    message: `Invoice ${invoiceId} for ${amount} ETB has been generated. Due date: ${dueDate}.`,
    type: 'warning',
    link: '/finance',
  }),

  newMessage: (senderName: string, subject: string, userId: string): NotificationTemplate => ({
    userId,
    title: 'New Message',
    message: `${senderName} sent you a message: ${subject || 'No subject'}`,
    type: 'info',
    link: '/messaging',
  }),

  eventCreated: (eventTitle: string, eventType: string, eventDate: string, userId?: string): NotificationTemplate => ({
    userId,
    title: `New ${eventType}: ${eventTitle}`,
    message: `${eventTitle} has been scheduled for ${eventDate}.`,
    type: 'info',
    link: '/announcements',
  }),

  eventReminder: (eventTitle: string, eventDate: string, userId: string): NotificationTemplate => ({
    userId,
    title: 'Event Reminder',
    message: `Reminder: ${eventTitle} is scheduled for ${eventDate}.`,
    type: 'warning',
    link: '/announcements',
  }),

  meetingScheduled: (meetingTitle: string, meetingDate: string, location: string, userId?: string): NotificationTemplate => ({
    userId,
    title: 'Meeting Scheduled',
    message: `${meetingTitle} has been scheduled for ${meetingDate} at ${location}.`,
    type: 'info',
    link: '/announcements',
  }),

  holidayAnnounced: (holidayName: string, holidayDate: string, userId?: string): NotificationTemplate => ({
    userId,
    title: 'Holiday Announcement',
    message: `${holidayName} - Institution closed on ${holidayDate}.`,
    type: 'info',
    link: '/announcements',
  }),

  examinationScheduledEvent: (examTitle: string, examDate: string, userId?: string): NotificationTemplate => ({
    userId,
    title: 'Examination Scheduled',
    message: `${examTitle} has been scheduled for ${examDate}. Please prepare accordingly.`,
    type: 'warning',
    link: '/exams',
  }),
}
