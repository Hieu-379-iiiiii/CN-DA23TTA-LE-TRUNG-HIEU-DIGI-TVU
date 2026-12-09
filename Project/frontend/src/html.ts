import DOMPurify from 'dompurify'

export function sanitizePostHtml(html: string): string {
  return DOMPurify.sanitize(html ?? '', {
    USE_PROFILES: { html: true },
  })
}

export function postTextPreview(html: string, maxLength = 220): string {
  const container = document.createElement('div')
  container.innerHTML = sanitizePostHtml(html)
  const text = (container.textContent || '').replace(/\s+/g, ' ').trim()
  return text.length > maxLength ? `${text.slice(0, maxLength).trim()}…` : text
}
