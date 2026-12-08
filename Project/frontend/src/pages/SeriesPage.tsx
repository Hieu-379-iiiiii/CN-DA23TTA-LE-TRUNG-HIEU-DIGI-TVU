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
  const [error, setError] = useState('')

  useEffect(() => {
    if (!seriesId) return
    Promise.all([
      apiRequest<{ data: Series }>(`/api/series/${seriesId}`),
      apiRequest<{ data: SeriesPost[] }>(`/api/series-posts?limit=100`),
      apiRequest<{ data: Post[] }>(`/api/posts?limit=100`),
    ]).then(([seriesResponse, relationResponse, postResponse]) => {
      setSeries(seriesResponse.data)
      const relations = relationResponse.data
        .filter(item => item.seriesId === seriesId)
        .sort((a, b) => a.stepNumber - b.stepNumber)
      setPosts(relations.map(item => postResponse.data.find(post => post.id === item.postId)).filter((post): post is Post => Boolean(post)))
    }).catch(err => setError(err instanceof Error ? err.message : 'Không thể tải chuỗi bài học'))
  }, [seriesId])

  if (error || !series) return <section className="detail-state"><h1>{error || 'Đang tải chuỗi bài học...'}</h1><button type="button" onClick={() => navigate(-1)}>← Quay lại</button></section>

  return <article className="series-detail">
    <button type="button" className="detail-back" onClick={() => navigate(-1)}>← Quay lại</button>
    {series.imageUrl && <img className="series-cover" src={series.imageUrl} alt={series.title} />}
    <header><span className="eyebrow">Chuỗi bài học</span><h1>{series.title}</h1><p>{series.description}</p></header>
    <section className="panel"><div className="panel-heading"><div><h2>Nội dung chuỗi</h2><p>{posts.length} bài viết</p></div></div>
      <div className="series-post-list">{posts.map((post, index) => <button type="button" key={post.id} onClick={() => navigate(`/post/${post.id}`)}>
        <span>{index + 1}</span><div><strong>{post.title}</strong><p>Đọc bài viết</p></div><b>→</b>
      </button>)}</div>
    </section>
  </article>
}
