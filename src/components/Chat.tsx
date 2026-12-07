import { useEffect, useRef, useState } from 'react'
import { Copy, Expand, FileText, History, Image, Paperclip, Plus, RotateCcw, Send, Square, Trash2, X } from 'lucide-react'
import ReactMarkdown, { defaultUrlTransform } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize'
import rehypeHighlight from 'rehype-highlight'
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

type Citation = { url: string; title?: string }
type Attachment = {
  kind: 'image' | 'file'
  name: string
  mimeType: string
  fileId?: string
  dataUrl?: string
}
type Message = { role: 'user' | 'assistant'; content: string; attachments?: Attachment[]; citations?: Citation[] }
type Conversation = { id: string; title: string; updatedAt: number; messages: Message[] }
type ChartSeries = { name: string; data: Array<{ label: string; value: number }> }
type ChartSpec = { type: 'line' | 'bar'; title: string; series: ChartSeries[] }

const starters = [
  'Plan a Bangkok trip for a group',
  'Compare Thailand destinations for a family',
  'What should I check before visiting Thailand?',
  'Translate a travel phrase into Thai',
]
const historyKey = 'peterpan-chat-history'
const allowedImages = ['image/jpeg', 'image/png', 'image/webp']
const maxImageBytes = 4 * 1024 * 1024
const maxDocumentBytes = 10 * 1024 * 1024
const markdownSchema = {
  ...defaultSchema,
  protocols: { ...defaultSchema.protocols, src: [...(defaultSchema.protocols?.src || []), 'data'] },
}

function markdownUrlTransform(url: string, key: string) {
  if (key === 'src' && url.length <= 5_600_000 && /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/i.test(url)) {
    return url
  }
  const safeUrl = defaultUrlTransform(url)
  return key !== 'src' || /^https?:\/\//i.test(safeUrl) ? safeUrl : ''
}

function parseChartSpec(value: string): ChartSpec | null {
  try {
    const parsed = JSON.parse(value) as Partial<ChartSpec>
    if ((parsed.type !== 'line' && parsed.type !== 'bar') || !Array.isArray(parsed.series) || parsed.series.length < 1 || parsed.series.length > 5) return null
    const series: ChartSeries[] = []
    for (const item of parsed.series) {
      if (!item || typeof item.name !== 'string' || item.name.length > 50 || !Array.isArray(item.data) || item.data.length < 1 || item.data.length > 80) return null
      const data: ChartSeries['data'] = []
      for (const point of item.data) {
        if (!point || (typeof point.label !== 'string' && typeof point.label !== 'number') || typeof point.value !== 'number' || !Number.isFinite(point.value)) return null
        data.push({ label: String(point.label).slice(0, 60), value: point.value })
      }
      series.push({ name: item.name, data })
    }
    return { type: parsed.type, title: typeof parsed.title === 'string' ? parsed.title.slice(0, 120) : '', series }
  } catch {
    return null
  }
}

function ChartBlock({ chart }: { chart: ChartSpec }) {
  const labels = Array.from(new Set(chart.series.flatMap((series) => series.data.map((point) => point.label))))
  const data = labels.map((label) => {
    const row: Record<string, string | number | undefined> = { label }
    chart.series.forEach((series, index) => {
      row[`series${index}`] = series.data.find((point) => point.label === label)?.value
    })
    return row
  })
  const colors = ['#65d2bb', '#858cf5', '#cc80ea', '#e5b567', '#5d9de2']

  return (
    <figure className="chat-chart" role="img" aria-label={chart.title || `${chart.type} chart`}>
      {chart.title && <figcaption>{chart.title}</figcaption>}
      <ResponsiveContainer width="100%" height={280}>
        {chart.type === 'line' ? (
          <LineChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
            <CartesianGrid stroke="#244052" vertical={false}/>
            <XAxis dataKey="label" stroke="#8296a3" tickLine={false} axisLine={false}/>
            <YAxis stroke="#8296a3" tickLine={false} axisLine={false}/>
            <Tooltip contentStyle={{ background: '#0b1a29', border: '1px solid #294153', borderRadius: 8 }}/>
            <Legend/>
            {chart.series.map((series, index) => <Line key={series.name} type="monotone" dataKey={`series${index}`} name={series.name} stroke={colors[index]} strokeWidth={2} dot={{ r: 3 }}/>)}
          </LineChart>
        ) : (
          <BarChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
            <CartesianGrid stroke="#244052" vertical={false}/>
            <XAxis dataKey="label" stroke="#8296a3" tickLine={false} axisLine={false}/>
            <YAxis stroke="#8296a3" tickLine={false} axisLine={false}/>
            <Tooltip contentStyle={{ background: '#0b1a29', border: '1px solid #294153', borderRadius: 8 }}/>
            <Legend/>
            {chart.series.map((series, index) => <Bar key={series.name} dataKey={`series${index}`} name={series.name} fill={colors[index]} radius={[4, 4, 0, 0]}/>)}
          </BarChart>
        )}
      </ResponsiveContainer>
    </figure>
  )
}

function MarkdownMessage({ content }: { content: string }) {
  const parts = content.split(/```(?:chart|json)[ \t]*\r?\n([\s\S]*?)\r?\n```/gi)
  return parts.map((part, index) => {
    if (index % 2 === 1) {
      const chart = parseChartSpec(part)
      if (chart) return <ChartBlock key={`chart-${index}`} chart={chart}/>
      return <ReactMarkdown key={`invalid-chart-${index}`}>{`\`\`\`json\n${part}\n\`\`\``}</ReactMarkdown>
    }
    return (
      <ReactMarkdown
        key={`markdown-${index}`}
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[[rehypeSanitize, markdownSchema], rehypeKatex, rehypeHighlight]}
        urlTransform={markdownUrlTransform}
        components={{ img: ({ src, alt }) => src ? <img src={src} alt={alt || ''} loading="lazy"/> : <span>{alt || '[image unavailable]'}</span> }}
      >
        {part}
      </ReactMarkdown>
    )
  })
}

function readDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Could not read image'))
    reader.onerror = () => reject(new Error('Could not read image'))
    reader.readAsDataURL(file)
  })
}

function getApiMessages(messages: Message[]) {
  const lastIndex = messages.length - 1
  return messages.map((message, index) => ({
    role: message.role,
    content: message.content,
    attachments: message.attachments?.map(({ dataUrl, ...attachment }) => ({
      ...attachment,
      ...(index === lastIndex && dataUrl ? { dataUrl } : {}),
    })),
  }))
}

function citationFrom(value: unknown): Citation | null {
  if (!value || typeof value !== 'object') return null
  const outer = value as Record<string, unknown>
  const annotation = outer.annotation && typeof outer.annotation === 'object'
    ? outer.annotation as Record<string, unknown>
    : outer
  if (annotation.type !== 'url_citation' || typeof annotation.url !== 'string') return null
  try {
    const url = new URL(annotation.url)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
    return { url: url.href, title: typeof annotation.title === 'string' ? annotation.title : undefined }
  } catch {
    return null
  }
}

export default function Chat() {
  const [chats, setChats] = useState<Conversation[]>([])
  const [activeChatId, setActiveChatId] = useState('')
  const [hydrated, setHydrated] = useState(false)
  const [input, setInput] = useState('')
  const [attachments, setAttachments] = useState<Attachment[]>([])
  const [uploading, setUploading] = useState(false)
  const [loading, setLoading] = useState(false)
  const [fullScreen, setFullScreen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const [toolStatus, setToolStatus] = useState('')
  const abortRef = useRef<AbortController | null>(null)
  const messagesRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const followOutputRef = useRef(true)
  const activeChat = chats.find((chat) => chat.id === activeChatId)
  const messages = activeChat?.messages ?? []

  useEffect(() => {
    let restored: Conversation[] = []
    try {
      const saved = localStorage.getItem(historyKey)
      if (saved) restored = JSON.parse(saved)
      else {
        const oldMessages = localStorage.getItem('peterpan-chat')
        if (oldMessages) restored = [{ id: `${Date.now()}`, title: 'Previous conversation', updatedAt: Date.now(), messages: JSON.parse(oldMessages) }]
      }
    } catch {
      localStorage.removeItem(historyKey)
      localStorage.removeItem('peterpan-chat')
    }
    const initial = restored.length ? restored : [{ id: `${Date.now()}`, title: 'New chat', updatedAt: Date.now(), messages: [] }]
    setChats(initial)
    setActiveChatId(initial[0].id)
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    const timeout = window.setTimeout(() => {
      const saved = chats.map((chat) => ({
        ...chat,
        messages: chat.messages.map((message) => ({
          ...message,
          attachments: message.attachments?.map(({ dataUrl: _dataUrl, ...attachment }) => attachment),
        })),
      }))
      localStorage.setItem(historyKey, JSON.stringify(saved))
    }, 250)
    return () => window.clearTimeout(timeout)
  }, [chats, hydrated])

  useEffect(() => {
    const element = messagesRef.current
    if (!element || !followOutputRef.current) return
    const frame = requestAnimationFrame(() => { element.scrollTop = element.scrollHeight })
    return () => cancelAnimationFrame(frame)
  }, [messages])

  const updateMessages = (update: (current: Message[]) => Message[]) => {
    setChats((current) => current.map((chat) => {
      if (chat.id !== activeChatId) return chat
      const nextMessages = update(chat.messages)
      const firstUserMessage = nextMessages.find((message) => message.role === 'user')?.content
      return {
        ...chat,
        title: chat.title === 'New chat' && firstUserMessage ? firstUserMessage.slice(0, 42) : chat.title,
        updatedAt: Date.now(),
        messages: nextMessages,
      }
    }))
  }

  const newChat = () => {
    abortRef.current?.abort()
    const chat = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, title: 'New chat', updatedAt: Date.now(), messages: [] }
    setChats((current) => [chat, ...current])
    setActiveChatId(chat.id)
    setAttachments([])
    setNotice('')
    setToolStatus('')
    setHistoryOpen(false)
  }

  const selectFiles = async (files: FileList | null) => {
    if (!files?.length) return
    setNotice('')
    const filesToAdd = Array.from(files)
    if (attachments.length + filesToAdd.length > 3) {
      setNotice('Attach up to 3 files per message.')
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }
    setUploading(true)
    try {
      const selected: Attachment[] = []
      for (const file of filesToAdd) {
        if (file.size === 0) throw new Error('Empty files cannot be attached.')
        if (allowedImages.includes(file.type)) {
          if (file.size > maxImageBytes) throw new Error('Each image must be 4 MB or smaller.')
          const bitmap = await createImageBitmap(file)
          const hasEnoughPixels = bitmap.width * bitmap.height >= 512
          bitmap.close()
          if (!hasEnoughPixels) throw new Error('Images must contain at least 512 pixels to be analyzed.')
          selected.push({ kind: 'image', name: file.name, mimeType: file.type, dataUrl: await readDataUrl(file) })
          continue
        }
        if (!['application/pdf', 'text/plain', 'text/csv', 'application/json', 'text/markdown', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(file.type)) {
          throw new Error('Use a PDF, DOCX, TXT, CSV, JSON, Markdown, JPEG, PNG, or WebP file.')
        }
        if (file.size > maxDocumentBytes) throw new Error('Each document must be 10 MB or smaller.')
        const form = new FormData()
        form.append('file', file)
        const response = await fetch('/api/upload', { method: 'POST', body: form })
        const result = await response.json() as { fileId?: string; message?: string }
        if (!response.ok) throw new Error(result.message || 'The document could not be uploaded.')
        if (typeof result.fileId !== 'string') throw new Error('The provider returned an invalid file reference.')
        selected.push({ kind: 'file', name: file.name, mimeType: file.type, fileId: result.fileId })
      }
      setAttachments((current) => [...current, ...selected])
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'The attachment could not be added.')
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const send = async (prompt = input, pending = attachments, baseMessages = messages) => {
    const text = prompt.trim()
    if ((!text && pending.length === 0) || loading || uploading || !activeChatId) return
    const userMessage: Message = {
      role: 'user',
      content: text || 'Please analyze the attached file.',
      attachments: pending.map((attachment) => ({ ...attachment })),
    }
    const next = [...baseMessages, userMessage]
    followOutputRef.current = true
    updateMessages(() => [...next, { role: 'assistant', content: '' }])
    setInput('')
    setAttachments([])
    setLoading(true)
    setNotice('')
    setToolStatus('')
    const controller = new AbortController()
    abortRef.current = controller

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: getApiMessages(next).slice(-20) }),
        signal: controller.signal,
      })
      if (!response.ok) {
        const data = await response.json()
        setNotice(data.message || data.error || 'The AI service is unavailable.')
        updateMessages((current) => current.slice(0, -1))
        return
      }
      if (!response.body) throw new Error('No response stream')
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      let streamFailed = false
      const addCitation = (citation: Citation) => updateMessages((current) => {
        const copy = [...current]
        const last = copy[copy.length - 1]
        if (last?.role === 'assistant' && !last.citations?.some((item) => item.url === citation.url)) {
          copy[copy.length - 1] = { ...last, citations: [...(last.citations || []), citation] }
        }
        return copy
      })
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n')
        const chunks = buffer.split('\n\n')
        buffer = chunks.pop() || ''
        for (const chunk of chunks) {
          const line = chunk.split('\n').find((item) => item.startsWith('data:'))
          if (!line) continue
          const data = line.slice(5).trim()
          if (!data || data === '[DONE]') continue
          try {
            const event = JSON.parse(data) as {
              type?: string
              delta?: string
              item?: { type?: string }
              annotation?: unknown
              response?: { output?: Array<{ content?: Array<{ annotations?: unknown[] }> }> }
            }
            if (event.type === 'response.output_text.delta' && typeof event.delta === 'string') {
              updateMessages((current) => {
                const copy = [...current]
                const last = copy[copy.length - 1]
                if (last?.role === 'assistant') copy[copy.length - 1] = { ...last, content: last.content + event.delta }
                return copy
              })
            } else if (event.type === 'response.output_item.added') {
              const type = event.item?.type
              if (type === 'web_search_call') setToolStatus('Searching the web…')
              if (type === 'code_interpreter_call') setToolStatus('Analyzing with code…')
            } else if (event.type === 'response.output_text.annotation.added') {
              const citation = citationFrom(event)
              if (citation) addCitation(citation)
            } else if (event.type === 'response.completed') {
              setToolStatus('')
              for (const item of event.response?.output || []) {
                for (const part of item.content || []) {
                  for (const annotation of part.annotations || []) {
                    const citation = citationFrom(annotation)
                    if (citation) addCitation(citation)
                  }
                }
              }
            } else if (event.type === 'response.failed' || event.type === 'error') {
              streamFailed = true
              setNotice('The AI service could not complete this request. Please try again.')
            }
          } catch {
            continue
          }
        }
      }
      if (streamFailed) updateMessages((current) => current[current.length - 1]?.content ? current : current.slice(0, -1))
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setNotice('Connection error. Please try again.')
      updateMessages((current) => current[current.length - 1]?.content ? current : current.slice(0, -1))
    } finally {
      setLoading(false)
      setToolStatus('')
      abortRef.current = null
    }
  }

  const stop = () => abortRef.current?.abort()
  const clear = () => {
    stop()
    updateMessages(() => [])
    setAttachments([])
    setNotice('')
  }
  const regenerate = () => {
    let lastUserIndex = messages.length - 1
    while (lastUserIndex >= 0 && messages[lastUserIndex].role !== 'user') lastUserIndex -= 1
    if (lastUserIndex < 0) return
    const previous = messages[lastUserIndex]
    void send(previous.content, previous.attachments || [], messages.slice(0, lastUserIndex))
  }

  return (
    <section id="chat" className={fullScreen ? 'chat-full' : 'chat-shell'}>
      <div className="chat-window">
        <header className="chat-head">
          <div className="brand-mark">P</div>
          <div><strong>PeterPan Travel Assistant</strong><span><i /> Online · xAI</span></div>
          <div className="chat-actions">
            <button aria-label="New conversation" onClick={newChat}><Plus size={16}/></button>
            <button aria-label="Chat history" aria-expanded={historyOpen} onClick={() => setHistoryOpen(!historyOpen)}><History size={16}/></button>
            <button aria-label="Expand chat" onClick={() => setFullScreen(!fullScreen)}><Expand size={16}/></button>
            <button aria-label="Clear conversation" onClick={clear}><Trash2 size={16}/></button>
          </div>
        </header>
        {historyOpen && (
          <aside className="chat-history-panel" aria-label="Conversation history">
            <div className="chat-history-title"><strong>Recent conversations</strong><button aria-label="Close history" onClick={() => setHistoryOpen(false)}><X size={15}/></button></div>
            {chats.map((chat) => (
              <button className={`chat-history-item${chat.id === activeChatId ? ' active' : ''}`} key={chat.id} onClick={() => { stop(); setActiveChatId(chat.id); setHistoryOpen(false) }}>
                <span>{chat.title}</span><small>{chat.messages.length ? `${Math.ceil(chat.messages.length / 2)} messages` : 'Empty chat'}</small>
              </button>
            ))}
          </aside>
        )}
        <div
          className="chat-messages"
          ref={messagesRef}
          aria-live="polite"
          onScroll={(event) => {
            const element = event.currentTarget
            followOutputRef.current = element.scrollHeight - element.scrollTop - element.clientHeight < 140
          }}
        >
          {messages.length === 0 && (
            <div className="chat-empty">
              <div className="orb"><span /></div>
              <h3>How can I help?</h3>
              <p>Ask a question, share an image or document, or explore an idea.</p>
              <div className="starters">
                {starters.map((item) => <button key={item} onClick={() => send(item)}>{item}</button>)}
              </div>
            </div>
          )}
          {messages.map((message, index) => (
            <article className={`message ${message.role}`} key={`${activeChatId}-${index}`}>
              {message.attachments?.length ? (
                <div className="message-attachments">
                  {message.attachments.map((attachment, attachmentIndex) => (
                    <span className="attachment-chip" key={`${attachment.name}-${attachmentIndex}`}>
                      {attachment.kind === 'image' ? <Image size={13}/> : <FileText size={13}/>}
                      {attachment.name}
                    </span>
                  ))}
                </div>
              ) : null}
              <MarkdownMessage content={message.content}/>
              {message.role === 'assistant' && message.content && (
                <>
                  {message.citations?.length ? (
                    <div className="message-sources">
                      <strong>Sources</strong>
                      {message.citations.map((citation) => <a key={citation.url} href={citation.url} target="_blank" rel="noreferrer">{citation.title || citation.url}</a>)}
                    </div>
                  ) : null}
                  <div className="message-tools">
                    <button onClick={() => navigator.clipboard.writeText(message.content)}><Copy size={13}/> Copy</button>
                    {index === messages.length - 1 && <button onClick={regenerate} disabled={loading}><RotateCcw size={13}/> Regenerate</button>}
                  </div>
                </>
              )}
            </article>
          ))}
          {loading && <div className="typing" role="status">{toolStatus ? <span>{toolStatus}</span> : <><i/><i/><i/></>}</div>}
          {notice && <div className="chat-notice" role="alert">{notice}</div>}
        </div>
        <div className="chat-composer">
          <input
            ref={fileInputRef}
            className="chat-file-input"
            type="file"
            multiple
            accept=".pdf,.docx,.txt,.csv,.json,.md,.jpg,.jpeg,.png,.webp"
            aria-label="Attach images or documents"
            onChange={(event) => void selectFiles(event.target.files)}
          />
          <button className="attach-button" aria-label="Attach image or document" onClick={() => fileInputRef.current?.click()} disabled={loading || uploading}><Paperclip size={17}/></button>
          <div className="composer-fields">
            {attachments.length > 0 && (
              <div className="pending-attachments">
                {attachments.map((attachment, index) => (
                  <span className="attachment-chip" key={`${attachment.name}-${index}`}>
                    {attachment.kind === 'image' ? <Image size={13}/> : <FileText size={13}/>}
                    {attachment.name}
                    <button aria-label={`Remove ${attachment.name}`} onClick={() => setAttachments((current) => current.filter((_, itemIndex) => itemIndex !== index))}><X size={13}/></button>
                  </span>
                ))}
              </div>
            )}
            <textarea
              aria-label="Message"
              rows={1}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault()
                  void send()
                }
              }}
              placeholder={uploading ? 'Uploading attachment…' : 'Ask about planning a Thailand trip...'}
            />
          </div>
          {loading
            ? <button className="send stop" aria-label="Stop generation" onClick={stop}><Square size={15}/></button>
            : <button className="send" aria-label="Send message" onClick={() => void send()} disabled={(!input.trim() && attachments.length === 0) || uploading}><Send size={17}/></button>}
        </div>
        <p className="chat-disclaimer">Web search and code analysis run when useful. Uploaded documents expire after 24 hours.</p>
      </div>
    </section>
  )
}
