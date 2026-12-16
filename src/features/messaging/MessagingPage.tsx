import { useState, useMemo } from 'react'
import { useAppStore } from '@/stores/app.store'
import { MessagingService } from '@/services/messaging.service'
import { createNotification, NotificationTemplates } from '@/lib/notifications'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Card } from '@/components/ui/card'
import { Send, Inbox, SendHorizontal, Users, Search, Mail, MessageSquare, User, Reply } from 'lucide-react'
import { toast } from 'sonner'
import type { Message, UserRole } from '@/types'

export function MessagingPage() {
  const { messages, students, teachers, admins, parents, courses, enrollments, settings, add, update } = useAppStore()
  const session = settings.currentSession
  const [view, setView] = useState<'inbox' | 'sent' | 'compose'>('inbox')
  const [searchQuery, setSearchQuery] = useState('')
  const [composeOpen, setComposeOpen] = useState(false)
  const [replyTo, setReplyTo] = useState<Message | null>(null)
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null)
  
  const [composeForm, setComposeForm] = useState({
    recipientType: 'individual' as 'individual' | 'role' | 'multiple',
    recipientId: '',
    recipientRole: '' as UserRole | '',
    recipientIds: [] as string[],
    subject: '',
    body: '',
    channels: ['in-app'] as Array<'in-app' | 'email' | 'sms' | 'push'>,
  })

  if (!session) {
    return <div className="p-4">Please login to access messaging</div>
  }

  const allUsers = useMemo(() => {
    const userList: Array<{ id: string; name: string; email: string; role: UserRole; type: string }> = []
    
    if (!session) return userList

    if (session.role === 'Super Administrator' || session.role === 'Institution Administrator') {
      students.forEach(s => userList.push({
        id: s.id,
        name: `${s.firstName} ${s.lastName}`,
        email: s.email,
        role: 'Student',
        type: 'student'
      }))
      
      teachers.forEach(t => userList.push({
        id: t.id,
        name: `${t.firstName} ${t.lastName}`,
        email: t.email,
        role: 'Teacher',
        type: 'teacher'
      }))
      
      admins.forEach(a => userList.push({
        id: a.id,
        name: a.fullName,
        email: a.email,
        role: a.role,
        type: 'admin'
      }))
      
      parents.forEach(p => userList.push({
        id: p.id,
        name: p.fullName,
        email: p.email,
        role: 'Parent',
        type: 'parent'
      }))
      
      return userList
    }

    if (session.role === 'Teacher') {
      const myStudentIds = MessagingService.getTeacherStudents(session.userId, courses, enrollments)
      const myParentIds = MessagingService.getTeacherStudentParents(session.userId, courses, enrollments, parents)
      
      students.forEach(s => {
        if (myStudentIds.includes(s.id)) {
          userList.push({
            id: s.id,
            name: `${s.firstName} ${s.lastName}`,
            email: s.email,
            role: 'Student',
            type: 'student'
          })
        }
      })
      
      parents.forEach(p => {
        if (myParentIds.includes(p.id)) {
          userList.push({
            id: p.id,
            name: p.fullName,
            email: p.email,
            role: 'Parent',
            type: 'parent'
          })
        }
      })

    }

    if (session.role === 'Student') {
      const myTeacherIds = MessagingService.getStudentTeachers(session.userId, courses, enrollments)
      
      teachers.forEach(t => {
        if (myTeacherIds.includes(t.id)) {
          userList.push({
            id: t.id,
            name: `${t.firstName} ${t.lastName}`,
            email: t.email,
            role: 'Teacher',
            type: 'teacher'
          })
        }
      })

    }

    if (session.role === 'Parent') {
      const parent = parents.find(p => p.id === session.userId)
      if (parent) {
        const myTeacherIds = MessagingService.getParentChildTeachers(session.userId, parent, courses, enrollments)
        
        teachers.forEach(t => {
          if (myTeacherIds.includes(t.id)) {
            userList.push({
              id: t.id,
              name: `${t.firstName} ${t.lastName}`,
              email: t.email,
              role: 'Teacher',
              type: 'teacher'
            })
          }
        })
      }

    }
    
    return userList
  }, [students, teachers, admins, parents, courses, enrollments, session])

  const inbox = MessagingService.getInbox(messages, session.userId)
  const sent = MessagingService.getSent(messages, session.userId)
  const unreadCount = MessagingService.getUnreadCount(messages, session.userId)

  const filteredMessages = useMemo(() => {
    const list = view === 'inbox' ? inbox : sent
    if (!searchQuery) return list
    
    return list.filter(msg => 
      msg.subject?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      msg.body.toLowerCase().includes(searchQuery.toLowerCase()) ||
      getSenderName(msg.senderId).toLowerCase().includes(searchQuery.toLowerCase())
    )
  }, [view, inbox, sent, searchQuery])

  const getSenderName = (userId: string) => {
    const user = allUsers.find(u => u.id === userId)
    return user?.name || 'Unknown User'
  }

  const getRecipientName = (msg: Message) => {
    if (msg.recipientId) {
      return getSenderName(msg.recipientId)
    }
    if (msg.recipientRole) {
      return `All ${msg.recipientRole}s`
    }
    if (msg.recipientIds && msg.recipientIds.length > 0) {
      return `${msg.recipientIds.length} recipients`
    }
    return 'Unknown'
  }

  const handleSendMessage = () => {
    if (!composeForm.body.trim()) {
      toast.error('Message body cannot be empty')
      return
    }

    if (composeForm.recipientType === 'individual' && !composeForm.recipientId) {
      toast.error('Please select a recipient')
      return
    }

    if (composeForm.recipientType === 'role' && !composeForm.recipientRole) {
      toast.error('Please select a role')
      return
    }

    if (composeForm.recipientType === 'multiple' && composeForm.recipientIds.length === 0) {
      toast.error('Please select at least one recipient')
      return
    }

    const message = MessagingService.createMessage({
      senderId: session.userId,
      senderRole: session.role,
      recipientId: composeForm.recipientType === 'individual' ? composeForm.recipientId : undefined,
      recipientRole: composeForm.recipientType === 'role' ? (composeForm.recipientRole as UserRole) : undefined,
      recipientIds: composeForm.recipientType === 'multiple' ? composeForm.recipientIds : undefined,
      subject: composeForm.subject,
      body: composeForm.body,
      channels: composeForm.channels,
      parentMessageId: replyTo?.id,
    })

    add('messages', message)

    const recipients = composeForm.recipientType === 'individual' 
      ? [composeForm.recipientId]
      : composeForm.recipientType === 'multiple'
      ? composeForm.recipientIds
      : allUsers.filter(u => u.role === composeForm.recipientRole).map(u => u.id)

    recipients.forEach(recipientId => {
      const notification = createNotification(NotificationTemplates.newMessage(
        session.name,
        composeForm.subject || 'No subject',
        recipientId
      ))
      add('notifications', notification)
    })

    toast.success('Message sent successfully')
    setComposeOpen(false)
    setReplyTo(null)
    setComposeForm({
      recipientType: 'individual',
      recipientId: '',
      recipientRole: '',
      recipientIds: [],
      subject: '',
      body: '',
      channels: ['in-app'],
    })
  }

  const handleMarkAsRead = (msg: Message) => {
    if (!msg.readBy.includes(session.userId)) {
      const updated = MessagingService.markAsRead(msg, session.userId)
      update('messages', msg.id, updated)
    }
  }

  const handleReply = (msg: Message) => {
    setReplyTo(msg)
    setComposeForm({
      recipientType: 'individual',
      recipientId: msg.senderId,
      recipientRole: '',
      recipientIds: [],
      subject: `Re: ${msg.subject || 'No subject'}`,
      body: '',
      channels: ['in-app'],
    })
    setComposeOpen(true)
  }

  const handleViewMessage = (msg: Message) => {
    setSelectedMessage(msg)
    handleMarkAsRead(msg)
  }

  return (
    <div className="p-6 space-y-6">
      {}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Messaging</h1>
          <p className="text-gray-600 dark:text-gray-400">
            {session.role === 'Super Administrator' || session.role === 'Institution Administrator' 
              ? 'Send and receive messages from anyone'
              : session.role === 'Teacher'
              ? 'Communicate with your students and their parents'
              : session.role === 'Student'
              ? 'Communicate with your teachers only'
              : session.role === 'Parent'
              ? 'Communicate with your children\'s teachers only'
              : 'Messaging not available for your role'
            }
          </p>
        </div>
        {allUsers.length > 0 && (
          <Button onClick={() => { setReplyTo(null); setComposeOpen(true) }}>
            <Send size={16} />
            Compose Message
          </Button>
        )}
      </div>

      {}
      {allUsers.length === 0 && (
        <Card className="p-6 bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800">
          <div className="flex items-start space-x-3">
            <MessageSquare className="text-yellow-600 dark:text-yellow-400 mt-1" size={24} />
            <div>
              <h3 className="font-semibold text-yellow-800 dark:text-yellow-200">
                Messaging Not Available
              </h3>
              <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
                Your role does not have permission to send messages. Contact the administrator if you need messaging access.
              </p>
              <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-2">
                <strong>Messaging is available to:</strong> Teachers, Students, Parents, and Administrators
              </p>
            </div>
          </div>
        </Card>
      )}

      {allUsers.length > 0 && (
        <>

      {}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4 hover:shadow-lg transition-shadow cursor-pointer" onClick={() => setView('inbox')}>
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-lg">
              <Inbox className="text-blue-600 dark:text-blue-300" size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Inbox</p>
              <p className="text-2xl font-bold">{inbox.length}</p>
              {unreadCount > 0 && (
                <p className="text-xs text-blue-600 font-semibold animate-pulse">{unreadCount} unread</p>
              )}
            </div>
          </div>
        </Card>

        <Card className="p-4 hover:shadow-lg transition-shadow cursor-pointer" onClick={() => setView('sent')}>
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-green-100 dark:bg-green-900 rounded-lg">
              <SendHorizontal className="text-green-600 dark:text-green-300" size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Sent</p>
              <p className="text-2xl font-bold">{sent.length}</p>
              <p className="text-xs text-gray-500">messages sent</p>
            </div>
          </div>
        </Card>

        <Card className="p-4 hover:shadow-lg transition-shadow cursor-pointer" onClick={() => setComposeOpen(true)}>
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-purple-100 dark:bg-purple-900 rounded-lg">
              <Users className="text-purple-600 dark:text-purple-300" size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Contacts</p>
              <p className="text-2xl font-bold">{allUsers.length}</p>
              <p className="text-xs text-gray-500">
                {session.role === 'Teacher' ? 'students & parents' :
                 session.role === 'Student' ? 'your teachers' :
                 session.role === 'Parent' ? 'your children\'s teachers' :
                 'available contacts'}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {}
      <div className="flex items-center justify-between">
        <div className="flex space-x-2">
          <Button
            variant={view === 'inbox' ? 'default' : 'outline'}
            onClick={() => setView('inbox')}
          >
            <Inbox size={16} />
            Inbox {unreadCount > 0 && `(${unreadCount})`}
          </Button>
          <Button
            variant={view === 'sent' ? 'default' : 'outline'}
            onClick={() => setView('sent')}
          >
            <SendHorizontal size={16} />
            Sent
          </Button>
        </div>

        <div className="relative w-64">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
          <Input
            type="search"
            placeholder="Search messages..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {}
      <Card className="overflow-hidden">
        <div className="divide-y divide-gray-200 dark:divide-gray-700">
          {filteredMessages.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <MessageSquare size={48} className="mx-auto mb-4 opacity-50" />
              <p>No messages found</p>
            </div>
          ) : (
            filteredMessages.map(msg => {
              const isUnread = !msg.readBy.includes(session.userId)
              const isInbox = view === 'inbox'
              
              return (
                <div
                  key={msg.id}
                  className={`p-4 hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer transition ${
                    isUnread ? 'bg-blue-50 dark:bg-blue-900/20' : ''
                  }`}
                  onClick={() => handleViewMessage(msg)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-3 flex-1">
                      <div className={`p-2 rounded-full ${
                        isInbox ? 'bg-blue-100 dark:bg-blue-900' : 'bg-green-100 dark:bg-green-900'
                      }`}>
                        <User size={20} className={
                          isInbox ? 'text-blue-600 dark:text-blue-300' : 'text-green-600 dark:text-green-300'
                        } />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2">
                          <p className={`font-medium ${isUnread ? 'font-bold' : ''}`}>
                            {isInbox ? getSenderName(msg.senderId) : getRecipientName(msg)}
                          </p>
                          {isUnread && (
                            <span className="px-2 py-0.5 text-xs bg-blue-500 text-white rounded-full">
                              New
                            </span>
                          )}
                        </div>
                        <p className={`text-sm ${isUnread ? 'font-semibold' : 'text-gray-600 dark:text-gray-400'}`}>
                          {msg.subject || '(No subject)'}
                        </p>
                        <p className="text-sm text-gray-500 truncate">
                          {msg.body}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-gray-500">
                        {new Date(msg.sentAt).toLocaleDateString()}
                      </p>
                      <p className="text-xs text-gray-400">
                        {new Date(msg.sentAt).toLocaleTimeString()}
                      </p>
                      {msg.channels.includes('email') && (
                        <Mail size={14} className="inline ml-2 text-gray-400" />
                      )}
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </Card>

      {}
      <Dialog open={composeOpen} onOpenChange={(open) => { if (!open) { setComposeOpen(false); setReplyTo(null) } }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{replyTo ? 'Reply to Message' : 'Compose Message'}</DialogTitle>
          </DialogHeader>
        <div className="space-y-4">
          {!replyTo && (
            <>
              <div>
                <Label>Send To</Label>
                <select
                  className="w-full p-2 border rounded dark:bg-gray-800"
                  value={composeForm.recipientType}
                  onChange={(e) => setComposeForm({
                    ...composeForm,
                    recipientType: e.target.value as any
                  })}
                >
                  <option value="individual">Individual</option>
                  {(session.role === 'Super Administrator' || session.role === 'Institution Administrator') && (
                    <option value="multiple">Multiple users</option>
                  )}
                </select>
              </div>

              {composeForm.recipientType === 'individual' && (
                <div>
                  <Label>Recipient</Label>
                  <select
                    className="w-full p-2 border rounded dark:bg-gray-800"
                    value={composeForm.recipientId}
                    onChange={(e) => setComposeForm({...composeForm, recipientId: e.target.value})}
                    required
                  >
                    <option value="">Select recipient...</option>
                    {allUsers.map(user => (
                      <option key={user.id} value={user.id}>
                        {user.name} ({user.role})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {composeForm.recipientType === 'multiple' && (
                <div>
                  <Label>Recipients (Hold Ctrl/Cmd to select multiple)</Label>
                  <select
                    className="w-full p-2 border rounded dark:bg-gray-800"
                    multiple
                    size={8}
                    value={composeForm.recipientIds}
                    onChange={(e) => {
                      const selected = Array.from(e.target.selectedOptions, option => option.value)
                      setComposeForm({...composeForm, recipientIds: selected})
                    }}
                  >
                    {allUsers.map(user => (
                      <option key={user.id} value={user.id}>
                        {user.name} ({user.role})
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-gray-500 mt-1">
                    {composeForm.recipientIds.length} selected
                  </p>
                </div>
              )}
            </>
          )}

          {replyTo && (
            <div className="p-3 bg-gray-100 dark:bg-gray-800 rounded">
              <p className="text-sm font-medium">Replying to: {getSenderName(replyTo.senderId)}</p>
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 truncate">
                {replyTo.body}
              </p>
            </div>
          )}

          <div>
            <Label>Subject</Label>
            <Input
              value={composeForm.subject}
              onChange={(e) => setComposeForm({...composeForm, subject: e.target.value})}
              placeholder="Enter subject..."
            />
          </div>

          <div>
            <Label>Message</Label>
            <textarea
              className="w-full p-2 border rounded dark:bg-gray-800 min-h-[150px]"
              value={composeForm.body}
              onChange={(e) => setComposeForm({...composeForm, body: e.target.value})}
              placeholder="Type your message..."
              required
            />
          </div>

          <div className="flex justify-end space-x-2">
            <Button variant="outline" onClick={() => { setComposeOpen(false); setReplyTo(null) }}>
              Cancel
            </Button>
            <Button onClick={handleSendMessage}>
              <Send size={16} />
              Send Message
            </Button>
          </div>
        </div>
        </DialogContent>
      </Dialog>

      {}
      <Dialog open={!!selectedMessage} onOpenChange={(open) => { if (!open) setSelectedMessage(null) }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedMessage?.subject || '(No subject)'}</DialogTitle>
          </DialogHeader>
        {selectedMessage && (
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-full">
                  <User size={20} className="text-blue-600 dark:text-blue-300" />
                </div>
                <div>
                  <p className="font-medium">
                    {view === 'inbox' ? 'From' : 'To'}: {
                      view === 'inbox' 
                        ? getSenderName(selectedMessage.senderId) 
                        : getRecipientName(selectedMessage)
                    }
                  </p>
                  <p className="text-sm text-gray-500">
                    {new Date(selectedMessage.sentAt).toLocaleString()}
                  </p>
                </div>
              </div>
            </div>

            <div className="whitespace-pre-wrap">
              {selectedMessage.body}
            </div>

            {view === 'inbox' && (
              <div className="flex justify-end space-x-2 pt-3 border-t">
                <Button onClick={() => { handleReply(selectedMessage); setSelectedMessage(null) }}>
                  <Reply size={16} />
                  Reply
                </Button>
              </div>
            )}
          </div>
        )}
      </DialogContent></Dialog>
      </>
      )}
    </div>
  )
}
