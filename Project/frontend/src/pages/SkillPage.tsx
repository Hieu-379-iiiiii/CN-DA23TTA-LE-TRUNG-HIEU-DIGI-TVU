import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { apiRequest } from '../api'
import { postTextPreview, sanitizePostHtml } from '../html'
import type { Skill } from '../types/database'
import { getMasteryRank } from '../skillMastery'
import './SkillPage.css'

interface SkillWithMastery extends Skill {
  mastery: number | null
  assessmentRequired?: boolean
  children: SkillWithMastery[]
  parent: (Skill & { mastery: number | null }) | null
  relatedContent: Array<{ id: string; title: string; type: 'post' | 'test' | 'course' | 'series'; slug?: string; description?: string }>
}

const colors = ['#3b82f6', '#f59e0b', '#10b981', '#eab308', '#f43f5e', '#8b5cf6']

function contentPath(item: SkillWithMastery['relatedContent'][number]) {
  if (item.type === 'post') return `/post/${item.slug || item.id}`
  if (item.type === 'course') return `/course/${item.slug || item.id}`
  if (item.type === 'series') return `/series/${item.slug || item.id}`
  return `/test/${item.id}`
}

function safeProgress(value: number | null) {
  return value === null ? 0 : Math.max(0, Math.min(100, Math.round(value)))
}

function needsAssessment(skill: Pick<SkillWithMastery, 'mastery' | 'assessmentRequired'>) {
  return Boolean(skill.assessmentRequired || skill.mastery === null || skill.mastery <= 0)
}

export default function SkillPage() {
  const navigate = useNavigate()
  const { skillId } = useParams<{ skillId: string }>()
  const isLoggedIn = Boolean(localStorage.getItem('auth_token'))
  const [sectors, setSectors] = useState<SkillWithMastery[]>([])
  const [skill, setSkill] = useState<SkillWithMastery | null>(null)
  const [loadedKey, setLoadedKey] = useState<string | null | undefined>(undefined)
  const [error, setError] = useState('')
  const loading = loadedKey !== (skillId || null)

  useEffect(() => {
    let cancelled = false

    const load = skillId
      ? apiRequest<{ data: SkillWithMastery }>(`/api/skills/${skillId}`).then(response => {
          if (!cancelled) {
            setSkill(response.data)
            setError('')
          }
        })
      : apiRequest<{ data: SkillWithMastery[] }>('/api/skills/sectors').then(response => {
          if (!cancelled) {
            setSectors(response.data)
            setError('')
          }
        })

    load.catch(err => {
      if (!cancelled) {
        setError(err instanceof Error ? err.message : 'Không thể tải kỹ năng')
        setSkill(null)
        setSectors([])
      }
    }).finally(() => {
      if (!cancelled) setLoadedKey(skillId || null)
    })

    return () => { cancelled = true }
  }, [skillId])

  if (loading) return <p className="skill-page-state">Đang tải kỹ năng...</p>
  if (error) return <section className="panel skill-page-state"><h1>Không thể tải kỹ năng</h1><p>{error}</p><button type="button" onClick={() => navigate('/skill')}>Quay lại danh sách</button></section>

  if (!skillId) {
    const hasPendingAssessment = sectors.some(item => needsAssessment(item) || item.children.some(needsAssessment))
    return <>
      <section className="page-heading"><div><h1>Kỹ năng của tôi</h1><p>Chọn một lĩnh vực để xem mô tả, bậc kỹ năng và các kỹ năng thành phần.</p></div></section>
      {!isLoggedIn && <section className="skill-assessment-reminder"><div><strong>Đăng nhập để theo dõi kỹ năng</strong><p>Bạn cần đăng nhập để xem tiến độ và trạng thái khảo sát kỹ năng.</p></div><button type="button" onClick={() => navigate('/login')}>Đăng nhập →</button></section>}
      {isLoggedIn && hasPendingAssessment && <section className="skill-assessment-reminder"><div><strong>Bạn chưa hoàn thành khảo sát kỹ năng</strong><p>Hãy trả lời khảo sát để xác định bậc hiện tại cho các kỹ năng còn thiếu.</p></div><button type="button" onClick={() => navigate('/assessment')}>Làm khảo sát →</button></section>}
      <section className="panel personal-skills-panel">
        <div className="panel-heading"><div><h2>Sáu lĩnh vực năng lực</h2><p>Bậc của lĩnh vực được tính bằng bậc trung bình của các kỹ năng thành phần.</p></div></div>
        <div className="personal-skills-grid">
          {sectors.map((item, index) => <button type="button" className="personal-skill-card skill-overview-card" key={item.id} onClick={() => navigate(`/skill/${item.id}`)}>
            <div className="skill-card-heading"><span style={{ background: colors[index % colors.length] }}>0{index + 1}</span><strong>{!isLoggedIn ? 'Đăng nhập để xem' : needsAssessment(item) ? 'Chưa khảo sát' : `Bậc ${getMasteryRank(item.mastery ?? 0)}`}</strong></div>
            <h3>{item.name}</h3><p>{item.description ? postTextPreview(item.description, 120) : 'Khám phá kỹ năng và nội dung học tập liên quan.'}</p>
            <div className="skill-score-row"><span>{item.children.length} kỹ năng thành phần</span><strong style={{ color: colors[index % colors.length] }}>{!isLoggedIn || needsAssessment(item) ? '—' : `${item.mastery}%`}</strong></div>
            <div className="progress-track" role="progressbar" aria-label={`Tiến độ ${item.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={isLoggedIn && !needsAssessment(item) ? safeProgress(item.mastery) : 0}><span style={{ width: `${isLoggedIn && !needsAssessment(item) ? safeProgress(item.mastery) : 0}%`, background: colors[index % colors.length] }} /></div>
          </button>)}
        </div>
      </section>
    </>
  }

  if (!skill) return <section className="panel skill-page-state"><h1>Không tìm thấy kỹ năng</h1><button type="button" onClick={() => navigate('/skill')}>Quay lại danh sách</button></section>

  const mastery = skill.mastery
  const selectedNeedsAssessment = isLoggedIn && needsAssessment(skill)
  return <>
    <section className="page-heading skill-detail-heading">
      <div>
        <button type="button" className="skill-back-link" onClick={() => navigate(skill.parent ? `/skill/${skill.parent.id}` : '/skill')}>
          ← {skill.parent ? skill.parent.name : 'Tất cả kỹ năng'}
        </button>
        <h1>{skill.name}</h1>
        {skill.description ? <div className="skill-description" dangerouslySetInnerHTML={{ __html: sanitizePostHtml(skill.description) }} /> : <p>{`Tìm hiểu ${skill.name} và khám phá nội dung giúp bạn phát triển kỹ năng này.`}</p>}
      </div>
      <aside className="skill-mastery-card">
        <span>BẬC KỸ NĂNG</span>
        <strong>{!isLoggedIn || selectedNeedsAssessment ? '—' : `${mastery ?? 0}%`}</strong>
        <small>{!isLoggedIn ? 'Đăng nhập để theo dõi tiến độ' : selectedNeedsAssessment ? 'Chưa làm khảo sát' : `Bậc ${getMasteryRank(mastery ?? 0)}`}</small>
        <div className="progress-track" role="progressbar" aria-label={`Tiến độ ${skill.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={!isLoggedIn || selectedNeedsAssessment ? 0 : safeProgress(mastery)}><span style={{ width: `${!isLoggedIn || selectedNeedsAssessment ? 0 : safeProgress(mastery)}%` }} /></div>
      </aside>
    </section>

    {!isLoggedIn && <section className="skill-assessment-reminder"><div><strong>Đăng nhập để theo dõi kỹ năng</strong><p>Bạn cần đăng nhập để xem tiến độ và trạng thái khảo sát kỹ năng.</p></div><button type="button" onClick={() => navigate('/login')}>Đăng nhập →</button></section>}
    {selectedNeedsAssessment && <section className="skill-assessment-reminder"><div><strong>Bạn chưa hoàn thành khảo sát kỹ năng</strong><p>Hãy trả lời khảo sát để xác định bậc hiện tại cho kỹ năng này.</p></div><button type="button" onClick={() => navigate('/assessment')}>Làm khảo sát →</button></section>}

    {skill.children.length > 0 && <section className="panel skill-subskills-panel">
      <div className="panel-heading"><div><h2>Kỹ năng thành phần</h2><p>Bậc của lĩnh vực này được tính bằng bậc trung bình của các kỹ năng bên dưới.</p></div><strong>{skill.children.length} kỹ năng</strong></div>
      <div className="skill-subskills-grid">
        {skill.children.map((child, index) => <button type="button" className="skill-subskill-card" key={child.id} onClick={() => navigate(`/skill/${child.id}`)}>
          <span className="skill-subskill-number">{String(index + 1).padStart(2, '0')}</span>
          <div className="skill-subskill-copy"><h3>{child.name}</h3><p>{child.description ? postTextPreview(child.description, 130) : 'Mở kỹ năng để tìm hiểu thêm và khám phá nội dung liên quan.'}</p></div>
          <div className="skill-subskill-mastery"><strong>{!isLoggedIn || needsAssessment(child) ? '—' : `${child.mastery}%`}</strong><span>{!isLoggedIn ? 'Đăng nhập để xem' : needsAssessment(child) ? 'Chưa khảo sát' : `Bậc ${getMasteryRank(child.mastery ?? 0)}`}</span></div>
          <span className="skill-subskill-arrow">→</span>
        </button>)}
      </div>
    </section>}

    <section className="panel skill-related-panel">
      {skill.relatedContent.length ? <div className="skill-related-grid">
        {skill.relatedContent.map(item => <button type="button" key={`${item.type}-${item.id}`} className="skill-related-card" onClick={() => navigate(contentPath(item))}>
          <span>{item.type === 'post' ? 'BÀI VIẾT' : item.type === 'test' ? 'ĐÁNH GIÁ' : item.type === 'course' ? 'KHÓA HỌC' : 'CHUỖI BÀI VIẾT'}</span>
          <strong>{item.title}</strong><small>{item.description || 'Mở nội dung →'}</small>
        </button>)}
      </div> : <div className="skill-related-empty"><p>Chưa có nội dung được gắn trực tiếp với kỹ năng này.</p><button type="button" onClick={() => navigate(`/search?q=${encodeURIComponent(skill.name)}`)}>Tìm bài viết và khóa học liên quan →</button></div>}
    </section>
  </>
}
