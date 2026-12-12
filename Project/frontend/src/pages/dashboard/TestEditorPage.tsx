import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { apiRequest } from '../../api'
import RichTextEditor from '../../components/RichTextEditor'
import type { Course, User } from '../../types/database'
import './TestEditorPage.css'

type OptionDraft = { id?: string; optionText: string; isCorrect: boolean }
type QuestionDraft = { id?: string; questionText: string; questionType: 'single_choice' | 'multiple_choice'; points: number; options: OptionDraft[] }
type TestDraft = { title: string; description: string; courseId: string; passingScore: number; randomizeQuestions: boolean; retakePolicy: 'unlimited' | 'cooldown' | 'one_attempt'; cooldownMinutes: number; questions: QuestionDraft[] }

export default function TestEditorPage() {
  const { testId } = useParams()
  const navigate = useNavigate()
  const isNew = !testId || testId === 'new'
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [courses, setCourses] = useState<Course[]>([])
  const [checking, setChecking] = useState(true)
  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [draft, setDraft] = useState<TestDraft>({ title: '', description: '', courseId: '', passingScore: 70, randomizeQuestions: false, retakePolicy: 'unlimited', cooldownMinutes: 0, questions: [] })

  useEffect(() => {
    apiRequest<{ data: User }>('/api/users/me').then(({ data }) => setCurrentUser(data)).catch(() => setCurrentUser(null)).finally(() => setChecking(false))
    apiRequest<{ data: Course[] }>('/api/courses?limit=100').then(({ data }) => setCourses(data)).catch(() => setCourses([]))
  }, [])

  useEffect(() => {
    if (isNew) return
    apiRequest<{ data: TestDraft }>(`/api/tests/${testId}`).then(({ data }) => setDraft({
      title: data.title || '', description: data.description || '', courseId: data.courseId || '', passingScore: data.passingScore || 70,
      randomizeQuestions: Boolean(data.randomizeQuestions), retakePolicy: data.retakePolicy || 'unlimited', cooldownMinutes: data.cooldownMinutes || 0,
      questions: (data.questions || []).map(question => ({ ...question, questionText: question.questionText || '', points: question.points || 1, options: question.options || [] })),
    })).catch(loadError => setError(loadError instanceof Error ? loadError.message : 'Không thể tải bài kiểm tra')).finally(() => setLoading(false))
  }, [isNew, testId])

  if (checking) return <div className="test-editor-loading">Đang kiểm tra quyền truy cập...</div>
  if (!currentUser || currentUser.role !== 'admin') return <Navigate to="/" replace />

  function updateQuestion(index: number, patch: Partial<QuestionDraft>) {
    setDraft(current => ({ ...current, questions: current.questions.map((question, i) => i === index ? { ...question, ...patch } : question) }))
  }

  function updateOption(questionIndex: number, optionIndex: number, patch: Partial<OptionDraft>) {
    setDraft(current => ({ ...current, questions: current.questions.map((question, i) => i === questionIndex ? { ...question, options: question.options.map((option, oi) => oi === optionIndex ? { ...option, ...patch } : option) } : question) }))
  }

  function addQuestion() {
    setDraft(current => ({ ...current, questions: [...current.questions, { questionText: '', questionType: 'single_choice', points: 1, options: [{ optionText: '', isCorrect: true }, { optionText: '', isCorrect: false }] }] }))
  }

  function moveQuestion(index: number, direction: -1 | 1) {
    setDraft(current => {
      const next = [...current.questions]
      const target = index + direction
      if (target < 0 || target >= next.length) return current
      ;[next[index], next[target]] = [next[target], next[index]]
      return { ...current, questions: next }
    })
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!draft.title.trim() || !draft.courseId) { setError('Vui lòng nhập tiêu đề và chọn khóa học.'); return }
    if (!draft.questions.length) { setError('Hãy thêm ít nhất một câu hỏi.'); return }
    setSaving(true); setError('')
    try {
      if (isNew) await apiRequest('/api/tests', { method: 'POST', body: JSON.stringify(draft) })
      else await apiRequest(`/api/tests/${testId}`, { method: 'PUT', body: JSON.stringify(draft) })
      navigate('/dashboard?entity=tests')
    } catch (saveError) { setError(saveError instanceof Error ? saveError.message : 'Không thể lưu bài kiểm tra') }
    finally { setSaving(false) }
  }

  async function deleteTest() {
    if (!testId || isNew || !window.confirm('Xóa bài kiểm tra này?')) return
    try { await apiRequest(`/api/tests/${testId}`, { method: 'DELETE' }); navigate('/dashboard?entity=tests') }
    catch (deleteError) { setError(deleteError instanceof Error ? deleteError.message : 'Không thể xóa bài kiểm tra') }
  }

  return <div className="test-editor-page">
    <aside className="test-editor-sidebar"><button type="button" onClick={() => navigate('/dashboard?entity=tests')}>← Quay lại CMS</button></aside>
    <main className="test-editor-main">
      <header className="test-editor-header"><div><span>ĐÁNH GIÁ HỌC TẬP</span><h1>{isNew ? 'Tạo bài kiểm tra' : 'Chỉnh sửa bài kiểm tra'}</h1></div>{!isNew && <button type="button" className="test-editor-delete" onClick={deleteTest}>Xóa bài kiểm tra</button>}</header>
      {loading ? <p>Đang tải...</p> : <form onSubmit={save} className="test-editor-form">
        {error && <p className="test-editor-error">{error}</p>}
        <section className="test-editor-section test-editor-basics">
          <label>Tiêu đề<input value={draft.title} onChange={event => setDraft({ ...draft, title: event.target.value })} required /></label>
          <label>Khóa học<select value={draft.courseId} onChange={event => setDraft({ ...draft, courseId: event.target.value })} required><option value="">Chọn khóa học</option>{courses.map(course => <option key={course.id} value={course.id}>{course.title}</option>)}</select></label>
          <label>Điểm đạt (%)<input type="number" min="0" max="100" value={draft.passingScore} onChange={event => setDraft({ ...draft, passingScore: Number(event.target.value) })} /></label>
          <div className="test-editor-description"><RichTextEditor label="Mô tả bài kiểm tra" value={draft.description} onChange={description => setDraft({ ...draft, description })} placeholder="Mô tả mục tiêu, hướng dẫn làm bài..." /></div>
        </section>
        <section className="test-editor-section">
          <div className="test-editor-settings"><label><input type="checkbox" checked={draft.randomizeQuestions} onChange={event => setDraft({ ...draft, randomizeQuestions: event.target.checked })} /> Randomize câu hỏi</label>
          <label>Chính sách làm lại<select value={draft.retakePolicy} onChange={event => setDraft({ ...draft, retakePolicy: event.target.value as TestDraft['retakePolicy'] })}><option value="unlimited">Không giới hạn</option><option value="cooldown">Chờ sau mỗi lần nộp</option><option value="one_attempt">Chỉ một lần</option></select></label>
          {draft.retakePolicy === 'cooldown' && <label>Thời gian chờ (phút)<input type="number" min="0" value={draft.cooldownMinutes} onChange={event => setDraft({ ...draft, cooldownMinutes: Number(event.target.value) })} /></label>}</div>
        </section>
        <section className="test-editor-section"><div className="test-editor-section-heading"><div><span>CÂU HỎI</span><h2>{draft.questions.length} câu</h2></div><button type="button" onClick={addQuestion}>+ Thêm câu hỏi</button></div>
          <div className="test-editor-questions">{draft.questions.map((question, qi) => <article className="test-editor-question" key={question.id || qi}>
            <div className="question-heading"><strong>Câu {qi + 1}</strong><div><button type="button" onClick={() => moveQuestion(qi, -1)} disabled={qi === 0}>↑</button><button type="button" onClick={() => moveQuestion(qi, 1)} disabled={qi === draft.questions.length - 1}>↓</button><button type="button" className="danger" onClick={() => setDraft({ ...draft, questions: draft.questions.filter((_, i) => i !== qi) })}>Xóa</button></div></div>
            <div className="question-meta"><label>Loại câu hỏi<select value={question.questionType} onChange={event => updateQuestion(qi, { questionType: event.target.value as QuestionDraft['questionType'] })}><option value="single_choice">Một đáp án</option><option value="multiple_choice">Nhiều đáp án</option></select></label><label>Điểm<input type="number" min="0" value={question.points} onChange={event => updateQuestion(qi, { points: Number(event.target.value) })} /></label></div>
            <RichTextEditor label="Nội dung câu hỏi" value={question.questionText} onChange={questionText => updateQuestion(qi, { questionText })} placeholder="Nhập nội dung câu hỏi" />
            <div className="test-editor-options">{question.options.map((option, oi) => <div className="test-editor-option" key={option.id || oi}><input type={question.questionType === 'single_choice' ? 'radio' : 'checkbox'} name={`correct-${qi}`} checked={option.isCorrect} onChange={event => {
              const checked = event.target.checked
              setDraft(current => ({ ...current, questions: current.questions.map((q, i) => i !== qi ? q : { ...q, options: q.options.map((o, oi2) => question.questionType === 'single_choice' ? { ...o, isCorrect: oi2 === oi } : oi2 === oi ? { ...o, isCorrect: checked } : o) }) }))
            }} /><RichTextEditor value={option.optionText} onChange={optionText => updateOption(qi, oi, { optionText })} placeholder="Nội dung đáp án" /><button type="button" onClick={() => updateQuestion(qi, { options: question.options.filter((_, i) => i !== oi) })}>×</button></div>)}</div>
            <button type="button" className="add-option" onClick={() => updateQuestion(qi, { options: [...question.options, { optionText: '', isCorrect: false }] })}>+ Thêm đáp án</button>
          </article>)}</div>
        </section>
        <div className="test-editor-actions"><button type="button" onClick={() => navigate('/dashboard?entity=tests')}>Hủy</button><button type="submit" disabled={saving}>{saving ? 'Đang lưu...' : 'Lưu bài kiểm tra'}</button></div>
      </form>}
    </main>
  </div>
}
