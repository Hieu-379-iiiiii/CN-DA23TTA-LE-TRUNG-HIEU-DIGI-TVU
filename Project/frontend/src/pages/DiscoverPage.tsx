import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiRequest } from '../api'
import { postTextPreview } from '../html'
import type { Course, Post, Skill } from '../types/database'
import './DiscoverPage.css'

export default function DiscoverPage() {
  const navigate = useNavigate()
  const [courses, setCourses] = useState<Course[]>([])
  const [skills, setSkills] = useState<Skill[]>([])
  const [posts, setPosts] = useState<Post[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      apiRequest<{ data: Course[] }>('/api/courses/newest?limit=100'),
      apiRequest<{ data: Skill[] }>('/api/skills?limit=100'),
      apiRequest<{ data: Post[] }>('/api/posts/newest?limit=100'),
    ]).then(([courseResponse, skillResponse, postResponse]) => {
      setCourses(courseResponse.data)
      setSkills(skillResponse.data)
      setPosts(postResponse.data)
    }).catch((err) => {
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu')
      setCourses([])
      setSkills([])
      setPosts([])
    })
  }, [])

  return (
    <div className="discover-page">
      <section className="discover-hero">
        <div>
          <span className="eyebrow">Khám phá</span>
          <h1>Tìm điều bạn muốn học tiếp theo</h1>
          <p>Khám phá khóa học, kỹ năng số và bài viết mới được đề xuất dành cho bạn.</p>
        </div>
        <button className="discover-search" type="button" onClick={() => navigate('/search')}>
          <span aria-hidden="true">⌕</span>
          <span>Tìm khóa học, kỹ năng, bài viết...</span>
          <kbd>⌘ K</kbd>
        </button>
      </section>

      {error && <p className="auth-recovery-note">{error}</p>}

      <section className="discover-section">
        <div className="discover-section-heading">
          <div><span className="section-kicker">GỢI Ý CHO BẠN</span><h2>Khóa học nổi bật</h2></div>
          <button type="button" onClick={() => navigate('/course')}>Xem tất cả →</button>
        </div>
        <div className="discover-course-grid">
          {courses.slice(0, 3).map((course, index) => (
            <button className="discover-course-card" type="button" key={course.id} onClick={() => navigate('/course')}>
              {course.imageUrl && <img src={course.imageUrl} alt="" />}
              <div className="discover-course-body">
                <span className={`course-level level-${index}`}>{index === 0 ? 'Nâng cao' : index === 1 ? 'Cơ bản' : 'Trung cấp'}</span>
                <h3>{course.title}</h3>
                <p>{course.description}</p>
                <div className="discover-progress"><span style={{ width: `${course.completionPercentage || 0}%` }} /></div>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="discover-section">
        <div className="discover-section-heading">
          <div><span className="section-kicker">KỸ NĂNG SỐ</span><h2>Có khóa học phù hợp</h2></div>
          <button type="button" onClick={() => navigate('/skill')}>Khám phá kỹ năng →</button>
        </div>
        <div className="discover-skills-grid">
          {skills.map((skill, index) => (
            <button className="discover-skill-card" type="button" key={skill.id} onClick={() => navigate('/skill')}>
              <span className="discover-skill-icon" style={{ background: ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#f43f5e'][index] }}>{index + 1}</span>
              <div><h3>{skill.name}</h3><p>{skill.description}</p></div>
              <strong>{2 + index} khóa học</strong>
            </button>
          ))}
        </div>
      </section>

      <section className="discover-section">
        <div className="discover-section-heading">
          <div><span className="section-kicker">ĐỌC THÊM</span><h2>Bài viết dành cho bạn</h2></div>
          <button type="button" onClick={() => navigate('/search?type=post')}>Xem tất cả bài viết →</button>
        </div>
        <div className="discover-post-grid">
          {posts.slice(0, 3).map(post => (
            <article className="discover-post-card" key={post.id} role="link" tabIndex={0} onClick={() => navigate(`/post/${post.slug}`)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') navigate(`/post/${post.slug}`) }}>
              {post.imageUrl && <img src={post.imageUrl} alt="" />}
              <div className="discover-post-body">
                <span>Bài viết</span>
                <h3>{post.title}</h3>
                <p>{postTextPreview(post.content)}</p>
                <div><strong>{post.slug}</strong><button type="button" onClick={() => navigate(`/post/${post.slug}`)}>Đọc bài →</button></div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}
