import Pentagon from '../components/Pentagon'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiRequest } from '../api'
import { postTextPreview } from '../html'
import type { Course, Post } from '../types/database'
import './HomePage.css'

export default function HomePage() {
  const navigate = useNavigate()
  const [courses, setCourses] = useState<Course[]>([])
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      apiRequest<{ data: Course[] }>('/api/courses/newest?limit=6'),
      apiRequest<{ data: Post[] }>('/api/posts/newest?limit=6'),
    ]).then(([courseResponse, postResponse]) => {
      setCourses(courseResponse.data)
      setPosts(postResponse.data)
    }).catch((err) => {
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu trang chủ')
      setCourses([])
      setPosts([])
    }).finally(() => setLoading(false))
  }, [])

  return (
    <div className="home-page">
      <section className="page-heading">
        <div>
          <Pentagon />
          <h1>Khám phá nội dung mới nhất</h1>
          <p>Khóa học và bài viết mới dành cho mọi người.</p>
        </div>
      </section>

      {error && <p className="auth-recovery-note">{error}</p>}

      <section className="home-section">
        <div className="home-section-heading">
          <div><span className="section-kicker">HỌC NGAY</span><h2>Các khóa học mới</h2></div>
          <button type="button" onClick={() => navigate('/course')}>Xem tất cả →</button>
        </div>

        {loading ? <p className="home-loading">Đang tải khóa học...</p> : (
          <div className="home-course-grid">
            {courses.map(course => (
              <button className="home-course-card" type="button" key={course.id} onClick={() => navigate(`/course/${course.id}`)}>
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
              <article className="home-post-card" key={post.id} role="link" tabIndex={0} onClick={() => navigate(`/post/${post.id}`)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') navigate(`/post/${post.id}`) }}>
                {post.imageUrl && <img src={post.imageUrl} alt="" />}
                <div className="home-post-body">
                  <span>Bài viết</span>
                  <h3>{post.title}</h3>
                  <div className="post-excerpt" dangerouslySetInnerHTML={{ __html: postTextPreview(post.content) }} />
                  <button type="button" onClick={() => navigate(`/post/${post.id}`)}>Đọc bài →</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
