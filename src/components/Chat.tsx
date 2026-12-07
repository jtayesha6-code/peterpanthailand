import { useEffect, useRef, useState } from 'react'
import { Copy, Expand, RotateCcw, Send, Square, Trash2 } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import rehypeSanitize from 'rehype-sanitize'
import rehypeHighlight from 'rehype-highlight'

type Message = { role: 'user' | 'assistant'; content: string }

const starters = [
  'Explain AI in simple terms',
  'Summarize a paragraph for me',
  'Help me draft a professional message',
  'Translate hello into Thai',
]

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [fullScreen, setFullScreen] = useState(false)
  const [notice, setNotice] = useState('')
  const abortRef = useRef<AbortController | null>(null)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const saved = localStorage.getItem('peterpan-chat')
    if (saved) {
      try { setMessages(JSON.parse(saved)) } catch { localStorage.removeItem('peterpan-chat') }
    }
  }, [])

  useEffect(() => {
    localStorage.setItem('peterpan-chat', JSON.stringify(messages))
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = async (prompt = input) => {
    const text = prompt.trim()
    if (!text || loading) return
    const next = [...messages, { role: 'user' as const, content: text }]
    setMessages([...next, { role: 'assistant', content: '' }])
    setInput('')
    setLoading(true)
    setNotice('')
    const controller = new AbortController()
    abortRef.current = controller

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: next }),
        signal: controller.signal,
      })
      if (!response.ok) {
        const data = await response.json()
        setNotice(data.message || data.error || 'The AI service is unavailable.')
        setMessages((current) => current.slice(0, -1))
        return
      }
      if (!response.body) throw new Error('No response stream')
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const chunks = buffer.split('\n\n')
        buffer = chunks.pop() || ''
        for (const chunk of chunks) {
          const line = chunk.split('\n').find((item) => item.startsWith('data: '))
          if (!line) continue
          const data = line.slice(6)
          if (data === '[DONE]') continue
          try {
            const parsed = JSON.parse(data)
            const delta = parsed.choices?.[0]?.delta?.content
            if (delta) setMessages((current) => {
              const copy = [...current]
              copy[copy.length - 1] = { role: 'assistant', content: copy[copy.length - 1].content + delta }
              return copy
            })
          } catch { /* Ignore provider keep-alive frames. */ }
        }
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        setNotice('Connection error. Please try again.')
      }
      setMessages((current) => current[current.length - 1]?.content ? current : current.slice(0, -1))
    } finally {
      setLoading(false)
      abortRef.current = null
    }
  }

  const stop = () => abortRef.current?.abort()
  const clear = () => {
    stop()
    setMessages([])
    setNotice('')
  }

  return (
    <section id="chat" className={fullScreen ? 'chat-full' : 'chat-shell'}>
      <div className="chat-window">
        <header className="chat-head">
          <div className="brand-mark">P</div>
          <div><strong>PeterPan AI</strong><span><i /> Demo mode</span></div>
          <div className="chat-actions">
            <button aria-label="Expand chat" onClick={() => setFullScreen(!fullScreen)}><Expand size={16}/></button>
            <button aria-label="Clear conversation" onClick={clear}><Trash2 size={16}/></button>
          </div>
        </header>
        <div className="chat-messages" aria-live="polite">
          {messages.length === 0 && (
            <div className="chat-empty">
              <div className="orb"><span /></div>
              <h3>How can I help?</h3>
              <p>Ask about general topics, writing, coding, or calculations.</p>
              <div className="starters">
                {starters.map((item) => <button key={item} onClick={() => send(item)}>{item}</button>)}
              </div>
            </div>
          )}
          {messages.map((message, index) => (
            <article className={`message ${message.role}`} key={`${message.role}-${index}`}>
              <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeSanitize, rehypeKatex, rehypeHighlight]}>
                {message.content}
              </ReactMarkdown>
              {message.role === 'assistant' && message.content && (
                <div className="message-tools">
                  <button onClick={() => navigator.clipboard.writeText(message.content)}><Copy size={13}/> Copy</button>
                  {index === messages.length - 1 && <button onClick={() => send(messages[index - 1]?.content || '')}><RotateCcw size={13}/> Regenerate</button>}
                </div>
              )}
            </article>
          ))}
          {loading && !messages[messages.length - 1]?.content && <div className="typing"><i/><i/><i/></div>}
          {notice && <div className="chat-notice">{notice}</div>}
          <div ref={endRef}/>
        </div>
        <div className="chat-composer">
          <textarea
            aria-label="Message"
            rows={1}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
                send()
              }
            }}
            placeholder="Ask PeterPan AI..."
          />
          {loading
            ? <button className="send stop" aria-label="Stop generation" onClick={stop}><Square size={15}/></button>
            : <button className="send" aria-label="Send message" onClick={() => send()} disabled={!input.trim()}><Send size={17}/></button>}
        </div>
      </div>
    </section>
  )
}
