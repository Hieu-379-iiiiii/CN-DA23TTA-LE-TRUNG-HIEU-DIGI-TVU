import { useEffect, useRef } from 'react'
import { sanitizePostHtml } from '../html'
import './RichTextEditor.css'

interface RichTextEditorProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  label?: string
}

export default function RichTextEditor({ value, onChange, placeholder, label }: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const safe = sanitizePostHtml(value)
    if (editorRef.current && editorRef.current.innerHTML !== safe) {
      editorRef.current.innerHTML = safe
    }
  }, [value])

  function format(command: 'bold' | 'italic' | 'underline' | 'formatBlock', valueArg?: string) {
    editorRef.current?.focus()
    document.execCommand(command, false, valueArg)
    if (editorRef.current) onChange(sanitizePostHtml(editorRef.current.innerHTML))
  }

  return (
    <div className="rich-editor">
      {label && <span className="rich-editor-label">{label}</span>}
      <div className="rich-editor-toolbar" aria-label="Formatting toolbar">
        <button type="button" onMouseDown={event => event.preventDefault()} onClick={() => format('bold')}><b>B</b></button>
        <button type="button" onClick={() => format('italic')}><i>I</i></button>
        <button type="button" onClick={() => format('underline')}><u>U</u></button>
        <button type="button" onClick={() => format('formatBlock', 'p')}>P</button>
        <button type="button" onClick={() => format('formatBlock', 'h3')}>H3</button>
      </div>
      <div
        ref={editorRef}
        className="rich-editor-content"
        contentEditable
        suppressContentEditableWarning
        data-placeholder={placeholder}
        onInput={event => onChange(sanitizePostHtml(event.currentTarget.innerHTML))}
        onBlur={event => onChange(sanitizePostHtml(event.currentTarget.innerHTML))}
      />
    </div>
  )
}
