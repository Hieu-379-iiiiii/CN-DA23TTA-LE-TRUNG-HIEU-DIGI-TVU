import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { apiRequest } from '../api'
import { sanitizePostHtml } from '../html'
import type { Post, Series, SeriesPost } from '../types/database'
import './PostPage.css'

export default function SeriesPostPage() {
  const { seriesId, postId } = useParams()
  const navigate = useNavigate()
  const [post, setPost] = useState<Post | null>(null)
  const [series, setSeries] = useState<Series | null>(null)
  const [seriesPosts, setSeriesPosts] = useState<Post[]>([])
  const [menuOpen, setMenuOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!seriesId || !postId) return

    setLoading(true)
    setError('')

    Promise.all([
      apiRequest<{ data: Post }>(`/api/posts/${postId}`),
      apiRequest<{ data: Series }>(`/api/series/${seriesId}`),
      apiRequest<{ data: SeriesPost[] }>('/api/series-posts?limit=100'),
      apiRequest<{ data: Post[] }>('/api/posts?limit=100'),
    ]).then(([postResponse, seriesResponse, relationResponse, allPostsResponse]) => {
      const currentSeries = seriesResponse.data
      const relations = relationResponse.data
        .filter(item => item.seriesId === currentSeries.id)
        .sort((a, b) => a.stepNumber - b.stepNumber)

      if (!relations.some(item => item.postId === postResponse.data.id)) {
        setError('Bài viết không thuộc chuỗi bài học này.')
        setPost(null)
        setSeries(null)
        setSeriesPosts([])
        return
      }

      const orderedPosts = relations
        .map(item => allPostsResponse.data.find(itemPost => itemPost.id === item.postId))
        .filter((itemPost): itemPost is Post => Boolean(itemPost))

      setPost(postResponse.data)
      setSeries(currentSeries)
      setSeriesPosts(orderedPosts)
    }).catch(loadError => setError(loadError instanceof Error ? loadError.message : 'Không thể tải bài viết'))
      .finally(() => setLoading(false))
  }, [seriesId, postId])

  const openPost = (targetPost: Post) => {
    if (!series) return
    navigate(`/series/${series.slug}/post/${targetPost.slug}`)
  }

  if (loading) return <p className="post-loading">Đang tải bài viết...</p>
  if (error || !post || !series) return (
    <section className="post-state">
      <h1>Không tìm thấy bài viết trong chuỗi</h1>
      <p>{error}</p>
      <button type="button" onClick={() => navigate('/')}>← Về trang chủ</button>
    </section>
  )

  const currentIndex = seriesPosts.findIndex(item => item.id === post.id)
  const previousPost = currentIndex > 0 ? seriesPosts[currentIndex - 1] : undefined
  const nextPost = currentIndex >= 0 ? seriesPosts[currentIndex + 1] : undefined

  return (
    <div className="post-with-series">
      <article className="post-detail">
        <button type="button" className="post-back" onClick={() => navigate(`/series/${series.slug}`)}>← Quay lại chuỗi</button>
        <button type="button" className="series-menu-toggle" onClick={() => setMenuOpen(true)} aria-label="Mở danh sách bài trong chuỗi">
          <span /><span /><span />
        </button>

        {post.imageUrl && <img className="post-cover" src={post.imageUrl} alt={post.title} />}

        <header className="post-detail-header">
          <span className="eyebrow">Trong chuỗi bài học</span>
          <h1>{post.title}</h1>
          {post.createdAt && <time>{new Date(post.createdAt).toLocaleDateString('vi-VN')}</time>}
        </header>

        <div className="post-content">
          <div className="post-content-html" dangerouslySetInnerHTML={{ __html: sanitizePostHtml(post.content) }} />
        </div>

        {(previousPost || nextPost) && (
          <footer className="post-next-footer">
            {previousPost ? (
              <button type="button" className="post-nav-button post-prev-button" onClick={() => openPost(previousPost)}>
                <b aria-hidden="true">←</b><span>Bài trước</span><strong>{previousPost.title}</strong>
              </button>
            ) : <span />}
            {nextPost ? (
              <button type="button" className="post-nav-button post-next-button" onClick={() => openPost(nextPost)}>
                <span>Bài tiếp theo</span><strong>{nextPost.title}</strong><b aria-hidden="true">→</b>
              </button>
            ) : <span />}
          </footer>
        )}
      </article>

      {menuOpen && <button type="button" className="series-menu-backdrop" aria-label="Đóng danh sách" onClick={() => setMenuOpen(false)} />}
      <aside className={`series-side-menu${menuOpen ? ' open' : ''}`} aria-label="Danh sách bài trong chuỗi">
        <header>
          <div><span className="eyebrow">Chuỗi bài học</span><button type="button" onClick={() => navigate(`/series/${series.slug}`)}>{series.title}</button></div>
          <button type="button" className="series-menu-close" onClick={() => setMenuOpen(false)} aria-label="Đóng danh sách">×</button>
        </header>
        <nav>
          {seriesPosts.map((item, index) => (
            <button
              type="button"
              key={item.id}
              className={item.id === post.id ? 'active' : ''}
              onClick={() => { openPost(item); setMenuOpen(false) }}
              aria-current={item.id === post.id ? 'page' : undefined}
            >
              <span>{index + 1}</span><strong>{item.title}</strong>
            </button>
          ))}
        </nav>
      </aside>
    </div>
  )
}
