import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiRequest } from '../api'
import type { Skill } from '../types/database'
import { getMasteryRank } from '../skillMastery'
import './Hexagon.css'

interface SkillWithMastery extends Skill {
  mastery: number | null
  assessmentRequired?: boolean
  children: SkillWithMastery[]
}

const layouts = [
  { sector: 'info', code: 'INFO', color: '#3b82f6', light: '#dbeafe', polygon: '250,194 250,60 414.5,155 298.5,222', label: [314, 154] as [number, number] },
  { sector: 'communication', code: 'COMM', color: '#f59e0b', light: '#fef3c7', polygon: '298.5,222 414.5,155 414.5,345 298.5,278', label: [366, 250] as [number, number] },
  { sector: 'content', code: 'CREATE', color: '#10b981', light: '#d1fae5', polygon: '298.5,278 414.5,345 250,440 250,306', label: [314, 346] as [number, number] },
  { sector: 'safety', code: 'SAFETY', color: '#eab308', light: '#fef9c3', polygon: '250,306 250,440 85.5,345 201.5,278', label: [186, 346] as [number, number] },
  { sector: 'problem_solving', code: 'SOLVE', color: '#f43f5e', light: '#ffe4e6', polygon: '201.5,278 85.5,345 85.5,155 201.5,222', label: [134, 250] as [number, number] },
  { sector: 'ai', code: 'AI', color: '#8b5cf6', light: '#ede9fe', polygon: '201.5,222 85.5,155 250,60 250,194', label: [186, 154] as [number, number] },
]

export default function Hexagon() {
  const navigate = useNavigate()
  const [sectors, setSectors] = useState<SkillWithMastery[]>([])
  const [activeId, setActiveId] = useState('')
  const [loading, setLoading] = useState(true)
  const lastSectorTap = useRef<{ id: string; time: number } | null>(null)

  useEffect(() => {
    let mounted = true
    apiRequest<{ data: SkillWithMastery[] }>('/api/skills/sectors')
      .then(({ data }) => {
        if (mounted) {
          setSectors(data)
          setActiveId(data[0]?.id || '')
        }
      })
      .catch(() => {
        if (mounted) setSectors([])
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => { mounted = false }
  }, [])

  const selectedSector = sectors.find(sector => sector.id === activeId) || sectors[0]
  const selectedLayout = layouts.find(layout => layout.sector === selectedSector?.sector) || layouts[0]
  const isLoggedIn = Boolean(localStorage.getItem('auth_token'))
  const needsAssessment = isLoggedIn && sectors.some(sector => sector.children.some(skill => skill.assessmentRequired || skill.mastery === null || skill.mastery <= 0))
  const selectedNeedsAssessment = isLoggedIn && (selectedSector?.children.some(skill => skill.assessmentRequired || skill.mastery === null || skill.mastery <= 0) ?? false)

  const handleSectorClick = (sectorId: string, tapTime: number) => {
    const isTouchDevice = window.matchMedia('(hover: none) and (pointer: coarse)').matches
    if (!isTouchDevice) {
      navigate(`/skill/${sectorId}`)
      return
    }

    const previousTap = lastSectorTap.current
    setActiveId(sectorId)
    if (previousTap?.id === sectorId && tapTime - previousTap.time <= 700) {
      lastSectorTap.current = null
      navigate(`/skill/${sectorId}`)
      return
    }
    lastSectorTap.current = { id: sectorId, time: tapTime }
  }

  return (
    <section className="panel competence-panel">
      <div className="panel-heading">
        <div><h2>Kỹ năng số</h2></div>
      </div>
      {!loading && !isLoggedIn && (
        <div className="assessment-reminder">
          <div><strong>Đăng nhập để theo dõi kỹ năng</strong><p>Tiến độ và trạng thái khảo sát chỉ hiển thị sau khi bạn đăng nhập.</p></div>
          <button type="button" onClick={() => navigate('/login')}>Đăng nhập →</button>
        </div>
      )}
      {needsAssessment && !loading && (
        <div className="assessment-reminder">
          <div><strong>Hoàn thành khảo sát kỹ năng</strong><p>Bạn đã đăng nhập nhưng còn kỹ năng chưa được khảo sát. Hãy trả lời câu hỏi để xác định cấp độ phù hợp.</p></div>
          <button type="button" onClick={() => navigate('/assessment')}>Làm khảo sát →</button>
        </div>
      )}
      {loading ? <p className="hexagon-loading">Đang tải kỹ năng...</p> : !sectors.length ? <p className="hexagon-loading">Chưa có dữ liệu kỹ năng.</p> : (
        <div className="competence-grid">
          <div className="hexagon-canvas">
            <svg viewBox="0 0 500 500" role="img" aria-label="Sáu lĩnh vực năng lực số">
              <g
                className="hexagon-center-link"
                onClick={() => navigate('/nang-luc-so')}
                onKeyDown={event => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    navigate('/nang-luc-so')
                  }
                }}
                role="button"
                aria-label="Tìm hiểu về năng lực số"
                tabIndex={0}
              >
                <polygon points="250,194 298.5,222 298.5,278 250,306 201.5,278 201.5,222" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.5" />
                <text x="250" y="255" textAnchor="middle" fill="#0f172a" fontSize="11" fontWeight="800">NĂNG LỰC SỐ</text>
              </g>
              {sectors.map((sector, index) => {
                const layout = layouts.find(item => item.sector === sector.sector) || layouts[index % layouts.length]
                return (
                  <g
                    key={sector.id}
                    className={`skill-sector sector-${index + 1}${activeId === sector.id ? ' active-sector' : ''}`}
                    onMouseEnter={() => setActiveId(sector.id)}
                    onClick={event => handleSectorClick(sector.id, event.timeStamp)}
                    onKeyDown={event => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        navigate(`/skill/${sector.id}`)
                      }
                    }}
                    role="button"
                    aria-label={`Mở kỹ năng ${sector.name}`}
                    tabIndex={0}
                  >
                    <polygon className="sector-polygon" points={layout.polygon} fill={layout.color} />
                    <g className="sector-label" transform={`translate(${layout.label[0]}, ${layout.label[1]})`}>
                      <text x="0" y="-6" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="800">0{index + 1} • {layout.code}</text>
                      <text x="0" y="9" textAnchor="middle" fill={layout.light} fontSize="9" fontWeight="700">{sector.name}</text>
                    </g>
                  </g>
                )
              })}
            </svg>
          </div>

          <div className="competence-inspector">
            <div className="inspector-card" style={{ borderTopColor: selectedLayout.color }}>
              <div className="inspector-meta">
                <span style={{ background: selectedLayout.color }}>{selectedLayout.code}</span>
                <strong>{!isLoggedIn ? 'Đăng nhập để xem bậc kỹ năng' : selectedNeedsAssessment ? 'Chưa hoàn thành khảo sát' : `Bậc kỹ năng: ${selectedSector.mastery}%`}</strong>
              </div>
              <h3>{selectedSector.name}</h3>
              <p>{selectedSector.description || 'Khám phá lĩnh vực năng lực và các kỹ năng thành phần.'}</p>
              <button type="button" className="hexagon-open-skill" onClick={() => navigate(`/skill/${selectedSector.id}`)}>Xem kỹ năng →</button>
            </div>

            <div className="skill-and-score-list" aria-live="polite">
              <div className="skill-list-heading"><span>Kỹ năng thành phần ({selectedSector.children.length})</span><strong>Bậc</strong></div>
              {selectedSector.children.map((sub, index) => (
                <button type="button" key={sub.id} className="skill-and-score-item skill-subskill-button" onClick={() => navigate(`/skill/${sub.id}`)}>
                  <div className="skill-name" style={{ borderLeftColor: selectedLayout.color }}>
                    <strong>{index + 1}. {sub.name}</strong>
                    <span>{!isLoggedIn ? 'Đăng nhập để xem' : sub.assessmentRequired || sub.mastery === null || sub.mastery <= 0 ? 'Chưa khảo sát' : `Bậc ${getMasteryRank(sub.mastery)}`}</span>
                  </div>
                  <div className="skill-score-col">
                    <div className="skill-score">{!isLoggedIn ? '—' : sub.assessmentRequired || sub.mastery === null || sub.mastery <= 0 ? 'Chưa khảo sát' : `${sub.mastery}%`}</div>
                    <div className="score-bar-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={sub.mastery ?? 0}>
                      <div className="score-bar-fill" style={{ width: `${sub.mastery ?? 0}%`, backgroundColor: selectedLayout.color }} />
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
