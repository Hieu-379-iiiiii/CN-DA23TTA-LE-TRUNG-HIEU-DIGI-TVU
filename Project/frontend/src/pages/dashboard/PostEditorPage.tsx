import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { Editor } from '@tinymce/tinymce-react'
import { apiRequest } from '../../api'
import ImageUploader from '../../components/ImageUploader'
import type { Post, User } from '../../types/database'
import './PostEditorPage.css'

const placeholder = '/images/post_placeholder.jpg'

type TagOption = { id: string; name: string; slug: string }

export default function PostEditorPage() {
  const { postId } = useParams()
  const navigate = useNavigate()
  const isNew = !postId || postId === 'new'

  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [checking, setChecking] = useState(true)
  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [imageUrl, setImageUrl] = useState(placeholder)
  const [availableTags, setAvailableTags] = useState<TagOption[]>([])
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState('')

  useEffect(() => {
    apiRequest<{ data: User }>('/api/users/me')
      .then(({ data }) => setCurrentUser(data))
      .catch(() => setCurrentUser(null))
      .finally(() => setChecking(false))
    apiRequest<{ data: TagOption[] }>('/api/tags?limit=100')
      .then(({ data }) => setAvailableTags(data))
      .catch(() => setAvailableTags([]))
  }, [])

  useEffect(() => {
    if (isNew) return
    apiRequest<{ data: Post }>(`/api/posts/${postId}`)
      .then(({ data }) => {
        setTitle(data.title || '')
        setContent(data.content || '')
        setImageUrl(data.imageUrl || placeholder)
        setSelectedTags((data.tags || []).map(tag => tag.name).slice(0, 10))
      })
      .catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : 'Không thể tải bài viết'))
      .finally(() => setLoading(false))
  }, [isNew, postId])

  if (checking) return <div className="post-editor-loading">Đang kiểm tra quyền truy cập...</div>
  if (!currentUser || currentUser.role !== 'admin') return <Navigate to="/" replace />

  function addTag(name: string) {
    const cleanName = name.trim()
    if (!cleanName || selectedTags.length >= 10) return
    setSelectedTags(current => current.some(tag => tag.toLowerCase() === cleanName.toLowerCase())
      ? current
      : [...current, cleanName.slice(0, 50)])
    setTagInput('')
  }

  async function savePost(event: FormEvent) {
    event.preventDefault()
    if (!title.trim() || !content.trim()) {
      setError('Vui lòng nhập tiêu đề và nội dung.')
      return
    }

    setSaving(true)
    setError('')
    const authorId = currentUser?.id
    if (!authorId) {
      setSaving(false)
      setError('Không xác định được tài khoản quản trị.')
      return
    }
    const payload = {
      title: title.trim(),
      content,
      imageUrl,
      authorId,
      tagNames: selectedTags,
    }

    try {
      if (isNew) {
        await apiRequest('/api/posts', { method: 'POST', body: JSON.stringify(payload) })
      } else {
        await apiRequest(`/api/posts/${postId}`, { method: 'PUT', body: JSON.stringify(payload) })
      }
      navigate('/dashboard?entity=posts')
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Không thể lưu bài viết')
    } finally {
      setSaving(false)
    }
  }

  const query = tagInput.trim().toLowerCase()
  const recommendations = availableTags
    .filter(tag => !selectedTags.some(selected => selected.toLowerCase() === tag.name.toLowerCase()))
    .filter(tag => !query || tag.name.toLowerCase().includes(query))
    .slice(0, 6)

  const tinyMceApiKey = import.meta.env.VITE_TINYMCE_API_KEY || 'no-api-key'

  return (
    <div className="post-editor-page">
      <aside className="post-editor-sidebar">
        <button type="button" onClick={() => navigate('/dashboard?entity=posts')} className="post-editor-back">← Quay lại CMS</button>
      </aside>

      <main className="post-editor-main">
        <header className="post-editor-header">
          <div><span>NỘI DUNG CMS</span><h1>{isNew ? 'Viết bài mới' : 'Chỉnh sửa bài viết'}</h1></div>
        </header>

        {loading ? <p className="post-editor-loading">Đang tải bài viết...</p> : (
          <form className="post-editor-form" onSubmit={savePost}>
            {error && <p className="post-editor-error">{error}</p>}

            <section className="post-editor-section post-editor-basics">
              <label className="post-editor-title">Tiêu đề bài viết
                <input value={title} onChange={event => setTitle(event.target.value)} placeholder="Nhập tiêu đề" required />
              </label>
              <div className="post-editor-tags">
                <label htmlFor="post-tag-input">Thẻ bài viết</label>
                <div className="post-tag-selected">
                  {selectedTags.map(tag => (
                    <button type="button" key={tag} onClick={() => setSelectedTags(current => current.filter(item => item !== tag))}>{tag} ×</button>
                  ))}
                </div>
                <input
                  id="post-tag-input"
                  value={tagInput}
                  onChange={event => setTagInput(event.target.value)}
                  onKeyDown={event => {
                    if (event.key === 'Enter' || event.key === ',') {
                      event.preventDefault()
                      addTag(tagInput)
                    }
                  }}
                  placeholder="Nhập hoặc chọn thẻ"
                />
                {recommendations.length > 0 && (
                  <div className="post-tag-recommendations">
                    {recommendations.map(tag => <button type="button" key={tag.id} onClick={() => addTag(tag.name)}>+ {tag.name}</button>)}
                  </div>
                )}
                {tagInput.trim() && !recommendations.some(tag => tag.name.toLowerCase() === tagInput.trim().toLowerCase()) && (
                  <button type="button" className="post-tag-create-preview" onClick={() => addTag(tagInput)}>Thêm “{tagInput.trim()}”</button>
                )}
              </div>
              <div className="post-editor-cover">
                <ImageUploader label="Ảnh đại diện bài viết" value={imageUrl} onChange={setImageUrl} />
              </div>
            </section>

            <section className="post-editor-section">
              <div className="post-editor-section-heading"><div><span>NỘI dung</span><h2>Bài viết</h2></div></div>
              <Editor
                apiKey={tinyMceApiKey}
                value={content}
                onEditorChange={setContent}
                init={{
                  height: 520,
                  menubar: 'file edit view insert format tools table help',
                  plugins: 'advlist anchor autolink charmap codesample emoticons fullscreen help image link lists media preview searchreplace table visualblocks wordcount',
                  toolbar: 'undo redo | blocks fontsize | bold italic underline forecolor backcolor | alignleft aligncenter alignright alignjustify | bullist numlist outdent indent | link image media table | removeformat fullscreen',
                  content_style: 'body { font-family: Inter, Arial, sans-serif; font-size: 16px; line-height: 1.65; }',
                  promotion: false,
                  branding: false,
                }}
              />
            </section>

            <div className="post-editor-actions">
              <button type="button" className="post-editor-cancel" onClick={() => navigate('/dashboard?entity=posts')}>Hủy</button>
              <button type="submit" className="post-editor-save" disabled={saving}>{saving ? 'Đang lưu...' : isNew ? 'Xuất bản bài viết' : 'Lưu thay đổi'}</button>
            </div>
          </form>
        )}
      </main>
    </div>
  )
}
