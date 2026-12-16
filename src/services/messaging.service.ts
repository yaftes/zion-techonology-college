import type { Message, MessageThread, CommunicationChannel, UserRole } from '@/types'
import { uid } from '@/lib/utils'

export class MessagingService {
  
  static createMessage(params: {
    senderId: string
    senderRole: UserRole
    recipientId?: string
    recipientIds?: string[]
    recipientRole?: UserRole
    subject?: string
    body: string
    channels?: CommunicationChannel[]
    parentMessageId?: string
  }): Message {
    const now = new Date().toISOString()
    
    return {
      id: uid('msg'),
      messageId: `MSG-${Date.now()}`,
      type: params.recipientIds && params.recipientIds.length > 1 ? 'Group' : 
            params.recipientRole ? 'Announcement' : 'Direct',
      senderId: params.senderId,
      senderRole: params.senderRole,
      recipientId: params.recipientId,
      recipientIds: params.recipientIds,
      recipientRole: params.recipientRole,
      subject: params.subject,
      body: params.body,
      status: 'Sent',
      readBy: [],
      channels: params.channels || ['in-app'],
      sentAt: now,
      parentMessageId: params.parentMessageId,
      createdAt: now,
      updatedAt: now,
    }
  }

  static createThread(params: {
    subject: string
    participantIds: string[]
  }): MessageThread {
    const now = new Date().toISOString()
    
    return {
      id: uid('thread'),
      threadId: `THR-${Date.now()}`,
      subject: params.subject,
      participantIds: params.participantIds,
      lastMessageAt: now,
      unreadCount: params.participantIds.reduce((acc, id) => ({...acc, [id]: 0}), {}),
      createdAt: now,
      updatedAt: now,
    }
  }

  static getTeacherStudents(
    teacherId: string,
    courses: Array<{ id: string; teacherId?: string }>,
    enrollments: Array<{ studentId: string; courseId: string; status: string }>
  ): string[] {

    const teacherCourseIds = courses
      .filter(c => c.teacherId === teacherId)
      .map(c => c.id)

    const studentIds = new Set<string>()
    enrollments.forEach(e => {
      if (teacherCourseIds.includes(e.courseId) && e.status === 'Active') {
        studentIds.add(e.studentId)
      }
    })
    
    return Array.from(studentIds)
  }

  static getStudentTeachers(
    studentId: string,
    courses: Array<{ id: string; teacherId?: string }>,
    enrollments: Array<{ studentId: string; courseId: string; status: string }>
  ): string[] {

    const studentCourseIds = enrollments
      .filter(e => e.studentId === studentId && e.status === 'Active')
      .map(e => e.courseId)

    const teacherIds = new Set<string>()
    courses.forEach(c => {
      if (studentCourseIds.includes(c.id) && c.teacherId) {
        teacherIds.add(c.teacherId)
      }
    })
    
    return Array.from(teacherIds)
  }

  static getTeacherStudentParents(
    teacherId: string,
    courses: Array<{ id: string; teacherId?: string }>,
    enrollments: Array<{ studentId: string; courseId: string; status: string }>,
    parents: Array<{ id: string; studentIds: string[] }>
  ): string[] {
    const studentIds = this.getTeacherStudents(teacherId, courses, enrollments)
    const parentIds = new Set<string>()
    
    parents.forEach(p => {
      if (p.studentIds.some(sid => studentIds.includes(sid))) {
        parentIds.add(p.id)
      }
    })
    
    return Array.from(parentIds)
  }

  static getParentChildTeachers(
    parentId: string,
    parent: { studentIds: string[] },
    courses: Array<{ id: string; teacherId?: string }>,
    enrollments: Array<{ studentId: string; courseId: string; status: string }>
  ): string[] {
    const teacherIds = new Set<string>()
    
    parent.studentIds.forEach(studentId => {
      const teachers = this.getStudentTeachers(studentId, courses, enrollments)
      teachers.forEach(tid => teacherIds.add(tid))
    })
    
    return Array.from(teacherIds)
  }

  static canSendMessage(senderRole: UserRole, recipientRole: UserRole): boolean {

    if (senderRole === 'Super Administrator' || senderRole === 'Institution Administrator') {
      return true
    }

    if (senderRole === 'Teacher') {
      return ['Student', 'Parent'].includes(recipientRole)
    }

    if (senderRole === 'Student') {
      return recipientRole === 'Teacher'
    }

    if (senderRole === 'Parent') {
      return recipientRole === 'Teacher'
    }

    return false
  }

  static findThreadBetween(
    threads: MessageThread[],
    userId1: string,
    userId2: string
  ): MessageThread | undefined {
    return threads.find(thread => 
      thread.participantIds.length === 2 &&
      thread.participantIds.includes(userId1) &&
      thread.participantIds.includes(userId2)
    )
  }

  static getUserThreads(threads: MessageThread[], userId: string): MessageThread[] {
    return threads.filter(thread => thread.participantIds.includes(userId))
  }

  static getThreadMessages(messages: Message[], threadId: string): Message[] {

    return messages
      .filter(msg => msg.parentMessageId === threadId || msg.id === threadId)
      .sort((a, b) => new Date(a.sentAt).getTime() - new Date(b.sentAt).getTime())
  }

  static markAsRead(message: Message, userId: string): Message {
    if (!message.readBy.includes(userId)) {
      return {
        ...message,
        readBy: [...message.readBy, userId],
        status: 'Read',
        updatedAt: new Date().toISOString(),
      }
    }
    return message
  }

  static getUnreadCount(messages: Message[], userId: string): number {
    return messages.filter(msg =>
      (msg.recipientId === userId || msg.recipientIds?.includes(userId)) &&
      !msg.readBy.includes(userId)
    ).length
  }

  static getInbox(messages: Message[], userId: string): Message[] {
    return messages
      .filter(msg => 
        msg.recipientId === userId || 
        msg.recipientIds?.includes(userId) ||
        (msg.type === 'Announcement' && msg.recipientRole)
      )
      .sort((a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime())
  }

  static getSent(messages: Message[], userId: string): Message[] {
    return messages
      .filter(msg => msg.senderId === userId)
      .sort((a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime())
  }
}
