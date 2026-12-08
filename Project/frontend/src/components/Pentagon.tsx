import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiRequest } from '../api'
import type { User } from '../types/database'
import './Pentagon.css'

const sectorNames = [
  { id: 1, code: 'INFO', title: 'Information & Data Literacy', short: 'Info & Data', course: 'DATA-101', color: '#3b82f6', light: '#dbeafe', polygon: '250,193 250,60 410,176 346,206 298,228', label: [308,152], scoreKey: 'scoreInfoData' as const },
  { id: 2, code: 'COMM', title: 'Communication & Collaboration', short: 'Communication', course: 'COMM-112', color: '#f59e0b', light: '#fef3c7', polygon: '298,228 346,206 410,176 348,364 309,318 279,284', label: [342,266], scoreKey: 'scoreComCollab' as const },
  { id: 3, code: 'CREATE', title: 'Digital Content Creation', short: 'Digital Content', course: 'WEB-204', color: '#10b981', light: '#d1fae5', polygon: '279,284 309,318 348,364 152,364 191,318 221,284', label: [250,330], scoreKey: 'scoreContentCreation' as const },
  { id: 4, code: 'SAFETY', title: 'Safety & Digital Wellbeing', short: 'Safety', course: 'SAFE-105', color: '#eab308', light: '#fef9c3', polygon: '221,284 191,318 152,364 90,176 154,206 202,228', label: [158,266], scoreKey: 'scoreSafety' as const },
  { id: 5, code: 'SOLVE', title: 'Technical Problem Solving', short: 'Problem Solving', course: 'ALGO-301', color: '#f43f5e', light: '#ffe4e6', polygon: '202,228 154,206 90,176 250,60 250,193', label: [192,152], scoreKey: 'scoreProblemSolving' as const },
]

function getLevel(score: number) {
  if (score >= 80) return 4
  if (score >= 60) return 3
  if (score >= 40) return 2
  return 1
}

export default function Pentagon() {
  const navigate = useNavigate()
  const [active, setActive] = useState(1)
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [checkingUser, setCheckingUser] = useState(Boolean(localStorage.getItem('auth_token')))

  useEffect(() => {
    const token = localStorage.getItem('auth_token')
    if (!token) {
      setCurrentUser(null)
      setCheckingUser(false)
      return
    }

    apiRequest<{ data: User }>('/api/users/me')
      .then(response => setCurrentUser(response.data))
      .catch(() => setCurrentUser(null))
      .finally(() => setCheckingUser(false))
  }, [])

  const selectedSector = sectorNames.find((sector) => sector.id === active) ?? sectorNames[0]
  const selectedScore = currentUser ? Number(currentUser[selectedSector.scoreKey] ?? 0) : null
  const selectedLevel = selectedScore === null ? null : getLevel(selectedScore)
  const overallScore = currentUser
    ? Math.round((
        currentUser.scoreInfoData
        + currentUser.scoreComCollab
        + currentUser.scoreContentCreation
        + currentUser.scoreSafety
        + currentUser.scoreProblemSolving
      ) / 5)
    : null

  return (
    <section className="panel competence-panel">
      <div className="panel-heading">
        <div><span className="eyebrow">Bảng đánh giá</span><h2>DIGCOM 3.0</h2></div>
      </div>
      <div className="competence-grid">
        <div className="pentagon-canvas">
          <svg viewBox="0 0 500 500" role="img" aria-label="Five digital competence areas">
            <polygon points="250,193 298,228 279,284 221,284 202,228" fill="#0f172a" stroke="#64748b" strokeWidth="1.5" />
            <text x="250" y="246" textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="800">DIGITAL</text>
            <text x="250" y="261" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontWeight="700">CORE</text>
            {sectorNames.map((sector) => (
              <g
                key={sector.id}
                className={`skill-sector sector-${sector.id}${active === sector.id ? ' active-sector' : ''}`}
                onMouseEnter={() => setActive(sector.id)}
                onClick={() => setActive(sector.id)}
                onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') setActive(sector.id) }}
                role="button"
                tabIndex={0}
              >
                <polygon className="sector-polygon" points={sector.polygon} fill={sector.color} />
                <g className="sector-label" transform={`translate(${sector.label[0]}, ${sector.label[1]})`}>
                  <text x="0" y="-6" textAnchor="middle" fill="#fff" fontSize="11.5" fontWeight="800">0{sector.id} • {sector.code}</text>
                  <text x="0" y="9" textAnchor="middle" fill={sector.light} fontSize="9.5" fontWeight="700">{sector.short}</text>
                </g>
              </g>
            ))}
          </svg>
        </div>

        <div className="competence-inspector">
          <div className="inspector-card" style={{ borderTopColor: selectedSector.color }}>
            <div className="inspector-meta">
              <span style={{ background: selectedSector.color }}>0{selectedSector.id} • {selectedSector.code}</span>
              {selectedScore !== null && <strong>Level {selectedLevel} • {selectedScore} pts</strong>}
            </div>
            <h3>{selectedSector.title}</h3>
            <p>Explore lessons and assessments linked to this competence area.</p>
          </div>

          {!checkingUser && !currentUser ? (
            <button type="button" className="login-skill-box" onClick={() => navigate('/login')}>
              <span>Hồ sơ năng lực</span>
              <strong>Đăng nhập để xem điểm và cấp độ</strong>
              <b>Đăng nhập →</b>
            </button>
          ) : null}

          {currentUser && overallScore !== null ? (
            <div className="overall-skill-box">
              <div><span>Năng lực tổng thể</span><strong>{overallScore} pts</strong></div>
              <div className="overall-level"><span>Cấp độ tổng</span><b>Level {getLevel(overallScore)}</b></div>
              <div className="overall-progress"><span style={{ width: `${overallScore}%` }} /></div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  )
}
