interface Env {
  XAI_API_KEY?: string
  XAI_BASE_URL?: string
}

const maxFileBytes = 10 * 1024 * 1024
const allowedTypes = new Set([
  'application/pdf',
  'text/plain',
  'text/csv',
  'application/json',
  'text/markdown',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
])

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const apiKey = env.XAI_API_KEY
  if (!apiKey || apiKey.startsWith('REPLACE_WITH')) {
    return Response.json({ error: 'AI service is not configured', message: 'Document uploads are unavailable.' }, { status: 503 })
  }

  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return Response.json({ error: 'Invalid upload', message: 'The selected file could not be read.' }, { status: 400 })
  }

  const file = form.get('file')
  if (!(file instanceof File) || file.size === 0) {
    return Response.json({ error: 'Missing file', message: 'Choose a non-empty document to upload.' }, { status: 400 })
  }
  if (file.size > maxFileBytes) {
    return Response.json({ error: 'File is too large', message: 'Documents must be 10 MB or smaller.' }, { status: 413 })
  }
  if (!allowedTypes.has(file.type)) {
    return Response.json({ error: 'Unsupported file type', message: 'Use a PDF, DOCX, TXT, CSV, JSON, or Markdown document.' }, { status: 415 })
  }

  const upload = new FormData()
  upload.append('expires_after', '86400')
  upload.append('file', file, file.name)
  const baseUrl = (env.XAI_BASE_URL || 'https://api.x.ai/v1').replace(/\/$/, '')

  try {
    const response = await fetch(`${baseUrl}/files`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: upload,
    })
    if (!response.ok) {
      await response.text()
      return Response.json({ error: 'Upload failed', message: 'The AI provider could not process this document.' }, { status: 502 })
    }

    const result = await response.json() as { id?: string }
    if (!result.id) {
      return Response.json({ error: 'Upload failed', message: 'The AI provider returned an invalid file reference.' }, { status: 502 })
    }
    return Response.json({ fileId: result.id })
  } catch {
    return Response.json({ error: 'Upload failed', message: 'Unable to reach the AI provider.' }, { status: 502 })
  }
}
