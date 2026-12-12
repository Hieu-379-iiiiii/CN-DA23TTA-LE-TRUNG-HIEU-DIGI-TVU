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
  const [error, setError] = useState('')

  useEffect(() => {
    if (!postId) return

    setLoading(true)
    setError('')

    apiRequest<{ data: Post }>(`/api/posts/${postId}`)
      .then(response => setPost(response.data))
      .catch(loadError => setError(loadError instanceof Error ? loadError.message : 'Không thể tải bài viết'))
      .finally(() => setLoading(false))
  }, [postId])

  async function completeAndNext() {
    if (!post?.courseContext) return
    try {
      const response = await apiRequest<{data:{nextItem?:{stepType:string;postId?:string;seriesId?:string;testId?:string}|null}}>(`/api/courses/${post.courseContext.courseId}/items/${post.courseContext.stepId}/complete`, { method:'POST', body:'{}' })
      const next=response.data.nextItem
      if (!next) { navigate(`/course/${post.courseContext.courseId}`); return }
      if (next.stepType==='post'&&next.postId) navigate(`/post/${next.postId}`)
      else if (next.stepType==='series'&&next.seriesId) navigate(`/series/${next.seriesId}`)
      else if (next.stepType==='test'&&next.testId) navigate(`/test/${next.testId}?courseId=${post.courseContext.courseId}`)
    } catch (completeError) { setError(completeError instanceof Error?completeError.message:'Không thể hoàn thành bài học') }
  }

  if (loading) return <p className="post-loading">Đang tải bài viết...</p>
  if (error || !post) return (
    <section className="post-state">
      <h1>Không tìm thấy bài viết</h1>
      <p>{error}</p>
      <button type="button" onClick={() => navigate('/')}>← Về trang chủ</button>
    </section>
  )

  return (
    <article className="post-detail">
      <button type="button" className="post-back" onClick={() => navigate(-1)}>← Quay lại</button>

      {post.imageUrl && <img className="post-cover" src={post.imageUrl} alt={post.title} />}

      <header className="post-detail-header">
        <span className="eyebrow">Bài viết</span>
        <h1>{post.title}</h1>
        {post.createdAt && <time>{new Date(post.createdAt).toLocaleDateString('vi-VN')}</time>}
      </header>

      <div className="post-content">
        <div className="post-content-html" dangerouslySetInnerHTML={{ __html: sanitizePostHtml(post.content) }} />
      </div>

      {post.courseContext && (
        <div className="post-course-context">
          <span>Khóa học: {post.courseContext.courseTitle}</span>
          <button type="button" onClick={completeAndNext}>
            {post.courseContext.nextItem ? 'Hoàn thành và tiếp theo' : 'Hoàn thành bài học'}
          </button>
        </div>
      )}
    </article>
  )
}
