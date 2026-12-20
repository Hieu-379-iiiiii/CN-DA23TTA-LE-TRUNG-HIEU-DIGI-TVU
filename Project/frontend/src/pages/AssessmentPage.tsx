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
  question?: {
    id: string
    questionText: string
    questionType: 'single_choice'
    options: AssessmentOption[]
    selectedOptionId: string
  } | null
}

const OPTION_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

export default function AssessmentPage() {
  const navigate = useNavigate()
  const [current, setCurrent] = useState<CurrentAssessment | null>(null)
  const [selectedOptionId, setSelectedOptionId] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const loadCurrent = useCallback(async () => {
    setError('')
    const response = await apiRequest<{ data: CurrentAssessment }>('/api/skill-assessments/current')
    setCurrent(response.data)
    setSelectedOptionId(response.data.question?.selectedOptionId || '')
  }, [])

  useEffect(() => {
    if (!localStorage.getItem('auth_token')) {
      navigate('/login', { replace: true })
      return
    }
    apiRequest<{ data: CurrentAssessment }>('/api/skill-assessments/current')
      .then(({ data }) => {
        setCurrent(data)
        setSelectedOptionId(data.question?.selectedOptionId || '')
      })
      .catch(err => setError(err instanceof Error ? err.message : 'Không thể tải bài đánh giá'))
      .finally(() => setLoading(false))
  }, [navigate])

  async function answer() {
    if (!current?.attemptId || !current.question || !selectedOptionId || saving) return
    setError('')
    setSaving(true)
    try {
      await apiRequest('/api/skill-assessments/answer', {
        method: 'POST',
        body: JSON.stringify({
          attemptId: current.attemptId,
          questionId: current.question.id,
          optionId: selectedOptionId,
        }),
      })
      await loadCurrent()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu câu trả lời')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <section className="assessment-page">
        <div className="assessment-card assessment-loading">
          <div className="assessment-spinner" aria-hidden="true" />
          <p>Đang tải bài đánh giá...</p>
        </div>
      </section>
    )
  }

  if (!current && error) {
    return (
      <section className="assessment-page">
        <div className="assessment-card">
          <p className="assessment-error" role="alert">{error}</p>
          <button
            type="button"
            className="assessment-primary"
            onClick={() => {
              setLoading(true)
              loadCurrent()
                .catch(err => setError(err instanceof Error ? err.message : 'Không thể tải bài đánh giá'))
                .finally(() => setLoading(false))
            }}
          >
            Thử lại
          </button>
        </div>
      </section>
    )
  }

  if (current?.done) {
    return (
      <section className="assessment-page">
        <div className="assessment-card assessment-complete">
          <div className="assessment-complete-icon" aria-hidden="true">✓</div>
          <span className="assessment-kicker">HOÀN TẤT ĐÁNH GIÁ</span>
          <h1>Bạn đã hoàn thành!</h1>
          <p>
            Kết quả của {current.progress?.completed ?? 0} kỹ năng thành phần đã được lưu.
            Bạn có thể xem năng lực số của mình trên biểu đồ.
          </p>

          {!!current.results?.length && (
            <div className="assessment-result-list">
              {current.results.map(result => (
                <div className="assessment-result-item" key={result.skillId}>
                  <div className="assessment-result-head">
                    <strong>{result.skill.name}</strong>
                    <span>{result.progress}% · Bậc {getMasteryRank(result.progress)}</span>
                  </div>
                  <div className="assessment-result-bar">
                    <span style={{ width: `${Math.min(100, Math.max(0, result.progress))}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}

          <button type="button" className="assessment-primary" onClick={() => navigate('/')}>
            Xem biểu đồ năng lực
          </button>
        </div>
      </section>
    )
  }

  if (current?.needsConfiguration || !current?.question) {
    return (
      <section className="assessment-page">
        <div className="assessment-card">
          <span className="assessment-kicker">CHƯA SẴN SÀNG</span>
          <h1>Câu hỏi đang được chuẩn bị</h1>
          <p className="assessment-intro">
            Bài đánh giá cần có câu hỏi được cấu hình cho tất cả kỹ năng thành phần.
            Vui lòng quay lại sau hoặc liên hệ quản trị viên.
          </p>
          {!!current?.missingSkills?.length && (
            <ul className="assessment-missing-skills">
              {current.missingSkills.map(skill => (
                <li key={skill.code}>
                  {skill.parent.name} · {skill.name}
                </li>
              ))}
            </ul>
          )}
          <button type="button" className="assessment-secondary" onClick={() => navigate('/')}>
            Về trang chủ
          </button>
        </div>
      </section>
    )
  }

  const questionCount = current.questionCount ?? 0
  const currentIndex = current.questionIndex ?? 1
  const progressPercent = questionCount ? Math.round(((currentIndex - 1) / questionCount) * 100) : 0

  return (
    <section className="assessment-page">
      <div className="assessment-card">
        <div className="assessment-topline">
          <span className="assessment-kicker">ĐÁNH GIÁ NĂNG LỰC SỐ</span>
          <button type="button" className="assessment-later" onClick={() => navigate('/')}>
            Làm sau
          </button>
        </div>

        <h1>Khám phá mức độ thành thạo</h1>
        <p className="assessment-intro">
          Trả lời các câu hỏi để xác định mức độ thành thạo của bạn.
          Câu hỏi và thứ tự đáp án được xáo trộn cho mỗi lượt. Kết quả từng kỹ năng luôn nằm trong thang 0–100%.
        </p>

        <div className="assessment-scoring-note">
          <strong>Khảo sát năng lực theo mức độ</strong>
          <span>Điểm mỗi lựa chọn được tính trực tiếp trên thang 0–100 và phân bổ theo trọng số cho các kỹ năng liên quan.</span>
        </div>

        <div className="assessment-progress">
          <div className="assessment-progress-copy">
            <span>
              Câu <strong>{currentIndex}/{questionCount}</strong> ({progressPercent}%)
            </span>
            <strong>
              {current.progress?.completed ?? 0}/{current.progress?.total ?? 0} kỹ năng đã đánh giá
            </strong>
          </div>
          <div
            className="assessment-progress-track"
            role="progressbar"
            aria-label="Tiến độ đánh giá"
            aria-valuemin={0}
            aria-valuemax={questionCount}
            aria-valuenow={currentIndex - 1}
          >
            <span style={{ width: `${progressPercent}%` }} />
          </div>
        </div>

        <div className="assessment-question">
          <span className="assessment-question-type">CHỌN MỘT ĐÁP ÁN</span>
          <h2>{current.question.questionText}</h2>

          <div className="assessment-option-list">
            {current.question.options.map((option, index) => {
              const isSelected = selectedOptionId === option.id
              return (
                <label key={option.id} className={isSelected ? 'selected' : ''}>
                  <input
                    type="radio"
                    name="assessment-answer"
                    value={option.id}
                    checked={isSelected}
                    onChange={() => setSelectedOptionId(option.id)}
                  />
                  <span className="assessment-option-badge" aria-hidden="true">
                    {OPTION_LETTERS[index] ?? index + 1}
                  </span>
                  <span>{option.optionText}</span>
                </label>
              )
            })}
          </div>
        </div>

        {error && <p className="assessment-error" role="alert">{error}</p>}

        <div className="assessment-answers">
          <p className="assessment-footnote">
            Kỹ năng đã đánh giá được tự động lưu. Bạn có thể quay lại sau để tiếp tục.
          </p>
          <button
            type="button"
            className="assessment-primary"
            disabled={saving || !selectedOptionId}
            onClick={answer}
          >
            {saving ? 'Đang lưu...' : 'Gửi câu trả lời →'}
          </button>
        </div>
      </div>
    </section>
  )
}