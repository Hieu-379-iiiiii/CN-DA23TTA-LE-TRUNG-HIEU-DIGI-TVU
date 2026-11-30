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

interface CourseStep {
  id: string
  courseId: string
  stepNumber: number
  stepType: 'post' | 'test' | 'series'
  postId?: string
  testId?: string
  seriesId?: string
}

interface SkillTree {
  id: string
  title: string
  description?: string
}

interface SkillTreeNode {
  id: string
  skillTreeId: string
  skillId: string
  parentNodeId?: string
  positionX: number
  positionY: number
  targetCourseId?: string
  targetSeriesId?: string
  targetPostId?: string
}

interface LessonResource {
  id: string
  title: string
}

export default function CoursePage() {
  const navigate = useNavigate()
  const { courseId } = useParams()
  const [courses, setCourses] = useState<Course[]>([])
  const [progress, setProgress] = useState<CourseProgress[]>([])
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null)
  const [steps, setSteps] = useState<CourseStep[]>([])
  const [skillTrees, setSkillTrees] = useState<SkillTree[]>([])
  const [skillNodes, setSkillNodes] = useState<SkillTreeNode[]>([])
  const [lessonResources, setLessonResources] = useState<Map<string, LessonResource>>(new Map())
  const [skills, setSkills] = useState<Map<string, string>>(new Map())
  const [error, setError] = useState('')
  const [filter, setFilter] = useState<'all' | 'in_progress' | 'completed'>('all')

  useEffect(() => {
    if (courseId) {
      Promise.all([
        apiRequest<{ data: Course }>(`/api/courses/${courseId}`),
        apiRequest<{ data: CourseStep[] }>(`/api/course-steps?limit=100&orderBy=stepNumber&order=ASC`),
        apiRequest<{ data: SkillTree[] }>('/api/skill-trees?limit=100'),
        apiRequest<{ data: SkillTreeNode[] }>('/api/skill-tree-nodes?limit=100'),
        apiRequest<{ data: CourseProgress[] }>('/api/user-course-progress?limit=100'),
        apiRequest<{ data: LessonResource[] }>('/api/posts?limit=100'),
        apiRequest<{ data: LessonResource[] }>('/api/series?limit=100'),
        apiRequest<{ data: LessonResource[] }>('/api/tests?limit=100'),
        apiRequest<{ data: { id: string; name: string }[] }>('/api/skills?limit=100'),
      ]).then(([courseResponse, stepResponse, treeResponse, nodeResponse, progressResponse, postResponse, seriesResponse, testResponse, skillResponse]) => {
        setSelectedCourse(courseResponse.data)
        setSteps(stepResponse.data.filter(step => step.courseId === courseId))
        setSkillTrees(treeResponse.data)
        setSkillNodes(nodeResponse.data)
        setProgress(progressResponse.data)
        const resources = new Map<string, LessonResource>()
        ;[...postResponse.data, ...seriesResponse.data, ...testResponse.data].forEach(resource => resources.set(resource.id, resource))
        setLessonResources(resources)
        setSkills(new Map(skillResponse.data.map(skill => [skill.id, skill.name])))
      }).catch((err) => setError(err instanceof Error ? err.message : 'Không thể tải khóa học'))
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

    const courseProgress = progress.find(item => item.courseId === courseId)
    const lessonNames: Record<string, string> = {
      post: 'Bài học',
      series: 'Chuỗi bài học',
      test: 'Bài kiểm tra',
    }

    return (
      <div className="course-detail">
        <button type="button" className="course-back" onClick={() => navigate('/course')}>← Tất cả khóa học</button>
        <section className="course-detail-hero">
          {selectedCourse.imageUrl && <img src={selectedCourse.imageUrl} alt={selectedCourse.title} />}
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
          <div className="panel-heading"><div><h2>Nội dung khóa học</h2><p>{steps.length} bước học</p></div></div>
          <div className="course-lessons">
            {steps.length === 0 && <p className="course-empty">Khóa học chưa có bài học.</p>}
            {steps.map(step => {
              const resourceId = step.postId || step.seriesId || step.testId
              const resourceTitle = resourceId ? lessonResources.get(resourceId)?.title : undefined
              return (
                <article className="course-lesson" key={step.id}>
                  <span className="lesson-number">{step.stepNumber}</span>
                  <div><strong>{resourceTitle || lessonNames[step.stepType]}</strong><p>{lessonNames[step.stepType]} {step.stepNumber}</p></div>
                  <span className="lesson-type">{step.stepType}</span>
                </article>
              )
            })}
          </div>
        </section>

        {skillTrees.length > 0 && (
          <section className="course-skill-tree panel">
            <div className="panel-heading"><div><h2>Lộ trình kỹ năng</h2><p>{skillTrees[0].description}</p></div></div>
            <div className="skill-tree-list">
              {skillNodes.map(node => <article className="skill-tree-node" key={node.id}><span>{Math.max(1, node.positionY === 0 ? 1 : Math.round(node.positionY / 180) + 1)}</span><strong>{skills.get(node.skillId) || 'Kỹ năng số'}</strong></article>)}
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
        return <CourseCard key={course.id} code={course.slug} title={course.title} meta={course.description || ''} progress={item?.completionPercentage || course.completionPercentage || 0} color={colors[index % colors.length]} imageUrl={course.imageUrl} onOpen={() => navigate(`/course/${course.id}`)} />
      })}</div>
    </section>
  </>
}
