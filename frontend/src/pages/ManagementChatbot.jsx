import { useState, useRef, useEffect } from 'react'
import { usePageTitle } from '../hooks/usePageTitle'
import { useMutation, useQuery } from '@tanstack/react-query'
import { intelligenceApi } from '../services/intelligenceApi'
import { Bot, Send, User, Sparkles, RefreshCw, ChevronRight } from 'lucide-react'
import { cn } from '../utils/cn'
import ReactMarkdown from 'react-markdown'

function Message({ msg }) {
  const isBot = msg.role === 'bot'

  return (
    <div className={cn('flex gap-3', isBot ? 'items-start' : 'items-start flex-row-reverse')}>
      {/* Avatar */}
      <div className={cn(
        'h-8 w-8 rounded-full flex items-center justify-center shrink-0',
        isBot ? 'bg-primary/10' : 'bg-secondary'
      )}>
        {isBot
          ? <Bot className="h-4 w-4 text-primary" />
          : <User className="h-4 w-4 text-muted-foreground" />
        }
      </div>

      {/* Bubble */}
      <div className={cn(
        'max-w-[80%] rounded-2xl px-4 py-3 text-sm',
        isBot
          ? 'bg-card border border-border rounded-tl-sm'
          : 'bg-primary text-primary-foreground rounded-tr-sm'
      )}>
        {isBot ? (
          <div className="prose prose-sm dark:prose-invert max-w-none">
            <ReactMarkdown>{msg.content}</ReactMarkdown>
          </div>
        ) : (
          <p>{msg.content}</p>
        )}

        {/* Suggestions */}
        {isBot && msg.suggestions?.length > 0 && (
          <div className="mt-3 pt-3 border-t border-border space-y-1">
            <p className="text-xs text-muted-foreground mb-2">Suggested follow-ups:</p>
            {msg.suggestions.map((s, i) => (
              <button
                key={i}
                onClick={() => msg.onSuggestion?.(s)}
                className="flex items-center gap-1 text-xs text-primary hover:underline w-full text-left"
              >
                <ChevronRight className="h-3 w-3 shrink-0" />
                {s}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function TypingIndicator() {
  return (
    <div className="flex gap-3 items-start">
      <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
        <Bot className="h-4 w-4 text-primary" />
      </div>
      <div className="bg-card border border-border rounded-2xl rounded-tl-sm px-4 py-3">
        <div className="flex gap-1 items-center h-4">
          {[0, 1, 2].map(i => (
            <div
              key={i}
              className="h-2 w-2 bg-muted-foreground rounded-full animate-bounce"
              style={{ animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

const WELCOME_MESSAGE = {
  role: 'bot',
  content: `# Welcome to the Analytics Assistant 🤖

I'm your AI-powered institutional intelligence chatbot. I can help you with:

- **Top students** — "Show top 10 placement-ready students"
- **Student analysis** — "Analyze student john_doe"
- **Skill search** — "Find students skilled in FastAPI"
- **Department reports** — "Generate AIML department report"
- **Placement analysis** — "Why are placements weak?"
- **Startup fit** — "Which students are suitable for startups?"
- **Gap analysis** — "Show curriculum gaps"
- **Inactive students** — "Show students inactive for 14 days"

What would you like to know?`,
  suggestions: [
    'Show top 10 placement-ready students',
    'Generate department performance report',
    'Show curriculum gaps',
    'Why are placements weak?',
  ],
}

export default function ManagementChatbot() {
  usePageTitle('Analytics Chatbot')
  const [messages, setMessages] = useState([WELCOME_MESSAGE])
  const [input, setInput] = useState('')
  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  const { data: suggestions } = useQuery({
    queryKey: ['chatbot-suggestions'],
    queryFn: intelligenceApi.getChatbotSuggestions,
    staleTime: Infinity,
  })

  const mutation = useMutation({
    mutationFn: (query) => intelligenceApi.chatbotQuery(query),
    onSuccess: (data) => {
      setMessages(prev => [
        ...prev.filter(m => m.role !== 'typing'),
        {
          role: 'bot',
          content: data.response,
          suggestions: data.suggestions || [],
          intent: data.intent,
          data: data.data,
          onSuggestion: handleSuggestion,
        },
      ])
    },
    onError: () => {
      setMessages(prev => [
        ...prev.filter(m => m.role !== 'typing'),
        {
          role: 'bot',
          content: 'Sorry, I encountered an error. Please try again.',
          suggestions: [],
        },
      ])
    },
  })

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = (text) => {
    const query = text || input.trim()
    if (!query) return

    setInput('')
    setMessages(prev => [
      ...prev,
      { role: 'user', content: query },
      { role: 'typing' },
    ])

    mutation.mutate(query)
  }

  const handleSuggestion = (suggestion) => {
    sendMessage(suggestion)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const clearChat = () => {
    setMessages([{
      ...WELCOME_MESSAGE,
      onSuggestion: handleSuggestion,
    }])
  }

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-border mb-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Sparkles className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="font-bold">Analytics Assistant</h1>
            <p className="text-xs text-muted-foreground">AI-powered institutional intelligence</p>
          </div>
        </div>
        <button
          onClick={clearChat}
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <RefreshCw className="h-4 w-4" />
          Clear
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-1">
        {messages.map((msg, i) => (
          msg.role === 'typing'
            ? <TypingIndicator key={i} />
            : <Message
                key={i}
                msg={{
                  ...msg,
                  onSuggestion: handleSuggestion,
                }}
              />
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Quick suggestions */}
      {suggestions?.suggestions && messages.length <= 1 && (
        <div className="py-3 border-t border-border">
          <p className="text-xs text-muted-foreground mb-2">Quick queries:</p>
          <div className="flex flex-wrap gap-2">
            {suggestions.suggestions.slice(0, 4).map((s, i) => (
              <button
                key={i}
                onClick={() => sendMessage(s)}
                className="text-xs px-3 py-1.5 bg-secondary hover:bg-secondary/80 rounded-full transition-colors"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="pt-3 border-t border-border">
        <div className="flex gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask anything about students, departments, placement..."
            rows={1}
            className="flex-1 rounded-xl border border-border bg-background px-4 py-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/50 min-h-[48px] max-h-32"
            style={{ height: 'auto' }}
          />
          <button
            onClick={() => sendMessage()}
            disabled={!input.trim() || mutation.isPending}
            className="h-12 w-12 rounded-xl bg-primary text-primary-foreground flex items-center justify-center hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shrink-0"
          >
            {mutation.isPending ? (
              <div className="h-4 w-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </button>
        </div>
        <p className="text-xs text-muted-foreground mt-2 text-center">
          Press Enter to send · Shift+Enter for new line
        </p>
      </div>
    </div>
  )
}
