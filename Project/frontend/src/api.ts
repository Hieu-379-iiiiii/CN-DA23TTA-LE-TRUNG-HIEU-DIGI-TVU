const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '')

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('auth_token')
  const headers = new Headers(options.headers)
  headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const response = await fetch(`${API_URL}${path}`, { ...options, headers })
  const body = await response.json().catch(() => ({ success: false, message: 'Invalid server response' }))
  if (!response.ok) throw new Error(body.message || 'Request failed')
  return body
}

export async function apiUpload<T>(path: string, file: File): Promise<T> {
  const token = localStorage.getItem('auth_token')
  const form = new FormData()
  form.append('image', file)

  const headers = new Headers()
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const response = await fetch(`${API_URL}${path}`, { method: 'POST', headers, body: form })
  const body = await response.json().catch(() => ({ success: false, message: 'Invalid server response' }))
  if (!response.ok) throw new Error(body.message || 'Upload failed')
  return body
}
