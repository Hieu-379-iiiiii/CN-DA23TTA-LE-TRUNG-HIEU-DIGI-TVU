import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { apiRequest } from '../api'
import { sanitizePostHtml } from '../html'
import './TestPage.css'

type Option = { id: string; optionText: string }
type Question = { id: string; questionText: string; questionType: 'single_choice' | 'multiple_choice'; points: number; options: Option[] }
type TestDetail = { id: string; title: string; description?: string; passingScore?: number; retakePolicy: string; cooldownMinutes: number; questions: Question[] }
type AttemptAnswer = { questionId: string; optionIds: string[]; flagged: boolean }
type Attempt = { id: string; attemptNumber: number; status: 'in_progress' | 'submitted'; startedAt: string; submittedAt?: string; finalScore?: number; totalPossibleScore: number; randomizedQuestionIds: string[] }

export default function TestPage() {
  const { testId } = useParams()
  const navigate = useNavigate()
  const [test, setTest] = useState<TestDetail | null>(null)
  const [attempt, setAttempt] = useState<Attempt | null>(null)
  const [answers, setAnswers] = useState<Record<string, string[]>>({})
  const [flags, setFlags] = useState<Record<string, boolean>>({})
  const [current, setCurrent] = useState(0)
  const [result, setResult] = useState<{ percentage: number; earnedScore: number; totalPossibleScore: number } | null>(null)
  const [history, setHistory] = useState<Attempt[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [review, setReview] = useState(false)
  const [searchParams] = useSearchParams()
  const courseId = searchParams.get('courseId') || undefined

  useEffect(() => {
    if (!testId) return
    Promise.all([
      apiRequest<{ data: TestDetail }>(`/api/tests/${testId}`),
      apiRequest<{ data: Attempt }>(`/api/tests/${testId}/start`, { method: 'POST', body: JSON.stringify(courseId ? { courseId } : {}) }),
      apiRequest<{ data: Attempt[] }>(`/api/tests/${testId}/attempts`),
    ]).then(async ([testResponse, startResponse, historyResponse]) => {
      setTest(testResponse.data)
      setAttempt(startResponse.data)
      setHistory(historyResponse.data)
      if (startResponse.data.status === 'submitted') {
        setResult({ percentage: 0, earnedScore: Number(startResponse.data.finalScore || 0), totalPossibleScore: Number(startResponse.data.totalPossibleScore || 0) })
      } else {
        try {
          const detail = await apiRequest<{ data: Attempt & { answers: AttemptAnswer[] } }>(`/api/test-attempts/${startResponse.data.id}`)
          const answerMap: Record<string, string[]> = {}
          const flagMap: Record<string, boolean> = {}
          detail.data.answers.forEach(answer => { answerMap[answer.questionId] = answer.optionIds.map(String); flagMap[answer.questionId] = answer.flagged })
          setAnswers(answerMap); setFlags(flagMap)
        } catch { /* attempt can start with no saved answers */ }
      }
    }).catch(loadError => setError(loadError instanceof Error ? loadError.message : 'Không thể mở bài kiểm tra')).finally(() => setLoading(false))
  }, [testId, courseId])

  if (loading) return <section className="detail-state"><h1>Đang tải bài kiểm tra...</h1></section>
  if (error) return <section className="detail-state"><h1>{error}</h1><button type="button" onClick={() => navigate(-1)}>← Quay lại</button></section>
  if (!test) return null

  const randomized = Array.isArray(attempt?.randomizedQuestionIds) ? attempt.randomizedQuestionIds : test.questions.map(question => question.id)
  const questions = randomized.map(id => test.questions.find(question => question.id === id)).filter((question): question is Question => Boolean(question))
  const question = questions[current]
  const answeredCount = questions.filter(item => (answers[item.id] || []).length > 0).length
  const flaggedCount = questions.filter(item => flags[item.id]).length

  async function chooseOption(questionId: string, optionId: string, questionType: string) {
    const next = questionType === 'single_choice' ? [optionId] : (answers[questionId] || []).includes(optionId) ? (answers[questionId] || []).filter(id => id !== optionId) : [...(answers[questionId] || []), optionId]
    setAnswers(currentAnswers => ({ ...currentAnswers, [questionId]: next }))
    if (!attempt) return
    try { await apiRequest(`/api/test-attempts/${attempt.id}/answers`, { method: 'PATCH', body: JSON.stringify({ questionId, optionIds: next }) }) }
    catch (saveError) { setError(saveError instanceof Error ? saveError.message : 'Không thể lưu đáp án') }
  }

  async function toggleFlag() {
    if (!question || !attempt) return
    const next = !flags[question.id]
    setFlags(currentFlags => ({ ...currentFlags, [question.id]: next }))
    try { await apiRequest(`/api/test-attempts/${attempt.id}/flag`, { method: 'PATCH', body: JSON.stringify({ questionId: question.id, flagged: next }) }) }
    catch (saveError) { setError(saveError instanceof Error ? saveError.message : 'Không thể lưu đánh dấu') }
  }

  async function submitTest() {
    if (!attempt) return
    try {
      const response = await apiRequest<{ data: { percentage: number; earnedScore: number; totalPossibleScore: number } }>(`/api/test-attempts/${attempt.id}/submit`, { method: 'POST', body: JSON.stringify(courseId ? { courseId } : {}) })
      setResult(response.data)
      setAttempt(currentAttempt => currentAttempt ? { ...currentAttempt, status: 'submitted' } : currentAttempt)
      setReview(false)
      apiRequest<{ data: Attempt[] }>(`/api/tests/${testId}/attempts`).then(({ data }) => setHistory(data)).catch(() => undefined)
    } catch (submitError) { setError(submitError instanceof Error ? submitError.message : 'Không thể nộp bài') }
  }

  if (result) return <article className="test-detail"><button type="button" className="detail-back" onClick={() => navigate(-1)}>← Quay lại</button><section className="test-result panel"><span className="eyebrow">Kết quả</span><strong>{result.percentage}%</strong><p>{result.earnedScore} / {result.totalPossibleScore} điểm · Điểm đạt {test.passingScore ?? 70}%</p><p>{result.percentage >= (test.passingScore ?? 70) ? 'Bạn đã đạt yêu cầu.' : 'Bạn chưa đạt điểm yêu cầu.'}</p></section><section className="panel test-history"><h2>Lịch sử làm bài</h2>{history.map(item => <div key={item.id}><strong>Lần {item.attemptNumber}</strong><span>{item.status === 'submitted' ? `${Number(item.finalScore || 0)} / ${Number(item.totalPossibleScore || 0)} điểm` : 'Đang làm'}</span></div>)}</section></article>

  if (review) return <article className="test-detail"><button type="button" className="detail-back" onClick={() => setReview(false)}>← Quay lại câu hỏi</button><header><span className="eyebrow">Xem lại</span><h1>{test.title}</h1></header><section className="panel test-review">{questions.map((item, index) => <button type="button" key={item.id} className={flags[item.id] ? 'flagged' : ''} onClick={() => { setCurrent(index); setReview(false) }}><span>{index + 1}</span><strong dangerouslySetInnerHTML={{ __html: sanitizePostHtml(item.questionText) }} /><small>{(answers[item.id] || []).length ? 'Đã trả lời' : 'Chưa trả lời'}{flags[item.id] ? ' · ⚑ Cần xem lại' : ''}</small></button>)}</section><button type="button" className="test-submit" onClick={submitTest}>Nộp bài</button></article>

  if (!question) return <section className="detail-state"><h1>Bài kiểm tra chưa có câu hỏi.</h1></section>

  return <article className="test-detail">
    <button type="button" className="detail-back" onClick={() => navigate(-1)}>← Quay lại</button>
    <header><span className="eyebrow">Bài kiểm tra · Lần {attempt?.attemptNumber || 1}</span><h1>{test.title}</h1>{test.description && <div dangerouslySetInnerHTML={{ __html: sanitizePostHtml(test.description) }} />}</header>
    <section className="test-progress"><div><strong>{answeredCount}</strong><span>Đã trả lời</span></div><div><strong>{questions.length - answeredCount}</strong><span>Chưa trả lời</span></div><div className="flagged-stat"><strong>{flaggedCount}</strong><span>Đánh dấu</span></div><div><strong>{current + 1}/{questions.length}</strong><span>Câu hiện tại</span></div></section>
    <section className="test-questions panel">
      <div className="question-toolbar"><span>Câu {current + 1} · {question.points} điểm</span><button type="button" className={flags[question.id] ? 'flag-button active' : 'flag-button'} onClick={toggleFlag}>⚑ {flags[question.id] ? 'Bỏ đánh dấu' : 'Đánh dấu xem lại'}</button></div>
      <fieldset className={flags[question.id] ? 'question-fieldset flagged' : 'question-fieldset'}><legend dangerouslySetInnerHTML={{ __html: sanitizePostHtml(question.questionText) }} />
        {question.options.map(option => <label key={option.id}><input type={question.questionType === 'single_choice' ? 'radio' : 'checkbox'} name={question.id} checked={(answers[question.id] || []).includes(option.id)} onChange={() => chooseOption(question.id, option.id, question.questionType)} /><span dangerouslySetInnerHTML={{ __html: sanitizePostHtml(option.optionText) }} /></label>)}
      </fieldset>
      <nav className="test-navigation"><button type="button" disabled={current === 0} onClick={() => setCurrent(value => value - 1)}>← Câu trước</button><div className="question-dots">{questions.map((item, index) => <button type="button" key={item.id} className={`${index === current ? 'active' : ''} ${flags[item.id] ? 'flagged' : ''}`} onClick={() => setCurrent(index)}>{index + 1}</button>)}</div>{current < questions.length - 1 ? <button type="button" onClick={() => setCurrent(value => value + 1)}>Câu sau →</button> : <button type="button" className="review-button" onClick={() => setReview(true)}>Xem lại bài</button>}</nav>
    </section>
  </article>
}
