import { useEffect, useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { apiRequest } from '../api'
import { postTextPreview } from '../html'
import type { Course, Post, Skill } from '../types/database'
import './SearchPage.css'

export default function SearchPage() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [courses, setCourses] = useState<Course[]>([])
  const [skills, setSkills] = useState<Skill[]>([])
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const query = params.get('q') || ''
  const selected = params.get('type') || 'all'

  useEffect(() => {
    let cancelled = false

    async function loadResults() {
      setLoading(true)
      setError('')
      const search = encodeURIComponent(query.trim())

      try {
        if (query.trim()) {
          if (selected === 'all') {
            const response = await apiRequest<{ data: { courses: Course[]; skills: Skill[]; posts: Post[] } }>(`/api/search?q=${search}&limit=100`)
            if (!cancelled) {
              setCourses(response.data.courses)
              setSkills(response.data.skills)
              setPosts(response.data.posts)
            }
          } else {
            const endpoint = selected === 'course' ? 'courses' : selected === 'skill' ? 'skills' : 'posts'
            const response = await apiRequest<{ data: Course[] | Skill[] | Post[] }>(`/api/search/${endpoint}?q=${search}&limit=100`)
            if (!cancelled) {
              setCourses(selected === 'course' ? response.data as Course[] : [])
              setSkills(selected === 'skill' ? response.data as Skill[] : [])
              setPosts(selected === 'post' ? response.data as Post[] : [])
            }
          }
        } else {
          const [courseResponse, skillResponse, postResponse] = await Promise.all([
            apiRequest<{ data: Course[] }>('/api/courses?limit=100'),
            apiRequest<{ data: Skill[] }>('/api/skills?limit=100'),
            apiRequest<{ data: Post[] }>('/api/posts/newest?limit=100'),
          ])
          if (!cancelled) {
            setCourses(courseResponse.data)
            setSkills(skillResponse.data)
            setPosts(postResponse.data)
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Không thể tải kết quả tìm kiếm')
          setCourses([])
          setSkills([])
          setPosts([])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadResults()
    return () => { cancelled = true }
  }, [query, selected])

  const setType = (type: string) => {
    const next = new URLSearchParams(params)
    next.set('type', type)
    setParams(next)
  }

  const total = courses.length + skills.length + posts.length

  return (
    <div className="search-page">
      <aside className="search-sidebar">
        <h2>Bộ lọc</h2>
        <div className="filter-group">
          <h3>Loại kết quả</h3>
          {[
            ['all', 'Tất cả'], ['course', 'Khóa học'], ['skill', 'Kỹ năng'], ['post', 'Bài viết'],
          ].map(([value, label]) => (
            <button type="button" key={value} className={selected === value ? 'selected' : ''} onClick={() => setType(value)}>
              <span className="filter-radio" /><span>{label}</span>{value === 'all' && <b>{total}</b>}
            </button>
          ))}
        </div>
        <div className="filter-group">
          <h3>Trình độ</h3>
          <label><input type="checkbox" /> Cơ bản</label>
          <label><input type="checkbox" /> Trung cấp</label>
          <label><input type="checkbox" /> Nâng cao</label>
        </div>
        <div className="filter-group">
          <h3>Kỹ năng cụ thể</h3>
          {skills.slice(0, 4).map(skill => <label key={skill.id}><input type="checkbox" /> {skill.name}</label>)}
        </div>
      </aside>

      <main className="search-results">
        <div className="search-summary">
          <div><span>KẾT QUẢ TÌM KIẾM</span><h1>{query ? `“${query}”` : 'Khám phá tất cả'}</h1></div>
          <strong>{loading ? 'Đang tải...' : `${total} kết quả`}</strong>
        </div>
        {error && <p className="auth-recovery-note">{error}</p>}

        {(selected === 'all' || selected === 'course') && (
          <section className="result-section">
            <div className="result-heading"><h2>Khóa học</h2><span>{courses.length}</span></div>
            <div className="course-results">
              {courses.slice(0, 3).map((course, index) => (
                <button type="button" className="course-result" key={course.id}>
                  {course.imageUrl && <img src={course.imageUrl} alt="" />}
                  <div><span className="result-kind">KHÓA HỌC</span><h3>{course.title}</h3><p>{course.description}</p><b>{index === 0 ? 'Nâng cao' : 'Trung cấp'} · Khóa học</b></div>
                </button>
              ))}
            </div>
          </section>
        )}

        {(selected === 'all' || selected === 'skill') && (
          <section className="result-section">
            <div className="result-heading"><h2>Kỹ năng</h2><span>{skills.length}</span></div>
            <div className="skill-results">
              {skills.slice(0, 4).map((skill, index) => (
                <button type="button" className="skill-result" key={skill.id}><span style={{ background: ['#3b82f6','#8b5cf6','#10b981','#f59e0b'][index] }}>{index + 1}</span><div><h3>{skill.name}</h3><p>{skill.description}</p></div><b>Xem kỹ năng →</b></button>
              ))}
            </div>
          </section>
        )}

        {(selected === 'all' || selected === 'post') && (
          <section className="result-section">
            <div className="result-heading"><h2>Bài viết</h2><span>{posts.length}</span></div>
            <div className="post-results">
              {posts.map(post => (
                <article className="post-result" key={post.id} role="link" tabIndex={0} onClick={() => navigate(`/post/${post.slug}`)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') navigate(`/post/${post.slug}`) }}>
                  {post.imageUrl && <img src={post.imageUrl} alt="" />}
                  <div><span className="result-kind">BÀI VIẾT</span><h3>{post.title}</h3><p>{postTextPreview(post.content)}</p><b>{post.slug}</b></div>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  )
}
