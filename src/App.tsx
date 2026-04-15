import { useState, useRef, useEffect } from 'react'
import { Send, Bot, User, Loader2, Wrench, ChevronDown, ChevronUp, Trash2, Moon, Sun } from 'lucide-react'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  toolCalls?: ToolCall[]
  timestamp: Date
}

interface ToolCall {
  tool: string
  args: Record<string, unknown>
  result?: string
}

interface ChatResponse {
  session_id: string
  response: string
  history: Array<{ role: string; content: string }>
  tool_calls_used: number
}

export default function App() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [mode, setMode] = useState<'base_chat' | 'ok_computer'>('ok_computer')
  const [expandedTools, setExpandedTools] = useState<Set<string>>(new Set())
  const [darkMode, setDarkMode] = useState(true)
  
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const sendMessage = async () => {
    if (!input.trim() || loading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date(),
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setLoading(true)

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: input.trim(),
          session_id: sessionId,
          mode: mode,
          stream: false,
        }),
      })

      const data: ChatResponse = await response.json()
      
      if (!sessionId) {
        setSessionId(data.session_id)
      }

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.response,
        timestamp: new Date(),
        toolCalls: data.tool_calls_used > 0 ? parseToolCallsFromHistory(data.history) : undefined,
      }

      setMessages(prev => [...prev, assistantMessage])
    } catch (error) {
      console.error('Error:', error)
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'Désolé, une erreur est survenue. Veuillez réessayer.',
        timestamp: new Date(),
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setLoading(false)
    }
  }

  const parseToolCallsFromHistory = (history: Array<{ role: string; content: string }>): ToolCall[] => {
    // This is a simplified parsing - in a real app you'd track tool calls properly
    return []
  }

  const clearChat = () => {
    setMessages([])
    setSessionId(null)
  }

  const toggleToolExpand = (id: string) => {
    setExpandedTools(prev => {
      const newSet = new Set(prev)
      if (newSet.has(id)) {
        newSet.delete(id)
      } else {
        newSet.add(id)
      }
      return newSet
    })
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <div className={`app ${darkMode ? 'dark' : 'light'}`}>
      <div className="container">
        {/* Header */}
        <header className="header">
          <div className="header-left">
            <Bot className="logo-icon" />
            <h1>Kimi Agent Clone</h1>
            <span className="badge">K2.5</span>
          </div>
          <div className="header-right">
            <select 
              value={mode} 
              onChange={(e) => setMode(e.target.value as 'base_chat' | 'ok_computer')}
              className="mode-select"
            >
              <option value="base_chat">Chat Simple</option>
              <option value="ok_computer">Agent (27 outils)</option>
            </select>
            <button 
              onClick={() => setDarkMode(!darkMode)} 
              className="icon-button"
              title={darkMode ? 'Mode clair' : 'Mode sombre'}
            >
              {darkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <button 
              onClick={clearChat} 
              className="icon-button"
              title="Nouvelle conversation"
            >
              <Trash2 size={20} />
            </button>
          </div>
        </header>

        {/* Mode indicator */}
        {mode === 'ok_computer' && (
          <div className="mode-banner">
            <Wrench size={16} />
            <span>Mode Agent actif — 27 outils disponibles (code, web, fichiers, images...)</span>
          </div>
        )}

        {/* Messages */}
        <main className="messages">
          {messages.length === 0 && (
            <div className="welcome">
              <Bot className="welcome-icon" />
              <h2>Bienvenue sur Kimi Agent Clone</h2>
              <p>Je suis alimenté par Kimi K2.5 de Moonshot AI.</p>
              <div className="features">
                <div className="feature">
                  <span className="feature-icon">💻</span>
                  <span>Exécution de code Python</span>
                </div>
                <div className="feature">
                  <span className="feature-icon">🌐</span>
                  <span>Navigation web</span>
                </div>
                <div className="feature">
                  <span className="feature-icon">📁</span>
                  <span>Gestion de fichiers</span>
                </div>
                <div className="feature">
                  <span className="feature-icon">🎨</span>
                  <span>Génération d'images</span>
                </div>
              </div>
            </div>
          )}
          
          {messages.map((msg) => (
            <div key={msg.id} className={`message ${msg.role}`}>
              <div className="message-avatar">
                {msg.role === 'user' ? <User size={20} /> : <Bot size={20} />}
              </div>
              <div className="message-content">
                <div className="message-text">{msg.content}</div>
                {msg.toolCalls && msg.toolCalls.length > 0 && (
                  <div className="tool-calls">
                    <div 
                      className="tool-header"
                      onClick={() => toggleToolExpand(msg.id)}
                    >
                      <Wrench size={14} />
                      <span>{msg.toolCalls.length} outil(s) utilisé(s)</span>
                      {expandedTools.has(msg.id) ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </div>
                    {expandedTools.has(msg.id) && (
                      <div className="tool-details">
                        {msg.toolCalls.map((tool, i) => (
                          <div key={i} className="tool-item">
                            <span className="tool-name">{tool.tool}</span>
                            <pre className="tool-args">{JSON.stringify(tool.args, null, 2)}</pre>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
          
          {loading && (
            <div className="message assistant">
              <div className="message-avatar">
                <Bot size={20} />
              </div>
              <div className="message-content">
                <Loader2 className="spinner" size={20} />
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </main>

        {/* Input */}
        <footer className="input-area">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Écrivez votre message..."
            rows={1}
            disabled={loading}
          />
          <button 
            onClick={sendMessage} 
            disabled={!input.trim() || loading}
            className="send-button"
          >
            <Send size={20} />
          </button>
        </footer>
      </div>
    </div>
  )
}
