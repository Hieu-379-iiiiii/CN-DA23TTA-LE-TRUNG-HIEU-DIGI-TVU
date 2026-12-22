import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { apiRequest } from '../api'
import type { Post } from '../types/database'
import { sanitizePostHtml } from '../html'
import './PostPage.css'

export default function PostPage() {
  const { postId } = useParams()
  const navigate = useNavigate()
  const [post, setPost] = useState<Post | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!postId) return

    let cancelled = false

    Promise.resolve().then(() => {
      if (cancelled) return
      setPost(null)
      setLoading(true)
      setError('')
    })

    apiRequest<{ data: Post }>(`/api/posts/${postId}`)
      .then(response => {
        if (!cancelled) setPost(response.data)
      })
      .catch(loadError => {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : 'Không thể tải bài viết')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [postId])

  async function completeAndNext() {
    if (!post?.courseContext || submitting) return
    setSubmitting(true)
    setError('')
    try {
      const response = await apiRequest<{
        data: { nextItem?: { stepType: 'post' | 'test'; postId?: string; testId?: string } | null }
      }>(`/api/courses/${post.courseContext.courseId}/items/${post.courseContext.stepId}/complete`, {
        method: 'POST',
        body: '{}',
      })
      const next = response.data.nextItem
      if (!next) {
        navigate(`/course/${post.courseContext.courseId}`)
        return
      }
      if (next.stepType === 'post' && next.postId) navigate(`/post/${next.postId}`)
      else if (next.stepType === 'test' && next.testId)
        navigate(`/test/${next.testId}?courseId=${post.courseContext.courseId}`)
    } catch (completeError) {
      setError(
        completeError instanceof Error ? completeError.message : 'Không thể hoàn thành bài học'
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="post-detail post-loading" aria-busy="true" aria-label="Đang tải bài viết">
        <div className="skeleton skeleton-back" />
        <div className="skeleton skeleton-title" />
        <div className="skeleton skeleton-meta" />
        <div className="skeleton skeleton-cover" />
        <div className="skeleton skeleton-line" />
        <div className="skeleton skeleton-line" />
        <div className="skeleton skeleton-line short" />
      </div>
    )
  }

  if (error || !post) {
    return (
      <section className="post-state">
        <div className="post-state-icon" aria-hidden="true">📄</div>
        <h1>Không tìm thấy bài viết</h1>
        {error && <p>{error}</p>}
        <button type="button" className="post-state-btn" onClick={() => navigate('/')}>
          ← Về trang chủ
        </button>
      </section>
    )
  }

  return (
    <article className="post-detail">
      <div className="post-topbar">
        <button type="button" className="post-back" onClick={() => navigate(-1)}>
          <span aria-hidden="true">←</span> Quay lại
        </button>
        {post.courseContext && (
          <span className="post-course-badge">{post.courseContext.courseTitle}</span>
        )}
      </div>

      <header className="post-detail-header">
        <h1>{post.title}</h1>
        {post.createdAt && (
          <div className="post-meta">
            <time dateTime={post.createdAt}>
              {new Date(post.createdAt).toLocaleDateString('vi-VN', {
                day: '2-digit',
                month: 'long',
                year: 'numeric',
              })}
            </time>
          </div>
        )}
      </header>

      {post.imageUrl && (
        <figure className="post-cover-wrapper">
          <img className="post-cover" src={post.imageUrl} alt={post.title} />
        </figure>
      )}

      <div className="post-content">
        <div
          className="post-content-html"
          dangerouslySetInnerHTML={{ __html: sanitizePostHtml(post.content) }}
        />
      </div>

      {post.courseContext && (
        <footer className="post-course-context">
          <div className="post-course-info">
            <span className="post-course-label">Khóa học</span>
            <strong>{post.courseContext.courseTitle}</strong>
          </div>
          <button
            type="button"
            className="post-complete-btn"
            onClick={completeAndNext}
            disabled={submitting}
          >
            {submitting
              ? 'Đang xử lý...'
              : post.courseContext.nextItem
                ? 'Hoàn thành và tiếp theo →'
                : 'Hoàn thành bài học ✓'}
          </button>
        </footer>
      )}
    </article>
  )
}