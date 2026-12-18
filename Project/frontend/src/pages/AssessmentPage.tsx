import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiRequest } from '../api'
import { getMasteryRank } from '../skillMastery'
import './AssessmentPage.css'

interface AssessmentOption {
  id: string
  optionText: string
}

interface CurrentAssessment {
  done: boolean
  needsConfiguration?: boolean
  missingSkills?: { code: string; name: string; parent: { name: string } }[]
  attemptId?: string
  questionIndex?: number
  questionCount?: number
  progress?: { completed: number; total: number }
  results?: { skillId: string; progress: number; skill: { name: string } }[]
  question?: { id: string; questionText: string; questionType: 'single_choice' | 'multiple_choice'; options: AssessmentOption[]; selectedOptionIds: string[] } | null
}

export default function AssessmentPage() {
  const navigate = useNavigate()
  const [current, setCurrent] = useState<CurrentAssessment | null>(null)
  const [selectedOptionIds, setSelectedOptionIds] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const loadCurrent = useCallback(async () => {
    setError('')
    const response = await apiRequest<{ data: CurrentAssessment }>('/api/skill-assessments/current')
    setCurrent(response.data)
    setSelectedOptionIds(response.data.question?.selectedOptionIds || [])
  }, [])

  useEffect(() => {
    if (!localStorage.getItem('auth_token')) {
      navigate('/login', { replace: true })
      return
    }
    apiRequest<{ data: CurrentAssessment }>('/api/skill-assessments/current')
      .then(({ data }) => setCurrent(data))
      .catch(err => setError(err instanceof Error ? err.message : 'Không thể tải bài đánh giá'))
      .finally(() => setLoading(false))
  }, [navigate])

  async function answer() {
    if (!current?.attemptId || !current.question || !selectedOptionIds.length || saving) return
    setError('')
    setSaving(true)
    try {
      await apiRequest('/api/skill-assessments/answer', {
        method: 'POST',
        body: JSON.stringify({ attemptId: current.attemptId, questionId: current.question.id, optionIds: selectedOptionIds }),
      })
      await loadCurrent()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu câu trả lời')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <section className="assessment-page"><p>Đang tải bài đánh giá...</p></section>
  if (!current && error) return <section className="assessment-page"><div className="assessment-card"><p className="assessment-error" role="alert">{error}</p><button type="button" className="assessment-primary" onClick={() => { setLoading(true); loadCurrent().catch(err => setError(err instanceof Error ? err.message : 'Không thể tải bài đánh giá')).finally(() => setLoading(false)) }}>Thử lại</button></div></section>

  if (current?.done) {
    return (
      <section className="assessment-page">
        <div className="assessment-card assessment-complete">
          <span className="assessment-kicker">HOÀN TẤT ĐÁNH GIÁ</span>
          <h1>Bạn đã hoàn thành!</h1>
          <p>Kết quả của {current.progress?.completed ?? 0} kỹ năng thành phần đã được lưu. Bạn có thể xem năng lực số của mình trên biểu đồ.</p>
          {!!current.results?.length && <div className="assessment-result-list">{current.results.map(result => <div key={result.skillId}><strong>{result.skill.name}</strong><span>{result.progress}% · Rank {getMasteryRank(result.progress)}</span></div>)}</div>}
          <button type="button" className="assessment-primary" onClick={() => navigate('/')}>Xem biểu đồ năng lực</button>
        </div>
      </section>
    )
  }

  if (current?.needsConfiguration || !current?.question) {
    return <section className="assessment-page"><div className="assessment-card"><span className="assessment-kicker">CHƯA SẴN SÀNG</span><h1>Câu hỏi đang được chuẩn bị</h1><p className="assessment-intro">Bài đánh giá cần có câu hỏi được cấu hình cho tất cả kỹ năng thành phần. Vui lòng quay lại sau hoặc liên hệ quản trị viên.</p>{!!current?.missingSkills?.length && <ul className="assessment-missing-skills">{current.missingSkills.map(skill => <li key={skill.code}>{skill.parent.name} · {skill.name}</li>)}</ul>}<button type="button" className="assessment-secondary" onClick={() => navigate('/')}>Về trang chủ</button></div></section>
  }

  return (
    <section className="assessment-page">
      <div className="assessment-card">
        <div className="assessment-topline">
          <span className="assessment-kicker">ĐÁNH GIÁ NĂNG LỰC SỐ</span>
          <button type="button" className="assessment-later" onClick={() => navigate('/')}>Làm sau</button>
        </div>
        <h1>Khám phá mức độ thành thạo</h1>
        <p className="assessment-intro">Trả lời các câu hỏi để xác định mức độ thành thạo của bạn. Điểm mỗi câu được phân bổ cho những kỹ năng thành phần liên quan.</p>
        <div className="assessment-progress-copy">
          <span>Câu {current.questionIndex}/{current.questionCount}</span>
          <strong>{current.progress?.completed ?? 0}/{current.progress?.total ?? 0} kỹ năng đã đánh giá</strong>
        </div>
        <div className="assessment-progress-track" role="progressbar" aria-label="Tiến độ đánh giá" aria-valuemin={0} aria-valuemax={current.questionCount ?? 0} aria-valuenow={(current.questionIndex || 1) - 1}>
          <span style={{ width: `${current.questionCount ? (((current.questionIndex || 1) - 1) / current.questionCount * 100) : 0}%` }} />
        </div>
        <div className="assessment-question">
          <span>{current.question.questionType === 'multiple_choice' ? 'CHỌN TẤT CẢ ĐÁP ÁN ĐÚNG' : 'CHỌN MỘT ĐÁP ÁN'}</span>
          <h2>{current.question.questionText}</h2>
          <div className="assessment-option-list">{current.question.options.map(option => <label key={option.id} className={selectedOptionIds.includes(option.id) ? 'selected' : ''}><input type={current.question?.questionType === 'multiple_choice' ? 'checkbox' : 'radio'} name="assessment-answer" value={option.id} checked={selectedOptionIds.includes(option.id)} onChange={event => setSelectedOptionIds(ids => current.question?.questionType === 'multiple_choice' ? event.target.checked ? [...ids, option.id] : ids.filter(id => id !== option.id) : [option.id])} /><span>{option.optionText}</span></label>)}</div>
        </div>
        {error && <p className="assessment-error" role="alert">{error}</p>}
        <div className="assessment-answers">
          <button type="button" className="assessment-primary" disabled={saving || !selectedOptionIds.length} onClick={answer}>{saving ? 'Đang lưu...' : 'Gửi câu trả lời →'}</button>
        </div>
        <p className="assessment-footnote">Kỹ năng đã đánh giá được tự động lưu. Bạn có thể quay lại sau để tiếp tục.</p>
      </div>
    </section>
  )
}
