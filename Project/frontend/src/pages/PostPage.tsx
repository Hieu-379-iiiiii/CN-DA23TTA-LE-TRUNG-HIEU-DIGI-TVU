import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { apiRequest } from '../api'
import type { Post, Series, SeriesPost } from '../types/database'
import { sanitizePostHtml } from '../html'
import './PostPage.css'

export default function PostPage() {
  const { postId } = useParams()
  const [searchParams] = useSearchParams()
  const contextSeriesSlug = searchParams.get('context')
  const navigate = useNavigate()

  const [post, setPost] = useState<Post | null>(null)
  const [series, setSeries] = useState<Series | null>(null)
  const [seriesPosts, setSeriesPosts] = useState<Post[]>([])
  const [menuOpen, setMenuOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!postId) return

    setLoading(true)
    setError('')

    const postRequest = apiRequest<{ data: Post }>(`/api/posts/${postId}`)

    if (!contextSeriesSlug) {
      postRequest
        .then(response => {
          setPost(response.data)
          setSeries(null)
          setSeriesPosts([])
        })
        .catch(err => setError(err instanceof Error ? err.message : 'Không thể tải bài viết'))
        .finally(() => setLoading(false))
      return
    }

    Promise.all([
      postRequest,
      apiRequest<{ data: Series }>(`/api/series/${contextSeriesSlug}`),
      apiRequest<{ data: SeriesPost[] }>('/api/series-posts?limit=100'),
      apiRequest<{ data: Post[] }>('/api/posts?limit=100'),
    ]).then(([postResponse, seriesResponse, relationResponse, allPostsResponse]) => {
      const relations = relationResponse.data
        .filter(item => item.seriesId === seriesResponse.data.id)
        .sort((a, b) => a.stepNumber - b.stepNumber)

      setPost(postResponse.data)

      if (!relations.some(item => item.postId === postResponse.data.id)) {
        setSeries(null)
        setSeriesPosts([])
        return
      }

      const orderedPosts = relations
        .map(item => allPostsResponse.data.find(itemPost => itemPost.id === item.postId))
        .filter((itemPost): itemPost is Post => Boolean(itemPost))

      setSeries(seriesResponse.data)
      setSeriesPosts(orderedPosts)
    }).catch(err => setError(err instanceof Error ? err.message : 'Không thể tải bài viết'))
      .finally(() => setLoading(false))
  }, [postId, contextSeriesSlug])

  const currentSeriesIndex = seriesPosts.findIndex(item => item.id === post?.id)
  const previousPost = currentSeriesIndex > 0 ? seriesPosts[currentSeriesIndex - 1] : undefined
  const nextPost = currentSeriesIndex >= 0 ? seriesPosts[currentSeriesIndex + 1] : undefined

  const openPost = (targetPost: Post) => {
    navigate(contextSeriesSlug ? `/post/${targetPost.slug}?context=${contextSeriesSlug}` : `/post/${targetPost.slug}`)
  }

  if (loading) return <p className="post-loading">Đang tải bài viết...</p>
  if (error || !post) return (
    <section className="post-state">
      <h1>Không tìm thấy bài viết</h1>
      <p>{error}</p>
      <button type="button" onClick={() => navigate('/')}>← Về trang chủ</button>
    </section>
  )

  const article = (
    <article className="post-detail">
      <button type="button" className="post-back" onClick={() => series ? navigate(`/series/${series.slug}`) : navigate(-1)}>← Quay lại</button>

      {series && (
        <button type="button" className="series-menu-toggle" onClick={() => setMenuOpen(true)} aria-label="Mở danh sách bài trong chuỗi">
          <span /><span /><span />
        </button>
      )}

      {post.imageUrl && <img className="post-cover" src={post.imageUrl} alt={post.title} />}

      <header className="post-detail-header">
        <span className="eyebrow">{series ? 'Trong chuỗi bài học' : 'Bài viết'}</span>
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
  )

  if (!series) return article

  return (
    <div className="post-with-series">
      {article}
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
