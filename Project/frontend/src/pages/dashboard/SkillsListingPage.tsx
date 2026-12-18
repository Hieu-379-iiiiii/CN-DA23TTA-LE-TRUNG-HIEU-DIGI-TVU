import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiRequest } from '../../api'
import type { CompetenceSector, Skill } from '../../types/database'
import './SkillsCmsPage.css'

type SkillRow = Skill & { parent?: { id: string; name: string } | null }

const sectors: Array<{ value: CompetenceSector; label: string }> = [
  { value: 'info', label: 'Thông tin và dữ liệu' },
  { value: 'communication', label: 'Giao tiếp và hợp tác' },
  { value: 'content', label: 'Tạo nội dung số' },
  { value: 'safety', label: 'An toàn kỹ thuật số' },
  { value: 'problem_solving', label: 'Giải quyết vấn đề' },
  { value: 'ai', label: 'Trí tuệ nhân tạo' },
]

export default function SkillsListingPage() {
  const navigate = useNavigate()
  const [skills, setSkills] = useState<SkillRow[]>([])
  const [sector, setSector] = useState<CompetenceSector | 'all'>('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadSkills() {
    setLoading(true)
    try {
      const response = await apiRequest<{ data: SkillRow[] }>('/api/skills?limit=100')
      setSkills(response.data)
      setError('')
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Không thể tải danh sách kỹ năng')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    apiRequest<{ data: SkillRow[] }>('/api/skills?limit=100')
      .then(({ data }) => { if (!cancelled) setSkills(data) })
      .catch(loadError => { if (!cancelled) setError(loadError instanceof Error ? loadError.message : 'Không thể tải danh sách kỹ năng') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  const visibleSkills = useMemo(() => skills
    .filter(skill => sector === 'all' || skill.sector === sector)
    .sort((a, b) => {
      const parentA = skills.find(item => item.id === a.parentId)?.name || ''
      const parentB = skills.find(item => item.id === b.parentId)?.name || ''
      return parentA.localeCompare(parentB) || a.position - b.position || a.name.localeCompare(b.name)
    }), [skills, sector])

  async function moveSkill(index: number, direction: -1 | 1) {
    const current = visibleSkills[index]
    if (!current) return
    const siblings = skills
      .filter(skill => (skill.parentId || null) === (current.parentId || null))
      .sort((a, b) => a.position - b.position || a.name.localeCompare(b.name))
    const siblingIndex = siblings.findIndex(skill => skill.id === current.id)
    const targetIndex = siblingIndex + direction
    if (targetIndex < 0 || targetIndex >= siblings.length) return
    ;[siblings[siblingIndex], siblings[targetIndex]] = [siblings[targetIndex], siblings[siblingIndex]]
    setError('')
    try {
      await Promise.all(siblings.map((skill, position) => apiRequest(`/api/skills/${skill.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ position }),
      })))
      await loadSkills()
    } catch (moveError) {
      setError(moveError instanceof Error ? moveError.message : 'Không thể sắp xếp kỹ năng')
    }
  }

  return <section className="skills-cms-main">
      <header className="skills-cms-header">
        <div><h1>Danh sách kỹ năng</h1><p>Sắp xếp thứ tự hiển thị và lọc theo lĩnh vực năng lực.</p></div>
        <button type="button" className="skills-cms-primary" onClick={() => navigate('/dashboard/skills/new')}>+ Tạo kỹ năng</button>
      </header>
      <div className="skills-cms-toolbar">
        <label htmlFor="skill-sector-filter">Lĩnh vực</label>
        <select id="skill-sector-filter" value={sector} onChange={event => setSector(event.target.value as CompetenceSector | 'all')}>
          <option value="all">Tất cả lĩnh vực</option>
          {sectors.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
        </select>
        <span>{visibleSkills.length} kỹ năng</span>
      </div>
      {error && <p className="skills-cms-error">{error}</p>}
      {loading ? <p className="skills-cms-state">Đang tải...</p> : <div className="skills-cms-table-wrap">
        <table className="skills-cms-table">
          <thead><tr><th>Thứ tự</th><th>Mã</th><th>Tên kỹ năng</th><th>Lĩnh vực</th><th>Kỹ năng cha</th><th>Thao tác</th></tr></thead>
          <tbody>{visibleSkills.map((skill, index) => <tr key={skill.id}>
            <td><div className="skills-cms-order"><span>{skill.position}</span><button type="button" aria-label={`Di chuyển ${skill.name} lên`} disabled={index === 0 || visibleSkills[index - 1]?.parentId !== skill.parentId} onClick={() => void moveSkill(index, -1)}>↑</button><button type="button" aria-label={`Di chuyển ${skill.name} xuống`} disabled={index === visibleSkills.length - 1 || visibleSkills[index + 1]?.parentId !== skill.parentId} onClick={() => void moveSkill(index, 1)}>↓</button></div></td>
            <td>{skill.code}</td><td><strong>{skill.name}</strong></td><td>{sectors.find(item => item.value === skill.sector)?.label || '—'}</td><td>{skills.find(item => item.id === skill.parentId)?.name || '—'}</td>
            <td><button type="button" className="skills-cms-secondary" onClick={() => navigate(`/dashboard/skills/${skill.id}/edit`)}>Chỉnh sửa</button></td>
          </tr>)}
          {!visibleSkills.length && <tr><td colSpan={6} className="skills-cms-empty">Không có kỹ năng trong lĩnh vực này.</td></tr>}</tbody>
        </table>
      </div>}
  </section>
}
