import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { apiRequest } from '../api'
import type { Post } from '../types/database'
import './PostPage.css'

export default function PostPage() {
  const { postId } = useParams()
  const navigate = useNavigate()
  const [post, setPost] = useState<Post | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!postId) return

    apiRequest<{ data: Post }>(`/api/posts/${postId}`)
      .then(response => setPost(response.data))
      .catch(err => setError(err instanceof Error ? err.message : 'Không thể tải bài viết'))
      .finally(() => setLoading(false))
  }, [postId])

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
        {post.content.split(/\n{2,}/).map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </div>

      {post.videoUrl && (
        <a className="post-video-link" href={post.videoUrl} target="_blank" rel="noreferrer">Xem video liên quan →</a>
      )}
    </article>
  )
}
