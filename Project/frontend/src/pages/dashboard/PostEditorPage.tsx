import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { Editor } from '@tinymce/tinymce-react'
import { apiRequest } from '../../api'
import ImageUploader from '../../components/ImageUploader'
import type { Post, User } from '../../types/database'
import './PostEditorPage.css'

const placeholder = '/images/post_placeholder.jpg'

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
  const [slug, setSlug] = useState('')
  const [content, setContent] = useState('')
  const [imageUrl, setImageUrl] = useState(placeholder)
  const [videoUrl, setVideoUrl] = useState('')

  useEffect(() => {
    apiRequest<{ data: User }>('/api/users/me')
      .then(({ data }) => setCurrentUser(data))
      .catch(() => setCurrentUser(null))
      .finally(() => setChecking(false))
  }, [])

  useEffect(() => {
    if (isNew) return
    apiRequest<{ data: Post }>(`/api/posts/${postId}`)
      .then(({ data }) => {
        setTitle(data.title || '')
        setSlug(data.slug || '')
        setContent(data.content || '')
        setImageUrl(data.imageUrl || placeholder)
        setVideoUrl(data.videoUrl || '')
      })
      .catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : 'Không thể tải bài viết'))
      .finally(() => setLoading(false))
  }, [isNew, postId])

  if (checking) return <div className="post-editor-loading">Đang kiểm tra quyền truy cập...</div>
  if (!currentUser || currentUser.role !== 'admin') return <Navigate to="/" replace />

  function updateTitle(value: string) {
    setTitle(value)
    if (!slug || isNew) {
      setSlug(value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/đ/g, 'd')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, ''))
    }
  }

  async function savePost(event: FormEvent) {
    event.preventDefault()
    if (!title.trim() || !slug.trim() || !content.trim()) {
      setError('Vui lòng nhập tiêu đề, slug và nội dung.')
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
      slug: slug.trim(),
      content,
      imageUrl,
      videoUrl: videoUrl.trim() || undefined,
      authorId,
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

  const tinyMceApiKey = import.meta.env.VITE_TINYMCE_API_KEY || 'no-api-key'

  return (
    <div className="post-editor-page">
      <aside className="post-editor-sidebar">
        <button type="button" onClick={() => navigate('/dashboard?entity=posts')} className="post-editor-back">← Quay lại CMS</button>
        <div className="post-editor-status">
          <span>Trạng thái</span>
          <strong>{isNew ? 'Bản nháp mới' : 'Chỉnh sửa bài viết'}</strong>
        </div>
      </aside>

      <main className="post-editor-main">
        <header className="post-editor-header">
          <div><span>NỘI DUNG CMS</span><h1>{isNew ? 'Viết bài mới' : 'Chỉnh sửa bài viết'}</h1></div>
          <div className="post-editor-avatar">{currentUser.name?.slice(0, 2).toUpperCase() || 'AD'}</div>
        </header>

        {loading ? <p className="post-editor-loading">Đang tải bài viết...</p> : (
          <form className="post-editor-form" onSubmit={savePost}>
            {error && <p className="post-editor-error">{error}</p>}

            <section className="post-editor-section post-editor-basics">
              <label>Tiêu đề bài viết
                <input value={title} onChange={event => updateTitle(event.target.value)} placeholder="Nhập tiêu đề" required />
              </label>
              <label>Slug
                <input value={slug} onChange={event => setSlug(event.target.value)} placeholder="duong-dan-bai-viet" required />
              </label>
              <label>Video URL <span>(không bắt buộc)</span>
                <input value={videoUrl} onChange={event => setVideoUrl(event.target.value)} placeholder="https://..." />
              </label>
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
