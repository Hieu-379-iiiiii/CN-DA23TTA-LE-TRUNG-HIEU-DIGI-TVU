import { useRef, useState } from 'react'
import { apiUpload } from '../api'
import './ImageUploader.css'

interface ImageUploaderProps {
  label?: string
  value?: string
  onChange: (url: string) => void
  compact?: boolean
}

const MAX_SIZE = 25 * 1024 * 1024
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']

export default function ImageUploader({ label = 'Hình ảnh', value, onChange, compact = false }: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState(value || '')
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)

  const selectFile = async (file?: File) => {
    if (!file) return
    setError('')

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError('Chỉ hỗ trợ JPG, PNG, WEBP hoặc SVG.')
      return
    }
    if (file.size > MAX_SIZE) {
      setError('Hình ảnh phải nhỏ hơn hoặc bằng 25 MB.')
      return
    }

    const objectUrl = URL.createObjectURL(file)
    setPreview(objectUrl)
    setUploading(true)
    try {
      const response = await apiUpload<{ data: { url: string } }>('/api/uploads/image', file)
      onChange(response.data.url)
      setPreview(response.data.url)
      URL.revokeObjectURL(objectUrl)
    } catch (uploadError) {
      URL.revokeObjectURL(objectUrl)
      setPreview(value || '')
      setError(uploadError instanceof Error ? uploadError.message : 'Tải ảnh thất bại')
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div className={`image-uploader${compact ? ' compact' : ''}`}>
      <span className="image-uploader-label">{label}</span>
      <button
        type="button"
        className="image-uploader-drop"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
      >
        {preview ? <img src={preview} alt="Ảnh đã chọn" /> : <span>{uploading ? 'Đang tải...' : 'Chọn hình ảnh'}</span>}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/svg+xml,.jpg,.jpeg,.png,.webp,.svg"
        onChange={event => void selectFile(event.target.files?.[0])}
        hidden
      />
      <small>JPG, PNG, WEBP, SVG · tối đa 25 MB</small>
      {error && <p className="image-uploader-error">{error}</p>}
    </div>
  )
}
