import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import CourseCard from '../components/CourseCard'
import { apiRequest } from '../api'
import type { Course, Post, Series } from '../types/database'
import './CoursePage.css'

interface CourseProgress {
  courseId: string
  completionPercentage: number
  status: 'not_started' | 'in_progress' | 'completed'
}

export default function CoursePage() {
  const navigate = useNavigate()
  const { courseId } = useParams()
  const [courses, setCourses] = useState<Course[]>([])
  const [progress, setProgress] = useState<CourseProgress[]>([])
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState<'all' | 'in_progress' | 'completed'>('all')
  const [postSlugs, setPostSlugs] = useState<Record<string, string>>({})
  const [seriesSlugs, setSeriesSlugs] = useState<Record<string, string>>({})
  const [courseSlugs, setCourseSlugs] = useState<Record<string, string>>({})

  useEffect(() => {
    if (courseId) {
      Promise.all([
        apiRequest<{ data: Course }>(`/api/courses/${courseId}`),
        apiRequest<{ data: Post[] }>('/api/posts?limit=100'),
        apiRequest<{ data: Series[] }>('/api/series?limit=100'),
        apiRequest<{ data: Course[] }>('/api/courses?limit=100'),
      ]).then(([courseResponse, postResponse, seriesResponse, courseResponseList]) => {
          setSelectedCourse(courseResponse.data)
          setPostSlugs(Object.fromEntries(postResponse.data.map(post => [post.id, post.slug])))
          setSeriesSlugs(Object.fromEntries(seriesResponse.data.map(series => [series.id, series.slug])))
          setCourseSlugs(Object.fromEntries(courseResponseList.data.map(course => [course.id, course.slug])))

          setProgress(courseResponse.data.progress ? [{
            courseId: courseResponse.data.id,
            completionPercentage: courseResponse.data.progress.completionPercentage,
            status: courseResponse.data.progress.status,
          }] : [])
        })
        .catch(err => setError(err instanceof Error ? err.message : 'Không thể tải khóa học'))
      return
    }

    Promise.all([
      apiRequest<{ data: Course[] }>('/api/courses?limit=100'),
      apiRequest<{ data: CourseProgress[] }>('/api/user-course-progress?limit=100'),
    ]).then(([courseResponse, progressResponse]) => {
      setCourses(courseResponse.data)
      setProgress(progressResponse.data)
    }).catch((err) => {
      setError(err instanceof Error ? err.message : 'Không thể tải khóa học')
      setCourses([])
      setProgress([])
    })
  }, [courseId])

  if (courseId) {
    if (!selectedCourse) {
      return <section className="course-detail"><p>{error || 'Đang tải khóa học...'}</p></section>
    }

    const courseProgress = progress.find(item => item.courseId === selectedCourse.id)

    return (
      <div className="course-detail">
        <button type="button" className="course-back" onClick={() => navigate('/course')}>← Tất cả khóa học</button>
        <section className="course-detail-hero">
          <div>
            <span className="eyebrow">{selectedCourse.slug}</span>
            <h1>{selectedCourse.title}</h1>
            <p>{selectedCourse.description || 'Khóa học kỹ năng số.'}</p>
            <div className="course-detail-progress">
              <span>Tiến độ</span>
              <strong>{courseProgress?.completionPercentage || 0}%</strong>
            </div>
            <div className="progress-track"><span style={{ width: `${courseProgress?.completionPercentage || 0}%` }} /></div>
          </div>
        </section>

        <section className="course-lessons-panel panel">
          <div className="panel-heading"><div><h2>Nội dung khóa học</h2><p>{selectedCourse.steps?.length || 0} bước học</p></div></div>
          <div className="course-lessons">
            {!selectedCourse.steps?.length && <p className="course-empty">Khóa học chưa có bài học.</p>}
            {selectedCourse.steps?.map(step => (
              <article className="course-lesson" key={step.id}>
                <span className="lesson-number">{step.stepNumber}</span>
                <button
                  type="button"
                  className="lesson-link"
                  onClick={() => {
                    if (step.stepType === 'post' && step.postId) navigate(`/post/${postSlugs[step.postId] || step.postId}`)
                    else if (step.stepType === 'series' && step.seriesId) navigate(`/series/${seriesSlugs[step.seriesId] || step.seriesId}`)
                    else if (step.stepType === 'test' && step.testId) navigate(`/test/${step.testId}`)
                  }}
                >
                  <strong>{step.title}</strong>
                  <p>{step.stepType === 'post' ? 'Bài học' : step.stepType === 'series' ? 'Chuỗi bài học' : 'Bài kiểm tra'} {step.stepNumber}</p>
                </button>
                <span className="lesson-type">{step.stepType}</span>
              </article>
            ))}
          </div>
        </section>

        {selectedCourse.skillTree && (
          <section className="course-skill-tree panel">
            <div className="panel-heading"><div><h2>{selectedCourse.skillTree.title}</h2><p>{selectedCourse.skillTree.description}</p></div></div>
            <div className="skill-tree-list">
              {selectedCourse.skillTree.nodes.map(node => (
                <button
                  type="button"
                  className="course-skill-tree-node"
                  key={node.id}
                  onClick={() => {
                    if (node.targetPostId) navigate(`/post/${postSlugs[node.targetPostId] || node.targetPostId}`)
                    else if (node.targetSeriesId) navigate(`/series/${seriesSlugs[node.targetSeriesId] || node.targetSeriesId}`)
                    else if (node.targetCourseId) navigate(`/course/${courseSlugs[node.targetCourseId] || node.targetCourseId}`)
                    else navigate(`/skill/${node.skillId}`)
                  }}
                >
                  <span>{Math.max(1, node.positionY === 0 ? 1 : Math.round(node.positionY / 180) + 1)}</span>
                  <strong>{node.skillName}</strong>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    )
  }

  const progressByCourse = new Map(progress.map(item => [item.courseId, item]))
  const visibleCourses = courses.filter(course => {
    if (filter === 'all') return true
    return progressByCourse.get(course.id)?.status === filter
  })

  const colors = ['#3b82f6', '#10b981', '#f59e0b', '#f43f5e']
  return <>
    <section className="page-heading"><div><span className="eyebrow">Learning Library</span><h1>My Courses</h1><p>Continue active learning paths and course assessments.</p></div></section>
    <section className="panel course-library">
      <div className="course-toolbar">
        <div><h2>Active courses</h2><p>Sorted by recent activity</p></div>
        <div className="filter-tabs">
          <button className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>All</button>
          <button className={filter === 'in_progress' ? 'active' : ''} onClick={() => setFilter('in_progress')}>In progress</button>
          <button className={filter === 'completed' ? 'active' : ''} onClick={() => setFilter('completed')}>Completed</button>
        </div>
      </div>
      {error && <p className="auth-recovery-note">{error}</p>}
      <div className="course-grid large">{visibleCourses.map((course, index) => {
        const item = progressByCourse.get(course.id)
        return <CourseCard key={course.id} code={course.slug} title={course.title} meta={course.description || ''} progress={item?.completionPercentage || course.completionPercentage || 0} color={colors[index % colors.length]} imageUrl={course.imageUrl} onOpen={() => navigate(`/course/${course.slug}`)} />
      })}</div>
    </section>
  </>
}
