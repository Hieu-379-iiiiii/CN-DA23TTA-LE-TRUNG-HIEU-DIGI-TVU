import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { apiRequest } from '../api'
import type { Option, Question, Test } from '../types/database'
import './TestPage.css'

export default function TestPage() {
  const { testId } = useParams()
  const navigate = useNavigate()
  const [test, setTest] = useState<Test | null>(null)
  const [questions, setQuestions] = useState<(Question & { options: Option[] })[]>([])
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [result, setResult] = useState<number | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!testId) return
    Promise.all([
      apiRequest<{ data: Test }>(`/api/tests/${testId}`),
      apiRequest<{ data: Question[] }>(`/api/questions?limit=100`),
      apiRequest<{ data: Option[] }>(`/api/options?limit=100`),
    ]).then(([testResponse, questionResponse, optionResponse]) => {
      setTest(testResponse.data)
      setQuestions(questionResponse.data.filter(q => q.testId === testId).map(q => ({
        ...q,
        options: optionResponse.data.filter(option => option.questionId === q.id),
      })))
    }).catch(err => setError(err instanceof Error ? err.message : 'Không thể tải bài kiểm tra'))
  }, [testId])

  const submit = () => {
    if (!questions.length) return
    const correct = questions.filter(question => {
      const selected = question.options.find(option => option.id === answers[question.id])
      return selected?.isCorrect
    }).length
    setResult(Math.round(correct / questions.length * 100))
  }

  if (error || !test) return <section className="detail-state"><h1>{error || 'Đang tải bài kiểm tra...'}</h1><button type="button" onClick={() => navigate(-1)}>← Quay lại</button></section>

  return <article className="test-detail">
    <button type="button" className="detail-back" onClick={() => navigate(-1)}>← Quay lại</button>
    <header><span className="eyebrow">Bài kiểm tra</span><h1>{test.title}</h1><p>Điểm đạt: {test.passingScore ?? 70}%</p></header>
    {result !== null && <section className="test-result panel"><strong>{result}%</strong><p>{result >= (test.passingScore ?? 70) ? 'Bạn đã đạt yêu cầu.' : 'Bạn chưa đạt điểm yêu cầu. Hãy thử lại.'}</p><button type="button" onClick={() => { setAnswers({}); setResult(null) }}>Làm lại</button></section>}
    <section className="test-questions panel">
      {questions.map((question, index) => <fieldset key={question.id}><legend><span>{index + 1}</span>{question.questionText}</legend>
        {question.options.map(option => <label key={option.id}><input type="radio" name={question.id} checked={answers[question.id] === option.id} onChange={() => setAnswers(current => ({ ...current, [question.id]: option.id }))} /><span>{option.optionText}</span></label>)}
      </fieldset>)}
      {!questions.length && <p className="course-empty">Bài kiểm tra chưa có câu hỏi.</p>}
      {questions.length > 0 && <button type="button" className="test-submit" disabled={Object.keys(answers).length !== questions.length} onClick={submit}>Nộp bài</button>}
    </section>
  </article>
}
