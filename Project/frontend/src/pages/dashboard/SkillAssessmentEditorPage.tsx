import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { apiRequest } from '../../api'
import { masteryRankRanges } from '../../skillMastery'
import './SkillAssessmentEditorPage.css'

interface Skill {
  id: string
  code: string
  name: string
  children: Skill[]
}

interface AssessmentOption {
  id?: string
  optionText: string
  isCorrect: boolean
  score: number
}

interface SkillPoint {
  skillId: string
  points: number
  skill?: { id: string; code: string; name: string; parent?: { name: string } | null }
}

interface AssessmentQuestion {
  id: string
  questionText: string
  questionType: 'single_choice' | 'multiple_choice'
  position: number
  options: AssessmentOption[]
  skillPoints: SkillPoint[]
}

type Draft = Omit<AssessmentQuestion, 'id'>
const emptyDraft: Draft = {
  questionText: '', questionType: 'single_choice', position: 0,
  options: [{ optionText: '', isCorrect: true, score: 1 }, { optionText: '', isCorrect: false, score: 0 }],
  skillPoints: [{ skillId: '', points: 1 }],
}

export default function SkillAssessmentEditorPage() {
  const [skills, setSkills] = useState<Skill[]>([])
  const [questions, setQuestions] = useState<AssessmentQuestion[]>([])
  const [draft, setDraft] = useState<Draft>(emptyDraft)
  const [editingId, setEditingId] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const allSubskills = useMemo(() => skills.flatMap(sector => sector.children), [skills])
  const mappedSkillIds = new Set(questions.flatMap(question => question.skillPoints.map(mapping => mapping.skillId)))
  const uncoveredSkills = allSubskills.filter(skill => !mappedSkillIds.has(skill.id))

  async function loadData() {
    setLoading(true)
    try {
      const [skillResponse, questionResponse] = await Promise.all([
        apiRequest<{ data: Skill[] }>('/api/skills/sectors'),
        apiRequest<{ data: AssessmentQuestion[] }>('/api/skill-assessments/questions'),
      ])
      setSkills(skillResponse.data)
      setQuestions(questionResponse.data)
      setError('')
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Không thể tải dữ liệu')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    Promise.all([
      apiRequest<{ data: Skill[] }>('/api/skills/sectors'),
      apiRequest<{ data: AssessmentQuestion[] }>('/api/skill-assessments/questions'),
    ]).then(([skillResponse, questionResponse]) => {
      setSkills(skillResponse.data)
      setQuestions(questionResponse.data)
      setDraft(current => ({ ...current, skillPoints: current.skillPoints.map(mapping => ({ ...mapping, skillId: mapping.skillId || skillResponse.data[0]?.children[0]?.id || '' })) }))
      setError('')
    }).catch(loadError => {
      setError(loadError instanceof Error ? loadError.message : 'Không thể tải dữ liệu')
    }).finally(() => setLoading(false))
  }, [])

  function resetEditor() {
    setEditingId('')
    setDraft({ ...emptyDraft, skillPoints: [{ skillId: allSubskills[0]?.id || '', points: 1 }] })
    setError('')
  }

  function editQuestion(question: AssessmentQuestion) {
    setEditingId(question.id)
    setDraft({
      questionText: question.questionText,
      questionType: question.questionType,
      position: question.position,
      options: question.options.map(option => ({ id: option.id, optionText: option.optionText, isCorrect: option.isCorrect, score: option.score ?? (option.isCorrect ? 1 : 0) })),
      skillPoints: question.skillPoints.map(({ skillId, points }) => ({ skillId, points })),
    })
    setError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function setOption(index: number, patch: Partial<AssessmentOption>) {
    setDraft(current => ({ ...current, options: current.options.map((option, i) => i === index ? { ...option, ...patch } : option) }))
  }

  function setSkillPoint(index: number, patch: Partial<SkillPoint>) {
    setDraft(current => ({ ...current, skillPoints: current.skillPoints.map((mapping, i) => i === index ? { ...mapping, ...patch } : mapping) }))
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!draft.questionText.trim()) { setError('Nhập nội dung câu hỏi.'); return }
    if (draft.options.length < 2 || draft.options.some(option => !option.optionText.trim())) { setError('Cần ít nhất hai lựa chọn có nội dung.'); return }
    if (!draft.options.some(option => option.isCorrect) || (draft.questionType === 'single_choice' && draft.options.filter(option => option.isCorrect).length !== 1)) {
      setError(draft.questionType === 'single_choice' ? 'Chọn đúng một đáp án đúng.' : 'Chọn ít nhất một đáp án đúng.')
      return
    }
    if (draft.options.some(option => !Number.isInteger(option.score) || option.score < 0 || option.score > 100)) { setError('Điểm mỗi lựa chọn phải là số nguyên từ 0 đến 100.'); return }
    if (!draft.options.some(option => option.isCorrect && option.score > 0)) { setError('Ít nhất một đáp án đúng phải có điểm lớn hơn 0.'); return }
    if (!draft.skillPoints.length || draft.skillPoints.some(item => !item.skillId || item.points < 1) || new Set(draft.skillPoints.map(item => item.skillId)).size !== draft.skillPoints.length) {
      setError('Gán điểm cho ít nhất một kỹ năng thành phần; mỗi kỹ năng chỉ được chọn một lần.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const path = editingId ? `/api/skill-assessments/questions/${editingId}` : '/api/skill-assessments/questions'
      await apiRequest(path, { method: editingId ? 'PUT' : 'POST', body: JSON.stringify(draft) })
      resetEditor()
      await loadData()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Không thể lưu câu hỏi')
    } finally {
      setSaving(false)
    }
  }

  async function deleteQuestion(question: AssessmentQuestion) {
    if (!window.confirm('Xóa câu hỏi này khỏi bài đánh giá?')) return
    try {
      await apiRequest(`/api/skill-assessments/questions/${question.id}`, { method: 'DELETE' })
      if (editingId === question.id) resetEditor()
      await loadData()
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Không thể xóa câu hỏi')
    }
  }

  return <div className="assessment-cms-page">
    <header className="assessment-cms-header"><div><span>NGÂN HÀNG ĐÁNH GIÁ RIÊNG</span><h1>Câu hỏi đánh giá kỹ năng</h1></div></header>
    <div className="assessment-cms-grid">
      <form className="assessment-cms-form" onSubmit={save}>
        <div className="assessment-cms-form-heading"><span>{editingId ? 'CHỈNH SỬA CÂU HỎI' : 'NGÂN HÀNG CÂU HỎI'}</span><h2>{editingId ? 'Cập nhật câu hỏi' : 'Thêm câu hỏi'}</h2></div>
        {error && <p className="assessment-cms-error" role="alert">{error}</p>}
        <label>Nội dung câu hỏi<textarea rows={4} required value={draft.questionText} onChange={event => setDraft(current => ({ ...current, questionText: event.target.value }))} placeholder="Nhập câu hỏi" /></label>
        <div className="assessment-cms-row">
          <label>Loại câu hỏi<select value={draft.questionType} onChange={event => setDraft(current => ({ ...current, questionType: event.target.value as Draft['questionType'], options: current.options.map((option, index) => ({ ...option, isCorrect: event.target.value === 'single_choice' ? index === current.options.findIndex(item => item.isCorrect) : option.isCorrect })) }))}><option value="single_choice">Một đáp án</option><option value="multiple_choice">Nhiều đáp án</option></select></label>
          <label>Thứ tự<input type="number" min="0" value={draft.position} onChange={event => setDraft(current => ({ ...current, position: Number(event.target.value) }))} /></label>
        </div>
        <div className="assessment-cms-section-heading"><div><strong>Các lựa chọn trả lời</strong><small>Đánh dấu đáp án tối đa điểm và đặt điểm riêng cho từng lựa chọn</small></div><button type="button" onClick={() => setDraft(current => ({ ...current, options: [...current.options, { optionText: '', isCorrect: false, score: 0 }] }))}>+ Thêm đáp án</button></div>
        {draft.options.map((option, index) => <div className="assessment-cms-option" key={index}><input type={draft.questionType === 'single_choice' ? 'radio' : 'checkbox'} name="correct-answer" checked={option.isCorrect} onChange={event => setOption(index, { isCorrect: event.target.checked })} aria-label="Đáp án tối đa điểm" /><input value={option.optionText} onChange={event => setOption(index, { optionText: event.target.value })} placeholder={`Nội dung đáp án ${index + 1}`} required /><label>Điểm<input type="number" min="0" max="100" step="1" required value={option.score} onChange={event => setOption(index, { score: Number(event.target.value) })} aria-label={`Điểm đáp án ${index + 1}`} /></label><button type="button" onClick={() => setDraft(current => ({ ...current, options: current.options.filter((_, i) => i !== index) }))} aria-label="Xóa đáp án">×</button></div>)}
        <div className="assessment-cms-section-heading"><div><strong>Phân bổ điểm theo kỹ năng</strong><small>Điểm tối đa được cộng khi đạt toàn bộ điểm câu hỏi</small></div><button type="button" onClick={() => setDraft(current => ({ ...current, skillPoints: [...current.skillPoints, { skillId: '', points: 1 }] }))}>+ Thêm kỹ năng</button></div>
        {draft.skillPoints.map((mapping, index) => <div className="assessment-cms-point" key={index}><label>Lĩnh vực / kỹ năng thành phần<select required value={mapping.skillId} onChange={event => setSkillPoint(index, { skillId: event.target.value })}><option value="">Chọn kỹ năng thành phần</option>{skills.map(sector => <optgroup key={sector.id} label={sector.name}>{sector.children.map(subskill => <option key={subskill.id} value={subskill.id}>{subskill.code} · {subskill.name}</option>)}</optgroup>)}</select></label><label>Điểm<input type="number" min="1" max="100" required value={mapping.points} onChange={event => setSkillPoint(index, { points: Number(event.target.value) })} /></label><button type="button" onClick={() => setDraft(current => ({ ...current, skillPoints: current.skillPoints.filter((_, i) => i !== index) }))} aria-label="Xóa phân bổ">×</button></div>)}
        <p className="assessment-cms-hint">Điểm của các lựa chọn đã chọn được cộng lại; đáp án đúng đánh dấu là mốc điểm tối đa của câu hỏi. Điểm từng câu được chuẩn hóa theo điểm tối đa rồi phân bổ cho kỹ năng. Mỗi câu có thể đóng góp cho nhiều kỹ năng.</p>
        <details className="assessment-cms-rank-guide"><summary>Thang bậc kỹ năng</summary><div>{masteryRankRanges.map(rank => <span key={rank.rank}><strong>{rank.label}</strong>{rank.min.toFixed(1)}–{rank.max.toFixed(1)}%</span>)}</div></details>
        <div className="assessment-cms-actions"><button type="button" className="secondary" onClick={resetEditor}>Hủy chỉnh sửa</button><button type="submit" disabled={saving}>{saving ? 'Đang lưu...' : editingId ? 'Lưu câu hỏi' : 'Thêm câu hỏi'}</button></div>
      </form>
      <section className="assessment-cms-list"><div className="assessment-cms-list-heading"><div><span>BÀI ĐÁNH GIÁ KỸ NĂNG</span><h2>{questions.length} câu hỏi</h2></div><button type="button" onClick={() => void loadData()}>Làm mới</button></div><div className={`assessment-cms-coverage${uncoveredSkills.length ? ' incomplete' : ' complete'}`}><strong>Phạm vi kỹ năng: {allSubskills.length - uncoveredSkills.length}/{allSubskills.length} đã được gán điểm</strong>{uncoveredSkills.length ? <details><summary>{uncoveredSkills.length} kỹ năng chưa có câu hỏi</summary><ul>{uncoveredSkills.map(skill => <li key={skill.id}>{skill.code} · {skill.name}</li>)}</ul></details> : <span>Tất cả kỹ năng thành phần đều được đánh giá.</span>}</div>{loading ? <p>Đang tải câu hỏi...</p> : questions.length ? <div className="assessment-cms-table-wrap"><table><thead><tr><th>Câu hỏi</th><th>Điểm theo lựa chọn</th><th>Kỹ năng được tính điểm</th><th>Thao tác</th></tr></thead><tbody>{questions.map(question => <tr key={question.id}><td><strong>{question.questionText}</strong><span>{question.questionType === 'single_choice' ? 'Một đáp án' : 'Nhiều đáp án'} · thứ tự {question.position}</span></td><td>{question.options.map(option => <span className="assessment-cms-skill-point" key={option.id}>{option.optionText}{option.isCorrect ? ' (tối đa)' : ''}: <strong>{option.score} điểm</strong></span>)}</td><td>{question.skillPoints.map(mapping => <span className="assessment-cms-skill-point" key={mapping.skillId}>{mapping.skill?.parent?.name} / {mapping.skill?.name}: <strong>{mapping.points} điểm</strong></span>)}</td><td><div><button type="button" onClick={() => editQuestion(question)}>Sửa</button><button type="button" className="danger" onClick={() => void deleteQuestion(question)}>Xóa</button></div></td></tr>)}</tbody></table></div> : <p>Chưa có câu hỏi nào. Tạo câu hỏi và gán kỹ năng để bắt đầu cấu hình bài đánh giá.</p>}</section>
    </div>
  </div>
}
