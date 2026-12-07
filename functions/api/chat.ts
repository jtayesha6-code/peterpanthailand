interface Env {
  XAI_API_KEY?: string
  XAI_BASE_URL?: string
  XAI_MODEL?: string
}

interface ChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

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

  const messages = Array.isArray(body.messages) ? body.messages : []
  if (messages.length === 0 || messages.length > 30) {
    return Response.json({ error: 'Messages must contain between 1 and 30 items' }, { status: 400, headers: corsHeaders })
  }
  if (messages.some((message) => !['user', 'assistant', 'system'].includes(message.role) || typeof message.content !== 'string')) {
    return Response.json({ error: 'Invalid message format' }, { status: 400, headers: corsHeaders })
  }
  if (messages.some((message) => message.content.length > 8000)) {
    return Response.json({ error: 'A message exceeds the 8000-character limit' }, { status: 413, headers: corsHeaders })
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
    : 'You are PeterPan AI, a helpful multilingual assistant for PETERPAN INTERNATIONAL CO., LTD.'

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 45000)

  try {
    const upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages: [{ role: 'system', content: systemPrompt }, ...messages.slice(-20)],
        stream: true,
        temperature: 0.7,
        max_tokens: 1600,
      }),
      signal: controller.signal,
    })

    if (!upstream.ok) {
      await upstream.text()
      return Response.json({ error: 'AI service unavailable', message: 'The AI provider could not complete the request.' }, { status: 502, headers: corsHeaders })
    }
    if (!upstream.body) {
      return Response.json({ error: 'AI service returned an empty stream' }, { status: 502, headers: corsHeaders })
    }

    return new Response(upstream.body, {
      headers: {
        ...corsHeaders,
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'X-Accel-Buffering': 'no',
      },
    })
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return Response.json({ error: 'Request timeout', message: 'The AI service did not respond in time.' }, { status: 504, headers: corsHeaders })
    }
    return Response.json({ error: 'AI request failed', message: 'Unable to reach the AI provider.' }, { status: 502, headers: corsHeaders })
  } finally {
    clearTimeout(timeout)
  }
}
