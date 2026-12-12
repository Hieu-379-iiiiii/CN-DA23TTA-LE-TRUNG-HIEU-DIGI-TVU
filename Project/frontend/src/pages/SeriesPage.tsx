import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { apiRequest } from '../api'
import type { Post, Series, SeriesPost } from '../types/database'
import './SeriesPage.css'

export default function SeriesPage() {
  const { seriesId } = useParams()
  const navigate = useNavigate()
  const [series, setSeries] = useState<Series | null>(null)
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!seriesId) return

    setLoading(true)
    Promise.all([
      apiRequest<{ data: Series }>(`/api/series/${seriesId}`),
      apiRequest<{ data: SeriesPost[] }>('/api/series-posts?limit=100'),
      apiRequest<{ data: Post[] }>('/api/posts?limit=100'),
    ]).then(([seriesResponse, relationResponse, postResponse]) => {
      setSeries(seriesResponse.data)

      const relations = relationResponse.data
        .filter(item => item.seriesId === seriesResponse.data.id)
        .sort((a, b) => a.stepNumber - b.stepNumber)

      const orderedPosts = relations
        .map(item => postResponse.data.find(post => post.id === item.postId))
        .filter((post): post is Post => Boolean(post))

      setPosts(orderedPosts)
    }).catch(err => setError(err instanceof Error ? err.message : 'Không thể tải chuỗi bài học'))
      .finally(() => setLoading(false))
  }, [seriesId])

  if (loading) return <section className="detail-state"><h1>Đang tải chuỗi bài học...</h1></section>

  if (error || !series) {
    return (
      <section className="detail-state">
        <h1>{error || 'Không tìm thấy chuỗi bài học'}</h1>
        <button type="button" onClick={() => navigate(-1)}>← Quay lại</button>
      </section>
    )
  }

  return (
    <article className="series-detail">
      <button type="button" className="detail-back" onClick={() => navigate(-1)}>← Quay lại</button>

      <section className="series-hero">
        {series.imageUrl && <img className="series-cover" src={series.imageUrl} alt={series.title} />}
        <header className="series-hero-header">
          <span className="eyebrow">Chuỗi bài học</span>
          <h1>{series.title}</h1>
          {series.description && <p>{series.description}</p>}
          <div className="series-meta"><span>{posts.length} bài viết</span></div>
        </header>
      </section>

      <section className="panel series-content-panel">
        <div className="panel-heading">
          <div>
            <h2>Nội dung chuỗi</h2>
            <p>Chọn bài viết để bắt đầu đọc</p>
          </div>
        </div>

        <div className="series-post-list">
          {posts.length === 0 ? (
            <p className="series-empty">Chuỗi bài học này chưa có bài viết.</p>
          ) : posts.map((post, index) => (
            <button
              type="button"
              key={post.id}
              onClick={() => navigate(`/post/${post.slug}?context=${series.slug}`)}
            >
              <span className="series-step-number">{index + 1}</span>
              <div className="series-post-copy">
                <strong>{post.title}</strong>
                <p>Bài {index + 1} · Đọc bài viết</p>
              </div>
              <b aria-hidden="true">→</b>
            </button>
          ))}
        </div>
      </section>
    </article>
  )
}
