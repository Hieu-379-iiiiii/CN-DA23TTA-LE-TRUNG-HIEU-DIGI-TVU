import Hexagon from '../components/Hexagon'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiRequest } from '../api'
import { levelGroup, levelLabel } from '../contentLevel'
import { postTextPreview } from '../html'
import type { Course, Post, Series } from '../types/database'
import './HomePage.css'

export default function HomePage() {
  const navigate = useNavigate()
  const [courses, setCourses] = useState<Course[]>([])
  const [posts, setPosts] = useState<Post[]>([])
  const [series, setSeries] = useState<Series[]>([])
  const [recommendedCourses, setRecommendedCourses] = useState<Course[]>([])
  const [recommendationFallback, setRecommendationFallback] = useState('')
  const [recommendationLoading, setRecommendationLoading] = useState(true)
  const [recommendationError, setRecommendationError] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      apiRequest<{ data: Course[] }>('/api/courses/newest?limit=6'),
      apiRequest<{ data: Post[] }>('/api/posts/newest?limit=6'),
      apiRequest<{ data: Series[] }>('/api/series/newest?limit=6'),
    ]).then(([courseResponse, postResponse, seriesResponse]) => {
      setCourses(courseResponse.data)
      setPosts(postResponse.data)
      setSeries(seriesResponse.data)
    }).catch((err) => {
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu trang chủ')
      setCourses([])
      setPosts([])
      setSeries([])
    }).finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    apiRequest<{ data: Course[]; meta: { fallbackReason?: string | null } }>('/api/recommendations/courses?limit=6')
      .then(({ data, meta }) => {
        setRecommendedCourses(data)
        setRecommendationFallback(meta.fallbackReason || '')
      })
      .catch(err => setRecommendationError(err instanceof Error ? err.message : 'Không thể tải khóa học gợi ý'))
      .finally(() => setRecommendationLoading(false))
  }, [])

  return (
    <div className="home-page">
      <section className="page-heading">
        <div>
          <h1>Khám phá nội dung mới nhất</h1>
          <p>Khóa học và bài viết mới dành cho mọi người.</p>
        </div>
      </section>

      <Hexagon />

      {error && <p className="auth-recovery-note">{error}</p>}

      <section className="home-section">
        <div className="home-section-heading">
          <div><span className="section-kicker">DÀNH RIÊNG CHO BẠN</span><h2>Các khóa học gợi ý</h2></div>
          <button type="button" onClick={() => navigate('/discover')}>Khám phá thêm →</button>
        </div>
        {recommendationLoading ? <p className="home-loading">Đang cá nhân hóa gợi ý...</p> : recommendationError ? <p className="auth-recovery-note">{recommendationError}</p> : recommendedCourses.length ? <>
          {recommendationFallback && <p className="home-loading">Gợi ý đang dùng dữ liệu gần đây hoặc thông tin đơn vị/kỹ năng hiện có. Cập nhật hồ sơ và hoàn thành đánh giá kỹ năng để cá nhân hóa tốt hơn.</p>}
          <div className="home-course-grid">
            {recommendedCourses.map(course => <button className="home-course-card" type="button" key={course.id} onClick={() => navigate(`/course/${course.slug}`)}>
              {course.imageUrl && <img src={course.imageUrl} alt="" />}
              <div className="home-course-body"><span className={`course-level level-group-${levelGroup(course.level || 1).key}`}>{levelLabel(course.level || 1)}</span><h3>{course.title}</h3><p>{course.description || 'Được chọn dựa trên kỹ năng và đơn vị đào tạo của bạn.'}</p><strong>Xem khóa học →</strong></div>
            </button>)}
          </div>
        </> : <p className="home-loading">Chưa có khóa học phù hợp để gợi ý.</p>}
      </section>

      <section className="home-section">
        <div className="home-section-heading">
          <div><span className="section-kicker">HỌC NGAY</span><h2>Các khóa học mới</h2></div>
          <button type="button" onClick={() => navigate('/course')}>Xem tất cả →</button>
        </div>

        {loading ? <p className="home-loading">Đang tải khóa học...</p> : (
          <div className="home-course-grid">
            {courses.map(course => (
              <button className="home-course-card" type="button" key={course.id} onClick={() => navigate(`/course/${course.slug}`)}>
                {course.imageUrl && <img src={course.imageUrl} alt="" />}
                <div className="home-course-body">
                  <span>Khóa học mới</span>
                  <h3>{course.title}</h3>
                  <p>{course.description || 'Khám phá nội dung và kỹ năng trong khóa học này.'}</p>
                  <strong>Xem khóa học →</strong>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="home-section">
        <div className="home-section-heading">
          <div><span className="section-kicker">ĐỌC THÊM</span><h2>Các bài viết mới và nổi bật</h2></div>
          <button type="button" onClick={() => navigate('/search?type=post')}>Xem tất cả →</button>
        </div>

        {loading ? <p className="home-loading">Đang tải bài viết...</p> : (
          <div className="home-post-grid">
            {posts.map(post => (
              <article className="home-post-card" key={post.id} role="link" tabIndex={0} onClick={() => navigate(`/post/${post.slug}`)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') navigate(`/post/${post.slug}`) }}>
                {post.imageUrl && <img src={post.imageUrl} alt="" />}
                <div className="home-post-body">
                  <span>Bài viết</span>
                  <h3>{post.title}</h3>
                  <div className="post-excerpt" dangerouslySetInnerHTML={{ __html: postTextPreview(post.content) }} />
                  <button type="button" onClick={() => navigate(`/post/${post.slug}`)}>Đọc bài →</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="home-section">
        <div className="home-section-heading">
          <div><span className="section-kicker">THEO CHỦ ĐỀ</span><h2>Chuỗi bài viết mới nhất</h2></div>
          <button type="button" onClick={() => navigate('/discover')}>Khám phá →</button>
        </div>

        {loading ? <p className="home-loading">Đang tải chuỗi bài viết...</p> : (
          <div className="home-series-grid">
            {series.map(item => (
              <button className="home-series-card" type="button" key={item.id} onClick={() => navigate(`/series/${item.slug}`)}>
                {item.imageUrl ? <img src={item.imageUrl} alt="" /> : <div className="home-series-placeholder">Chuỗi bài viết</div>}
                <div className="home-series-body">
                  <span>Chuỗi bài viết mới</span>
                  <h3>{item.title}</h3>
                  <p>{item.description || 'Một chuỗi bài viết được tuyển chọn theo chủ đề.'}</p>
                  <strong>Vào chuỗi →</strong>
                </div>
              </button>
            ))}
            {!series.length && <p className="home-loading">Chưa có chuỗi bài viết.</p>}
          </div>
        )}
      </section>
    </div>
  )
}
