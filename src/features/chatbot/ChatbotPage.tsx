import { useState, useRef, useEffect } from 'react'
import { Send, Bot, User, Sparkles, TrendingUp, GraduationCap, DollarSign, Users, BookOpen, AlertCircle } from 'lucide-react'
import { useAppStore } from '@/stores/app.store'
import { PageHeader } from '@/components/common/PageHeader'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { getAIChatbotResponse } from '@/services/chatbot.service'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

const suggestedQuestions = [
  { icon: GraduationCap, text: "How is Abebe Kebede performing in his courses?", category: "Student" },
  { icon: TrendingUp, text: "What is our overall attendance rate this semester?", category: "Performance" },
  { icon: DollarSign, text: "How much revenue did we collect this month?", category: "Financial" },
  { icon: Users, text: "How many students are currently enrolled?", category: "General" },
  { icon: BookOpen, text: "Which courses have the highest enrollment?", category: "Academic" },
  { icon: AlertCircle, text: "Are there any students with low attendance?", category: "Alert" },
]

export function ChatbotPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: "Hello! I'm Zion AI Assistant. I can help you with:\n\n📊 **Student Performance** - Ask about individual student grades, attendance, or progress\n💼 **School Business** - Financial reports, enrollment statistics, revenue analysis\n📚 **Academic Insights** - Course performance, teacher statistics, exam results\n🎓 **General Inquiries** - Any questions about the school operations\n\nWhat would you like to know?",
      timestamp: new Date()
    }
  ])
  const [input, setInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const settings = useAppStore(s => s.settings)
  const session = settings.currentSession

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSend = async (questionText?: string) => {
    const question = questionText || input.trim()
    if (!question) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: question,
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setIsTyping(true)

    setTimeout(async () => {
      const response = await getAIChatbotResponse(question, session?.role || 'Guest')
      
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response,
        timestamp: new Date()
      }

      setMessages(prev => [...prev, assistantMessage])
      setIsTyping(false)
    }, 1500)
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader 
        title="AI Assistant" 
        description="Ask me anything about student performance, school operations, or business metrics"
        action={
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Sparkles className="w-4 h-4 text-yellow-500" />
            <span>Powered by Zion AI</span>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {}
        <div className="lg:col-span-3">
          <Card className="h-[calc(100vh-280px)] flex flex-col">
            <CardContent className="flex-1 overflow-y-auto p-6 space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex gap-3 ${message.role === 'user' ? 'flex-row-reverse' : ''}`}
                >
                  <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                    message.role === 'assistant' 
                      ? 'bg-gradient-to-br from-blue-500 to-purple-600' 
                      : 'bg-primary'
                  }`}>
                    {message.role === 'assistant' ? (
                      <Bot className="w-5 h-5 text-white" />
                    ) : (
                      <User className="w-5 h-5 text-primary-foreground" />
                    )}
                  </div>
                  <div className={`flex-1 space-y-1 ${message.role === 'user' ? 'flex flex-col items-end' : ''}`}>
                    <div className={`rounded-2xl px-4 py-3 max-w-[80%] ${
                      message.role === 'assistant'
                        ? 'bg-muted'
                        : 'bg-primary text-primary-foreground'
                    }`}>
                      <div className="text-sm whitespace-pre-wrap">{message.content}</div>
                    </div>
                    <div className="text-xs text-muted-foreground px-2">
                      {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>
              ))}

              {isTyping && (
                <div className="flex gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-purple-600">
                    <Bot className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex-1">
                    <div className="rounded-2xl bg-muted px-4 py-3 max-w-[80%]">
                      <div className="flex gap-1">
                        <div className="w-2 h-2 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '0ms' }} />
                        <div className="w-2 h-2 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '150ms' }} />
                        <div className="w-2 h-2 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </CardContent>

            {}
            <div className="border-t border-border p-4">
              <div className="flex gap-2">
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Ask me anything about the school..."
                  className="flex-1"
                  disabled={isTyping}
                />
                <Button onClick={() => handleSend()} disabled={!input.trim() || isTyping}>
                  <Send className="w-4 h-4" />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground mt-2 text-center">
                Press Enter to send • Shift+Enter for new line
              </p>
            </div>
          </Card>
        </div>

        {}
        <div className="space-y-4">
          <Card>
            <CardContent className="p-4">
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-yellow-500" />
                Suggested Questions
              </h3>
              <div className="space-y-2">
                {suggestedQuestions.map((q, i) => (
                  <button
                    key={i}
                    onClick={() => handleSend(q.text)}
                    disabled={isTyping}
                    className="w-full text-left p-3 rounded-lg border border-border hover:bg-muted transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <div className="flex items-start gap-2">
                      <q.icon className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <div className="text-xs text-muted-foreground mb-1">{q.category}</div>
                        <div className="text-foreground">{q.text}</div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <h3 className="text-sm font-semibold mb-2">What I can help with</h3>
              <ul className="text-xs text-muted-foreground space-y-2">
                <li>• Student grades and performance</li>
                <li>• Attendance tracking and analysis</li>
                <li>• Financial reports and revenue</li>
                <li>• Enrollment statistics</li>
                <li>• Course performance metrics</li>
                <li>• Teacher effectiveness data</li>
                <li>• General school inquiries</li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
