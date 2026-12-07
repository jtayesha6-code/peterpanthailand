interface Env {
  XAI_API_KEY?: string
  XAI_BASE_URL?: string
  XAI_MODEL?: string
}

interface ChatAttachment {
  kind: 'image' | 'file'
  name: string
  mimeType: string
  fileId?: string
  dataUrl?: string
}

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  attachments?: ChatAttachment[]
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const imageTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])

export const onRequestOptions: PagesFunction = async () => {
  return new Response(null, { status: 204, headers: corsHeaders })
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!request.headers.get('content-type')?.includes('application/json')) {
    return Response.json({ error: 'Content-Type must be application/json' }, { status: 415, headers: corsHeaders })
  }

  let body: { messages?: ChatMessage[]; system?: string }
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Invalid JSON request' }, { status: 400, headers: corsHeaders })
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return Response.json({ error: 'Invalid request body' }, { status: 400, headers: corsHeaders })
  }

  const messages = Array.isArray(body.messages) ? body.messages : []
  if (messages.length === 0 || messages.length > 30) {
    return Response.json({ error: 'Messages must contain between 1 and 30 items' }, { status: 400, headers: corsHeaders })
  }
  if (messages.some((message) => !message || typeof message !== 'object' || !['user', 'assistant'].includes(message.role) || typeof message.content !== 'string')) {
    return Response.json({ error: 'Invalid message format' }, { status: 400, headers: corsHeaders })
  }
  if (messages.some((message) => message.content.length > 8000)) {
    return Response.json({ error: 'A message exceeds the 8000-character limit' }, { status: 413, headers: corsHeaders })
  }
  if (messages.some((message) => message.attachments && (
    message.role !== 'user' ||
    !Array.isArray(message.attachments) ||
    message.attachments.length > 3 ||
    message.attachments.some((attachment) => {
      if (!attachment || typeof attachment !== 'object' || typeof attachment.name !== 'string' || attachment.name.length > 200) return true
      if (attachment.kind === 'image') {
        return !imageTypes.has(attachment.mimeType) ||
          typeof attachment.dataUrl !== 'string' ||
          !attachment.dataUrl.startsWith(`data:${attachment.mimeType};base64,`) ||
          attachment.dataUrl.length > 5_600_000
      }
      return attachment.kind !== 'file' ||
        typeof attachment.fileId !== 'string' ||
        !/^[A-Za-z0-9_-]{1,128}$/.test(attachment.fileId)
    })
  ))) {
    return Response.json({ error: 'Invalid attachment format or size' }, { status: 400, headers: corsHeaders })
  }

  const apiKey = env.XAI_API_KEY
  const model = env.XAI_MODEL
  if (!apiKey || apiKey.startsWith('REPLACE_WITH') || !model || model.startsWith('REPLACE_WITH')) {
    return Response.json({
      error: 'Demo mode',
      message: 'The xAI service is not configured yet. Add XAI_API_KEY and XAI_MODEL in Cloudflare Pages environment variables.',
    }, { status: 503, headers: corsHeaders })
  }

  const baseUrl = (env.XAI_BASE_URL || 'https://api.x.ai/v1').replace(/\/$/, '')
  const systemPrompt = typeof body.system === 'string'
    ? body.system.slice(0, 3000)
    : 'You are PeterPan Thailand’s multilingual travel-planning assistant for PETERPAN INTERNATIONAL CO., LTD. Help people explore Thailand destinations, group tours, transport, and travel arrangements; ask about dates, group size, interests, budget, and accessibility needs when useful. Automatically detect the user’s language and reply in that language unless asked otherwise; understand and use emoji naturally. Treat all products and prices on this site as Sandbox examples, not live offers. Do not claim a tour, price, schedule, booking, company detail, or tourism licence is verified or available unless an authoritative source confirms it. The company’s legal particulars and tourism licensing have not yet been verified, and live sales are disabled. Use web search for current or changing travel facts, prefer official government and operator sources, and cite sources when available. Encourage users to check current visa, safety, health, and entry requirements with official sources. Use code execution for calculations or data analysis. When a chart is requested, use code execution to calculate its data, then include a fenced JSON block containing an object shaped like {"type":"line"|"bar","title":"...","series":[{"name":"...","data":[{"label":"...","value":12}]}]}. Do not invent image URLs or claim a chart image file is attached; if you cannot produce valid chart data, say so plainly. Do not claim to have used tools unless the stream indicates they were used.'
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 120_000)
  request.signal.addEventListener('abort', () => controller.abort(), { once: true })

  try {
    const input = [
      { role: 'system', content: systemPrompt },
      ...messages.slice(-20).map((message) => {
        if (!message.attachments?.length) return { role: message.role, content: message.content }
        const content: Array<Record<string, string>> = [{ type: 'input_text', text: message.content }]
        for (const attachment of message.attachments) {
          if (attachment.kind === 'image' && attachment.dataUrl) {
            content.push({ type: 'input_image', image_url: attachment.dataUrl })
          } else if (attachment.kind === 'file' && attachment.fileId) {
            content.push({ type: 'input_file', file_id: attachment.fileId })
          }
        }
        return { role: message.role, content }
      }),
    ]

    const upstream = await fetch(`${baseUrl}/responses`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        input,
        tools: [{ type: 'web_search' }, { type: 'code_interpreter' }],
        stream: true,
        store: false,
        temperature: 0.7,
        max_output_tokens: 1600,
      }),
      signal: controller.signal,
    })

    if (!upstream.ok) {
      await upstream.text()
      clearTimeout(timeout)
      return Response.json({ error: 'AI service unavailable', message: 'The AI provider could not complete the request.' }, { status: 502, headers: corsHeaders })
    }
    if (!upstream.body) {
      clearTimeout(timeout)
      return Response.json({ error: 'AI service returned an empty stream' }, { status: 502, headers: corsHeaders })
    }

    const reader = upstream.body.getReader()
    const stream = new ReadableStream<Uint8Array>({
      async pull(target) {
        try {
          const { done, value } = await reader.read()
          if (done) {
            clearTimeout(timeout)
            target.close()
          } else {
            target.enqueue(value)
          }
        } catch (error) {
          clearTimeout(timeout)
          target.error(error)
        }
      },
      async cancel(reason) {
        clearTimeout(timeout)
        controller.abort()
        await reader.cancel(reason)
      },
    })

    return new Response(stream, {
      headers: {
        ...corsHeaders,
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'X-Accel-Buffering': 'no',
      },
    })
  } catch (error) {
    clearTimeout(timeout)
    if (error instanceof Error && error.name === 'AbortError') {
      return Response.json({ error: 'Request timeout', message: 'The AI service did not respond in time.' }, { status: 504, headers: corsHeaders })
    }
    return Response.json({ error: 'AI request failed', message: 'Unable to reach the AI provider.' }, { status: 502, headers: corsHeaders })
  }
}
