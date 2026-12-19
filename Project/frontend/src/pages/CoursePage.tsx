import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import CourseCard from '../components/CourseCard'
import { apiRequest } from '../api'
import type { Course } from '../types/database'
import './CoursePage.css'

interface CourseProgress {
  courseId: string
  completionPercentage: number
  status: 'not_started' | 'in_progress' | 'completed'
}

type AssessmentStatus = 'checking' | 'login-required' | 'assessment-required' | 'complete' | 'unavailable'

function safeProgress(value: number | undefined) {
  return value === undefined ? 0 : Math.max(0, Math.min(100, Math.round(value)))
}

export default function CoursePage() {
  const navigate = useNavigate()
  const { courseId } = useParams()
  const [courses, setCourses] = useState<Course[]>([])
  const [progress, setProgress] = useState<CourseProgress[]>([])
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState<'all' | 'in_progress' | 'completed'>('all')
  const [assessmentStatus, setAssessmentStatus] = useState<AssessmentStatus>(() => localStorage.getItem('auth_token') ? 'checking' : 'login-required')

  useEffect(() => {
    if (localStorage.getItem('auth_token')) {
      apiRequest<{ data: { children: { mastery: number | null; assessmentRequired?: boolean }[] }[] }>('/api/skills/sectors')
        .then(({ data }) => setAssessmentStatus(data.some(sector => sector.children.some(skill => skill.assessmentRequired || skill.mastery === null || skill.mastery <= 0)) ? 'assessment-required' : 'complete'))
        .catch(() => setAssessmentStatus('unavailable'))
    }

    if (courseId) {
      apiRequest<{ data: Course }>(`/api/courses/${courseId}`)
        .then(courseResponse => {
          setSelectedCourse(courseResponse.data)
          setProgress(courseResponse.data.progress ? [{ courseId: courseResponse.data.id, completionPercentage: courseResponse.data.progress.completionPercentage, status: courseResponse.data.progress.status }] : [])
        })
        .catch(err => setError(err instanceof Error ? err.message : 'Không thể tải khóa học'))
      return
    }

    Promise.allSettled([
      apiRequest<{ data: Course[] }>('/api/courses?limit=100'),
      apiRequest<{ data: CourseProgress[] }>('/api/user-course-progress?limit=100'),
    ]).then(([courseResult, progressResult]) => {
      if (courseResult.status === 'rejected') throw courseResult.reason
      setCourses(courseResult.value.data)
      setProgress(progressResult.status === 'fulfilled' ? progressResult.value.data : [])
      setError('')
    }).catch((err) => {
      setError(err instanceof Error ? err.message : 'Không thể tải khóa học')
      setCourses([])
      setProgress([])
    })
  }, [courseId])

  const assessmentReminder = assessmentStatus === 'login-required' ? (
    <section className="course-assessment-reminder"><div><strong>Đăng nhập để theo dõi kỹ năng</strong><p>Đăng nhập để xem tiến độ và trạng thái khảo sát kỹ năng của bạn.</p></div><button type="button" onClick={() => navigate('/login')}>Đăng nhập →</button></section>
  ) : assessmentStatus === 'assessment-required' ? (
    <section className="course-assessment-reminder"><div><strong>Bạn chưa hoàn thành khảo sát kỹ năng</strong><p>Hãy trả lời khảo sát cho các kỹ năng còn thiếu để cá nhân hóa lộ trình học.</p></div><button type="button" onClick={() => navigate('/assessment')}>Làm khảo sát →</button></section>
  ) : null

  if (courseId) {
    if (!selectedCourse) {
      return <section className="course-detail"><p>{error || 'Đang tải khóa học...'}</p></section>
    }

    const courseProgress = progress.find(item => item.courseId === selectedCourse.id)
    const completionPercentage = safeProgress(courseProgress?.completionPercentage ?? selectedCourse.progress?.completionPercentage)

    return (
      <div className="course-detail">
        <button type="button" className="course-back" onClick={() => navigate('/course')}>← Tất cả khóa học</button>
        <section className="course-detail-hero">
          <div>
            <h1>{selectedCourse.title}</h1>
            <p>{selectedCourse.description || 'Khóa học kỹ năng số.'}</p>
            <div className="course-detail-progress">
              <span>Tiến độ</span>
              <strong>{completionPercentage}%</strong>
            </div>
            <div className="progress-track" role="progressbar" aria-label={`Tiến độ ${selectedCourse.title}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={completionPercentage}><span style={{ width: `${completionPercentage}%` }} /></div>
          </div>
        </section>

        {assessmentReminder}

        <section className="course-lessons-panel panel">
          <div className="panel-heading"><div><h2>Nội dung khóa học</h2><p>{selectedCourse.completedItemCount || 0}/{selectedCourse.totalItemCount || 0} bài đã hoàn thành</p></div></div>
          <div className="course-lessons">
            {!selectedCourse.sections?.length && <p className="course-empty">Khóa học chưa có bài học.</p>}
            {selectedCourse.sections?.map(section => <div key={section.id} className="course-section"><h3>{section.title}</h3>{section.description&&<p>{section.description}</p>}{section.items.map(step=><article className={`course-lesson ${step.completed?'completed':''} ${step.unlocked===false?'locked':''}`} key={step.id}><span className="lesson-number">{step.stepNumber+1}</span><button type="button" className="lesson-link" disabled={step.unlocked===false} onClick={()=>{if(step.stepType==='post'&&step.postId)navigate(`/post/${step.postId}`);else if(step.stepType==='test'&&step.testId)navigate(`/test/${step.testId}?courseId=${selectedCourse.id}`)}}><strong>{step.title}</strong><p>{step.stepType==='post'?'Bài viết':'Bài kiểm tra'} · {step.completed?'Đã hoàn thành':step.unlocked===false?'Bị khóa':'Có thể truy cập'}</p></button><span className="lesson-type">{step.completed?'✓':step.unlocked===false?'🔒':step.stepType}</span></article>)}</div>)}
          </div>
        </section>

        <section className="panel course-grades-panel"><div className="panel-heading"><div><h2>Điểm khóa học</h2><p>Điểm được lấy từ bài nộp gần nhất</p></div></div>{selectedCourse.grades?.length?<div className="course-grades">{selectedCourse.grades.map(grade=><article key={grade.testId}><strong>{grade.title}</strong><span>{grade.completed?`${grade.score ?? 0} / ${grade.maxPossibleScore} điểm`:'Chưa hoàn thành'}</span></article>)}</div>:<p>Khóa học chưa có bài kiểm tra.</p>}</section>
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
    <section className="page-heading"><div><h1>Khóa học của tôi</h1><p>Tiếp tục lộ trình học tập và hoàn thành các bài đánh giá.</p></div></section>
    {assessmentReminder}
    <section className="panel course-library">
      <div className="course-toolbar">
        <div><h2>Khóa học đang học</h2><p>Sắp xếp theo hoạt động gần đây</p></div>
        <div className="filter-tabs">
          <button className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>Tất cả</button>
          <button className={filter === 'in_progress' ? 'active' : ''} onClick={() => setFilter('in_progress')}>Đang học</button>
          <button className={filter === 'completed' ? 'active' : ''} onClick={() => setFilter('completed')}>Đã hoàn thành</button>
        </div>
      </div>
      {error && <p className="auth-recovery-note">{error}</p>}
      <div className="course-grid large">{visibleCourses.map((course, index) => {
        const item = progressByCourse.get(course.id)
        return <CourseCard key={course.id} title={course.title} meta={course.description || ''} progress={safeProgress(item?.completionPercentage)} color={colors[index % colors.length]} imageUrl={course.imageUrl} onOpen={() => navigate(`/course/${course.slug}`)} />
      })}</div>
    </section>
  </>
}
