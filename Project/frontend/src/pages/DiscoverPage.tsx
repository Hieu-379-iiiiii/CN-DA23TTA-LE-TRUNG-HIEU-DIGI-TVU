import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiRequest } from '../api'
import { postTextPreview } from '../html'
import type { Course, Post } from '../types/database'
import './DiscoverPage.css'

const domains = [
  ['info', 'Thông tin và dữ liệu'],
  ['communication', 'Giao tiếp và hợp tác'],
  ['content', 'Tạo nội dung số'],
  ['safety', 'An toàn'],
  ['problem_solving', 'Giải quyết vấn đề'],
  ['ai', 'Trí tuệ nhân tạo'],
]

export default function DiscoverPage() {
  const navigate = useNavigate()
  const [courses, setCourses] = useState<Course[]>([])
  const [posts, setPosts] = useState<Post[]>([])
  const [progress, setProgress] = useState<Record<string, number>>({})

  useEffect(() => {
    Promise.allSettled([
      apiRequest<{ data: Course[] }>('/api/courses/newest?limit=100'),
      apiRequest<{ data: Post[] }>('/api/posts/newest?limit=100'),
      apiRequest<{ data: Array<{ courseId: string; completionPercentage: number }> }>('/api/user-course-progress?limit=100'),
    ]).then(results => {
      const [courseResult, postResult, progressResult] = results
      if (courseResult.status === 'fulfilled') setCourses(courseResult.value.data)
      else setCourses([])
      if (postResult.status === 'fulfilled') setPosts(postResult.value.data)
      else setPosts([])
      if (progressResult.status === 'fulfilled') {
        setProgress(Object.fromEntries(progressResult.value.data.map(item => [item.courseId, item.completionPercentage])))
      } else {
        setProgress({})
      }
    })
  }, [])

  return (
    <div className="discover-page">
      <section className="discover-hero">
        <div>
          <h1>Tìm điều bạn muốn học tiếp theo</h1>
          <p>Khám phá khóa học, lĩnh vực kỹ năng số và bài viết mới được đề xuất dành cho bạn.</p>
        </div>
        <label className="discover-domain-filter">
          <span>Lĩnh vực</span>
          <select defaultValue="" onChange={(event) => {
            if (event.target.value) navigate(`/search?sector=${encodeURIComponent(event.target.value)}&type=course`)
          }}>
            <option value="" disabled>Chọn lĩnh vực</option>
            {domains.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <button className="discover-search" type="button" onClick={() => navigate('/search')}>
          <span aria-hidden="true">⌕</span>
          <span>Tìm khóa học, kỹ năng, bài viết...</span>
          <kbd>⌘ K</kbd>
        </button>
      </section>

      <section className="discover-section">
        <div className="discover-section-heading">
          <div><span className="section-kicker">GỢI Ý CHO BẠN</span><h2>Khóa học nổi bật</h2></div>
          <button type="button" onClick={() => navigate('/course')}>Xem tất cả →</button>
        </div>
        <div className="discover-course-grid">
          {courses.slice(0, 3).map((course, index) => (
            <button className="discover-course-card" type="button" key={course.id} onClick={() => navigate(`/course/${course.slug}`)}>
              {course.imageUrl && <img src={course.imageUrl} alt="" />}
              <div className="discover-course-body">
                <span className={`course-level level-${index}`}>{index === 0 ? 'Nâng cao' : index === 1 ? 'Cơ bản' : 'Trung cấp'}</span>
                <h3>{course.title}</h3>
                <p>{course.description}</p>
                <div className="discover-progress"><span style={{ width: `${progress[course.id] || 0}%` }} /></div>
              </div>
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
