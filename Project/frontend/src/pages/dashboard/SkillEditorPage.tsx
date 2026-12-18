import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { apiRequest } from '../../api'
import RichTextEditor from '../../components/RichTextEditor'
import type { CompetenceSector, Skill, User } from '../../types/database'
import './SkillsCmsPage.css'

type SkillDraft = Pick<Skill, 'id' | 'code' | 'name' | 'position'> & {
  description?: string | null
  sector?: CompetenceSector | null
  parentId?: string | null
}

const sectors: Array<{ value: CompetenceSector; label: string }> = [
  { value: 'info', label: 'Thông tin và dữ liệu' },
  { value: 'communication', label: 'Giao tiếp và hợp tác' },
  { value: 'content', label: 'Tạo nội dung số' },
  { value: 'safety', label: 'An toàn kỹ thuật số' },
  { value: 'problem_solving', label: 'Giải quyết vấn đề' },
  { value: 'ai', label: 'Trí tuệ nhân tạo' },
]

export default function SkillEditorPage() {
  const { skillId } = useParams()
  const navigate = useNavigate()
  const isNew = !skillId || skillId === 'new'
  const [user, setUser] = useState<User | null>(null)
  const [authChecked, setAuthChecked] = useState(false)
  const [skills, setSkills] = useState<Skill[]>([])
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [sector, setSector] = useState<CompetenceSector | ''>('')
  const [position, setPosition] = useState('0')
  const [parentId, setParentId] = useState('')
  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    apiRequest<{ data: User }>('/api/users/me').then(({ data }) => setUser(data)).catch(() => setUser(null)).finally(() => setAuthChecked(true))
    apiRequest<{ data: Skill[] }>('/api/skills?limit=100').then(({ data }) => setSkills(data)).catch(() => undefined)
  }, [])

  useEffect(() => {
    if (isNew) return
    apiRequest<{ data: SkillDraft }>(`/api/skills/${skillId}`)
      .then(({ data }) => {
        setCode(data.code)
        setName(data.name)
        setDescription(data.description || '')
        setSector(data.sector || '')
        setPosition(String(data.position ?? 0))
        setParentId(data.parentId || '')
      })
      .catch(loadError => setError(loadError instanceof Error ? loadError.message : 'Không thể tải kỹ năng'))
      .finally(() => setLoading(false))
  }, [isNew, skillId])

  async function save(event: FormEvent) {
    event.preventDefault()
    setError('')
    setSaving(true)
    const payload = {
      code: code.trim(),
      name: name.trim(),
      description: description.trim() || null,
      sector: sector || null,
      position: Number(position),
      parentId: parentId || null,
    }
    try {
      if (isNew) await apiRequest('/api/skills', { method: 'POST', body: JSON.stringify(payload) })
      else await apiRequest(`/api/skills/${skillId}`, { method: 'PATCH', body: JSON.stringify(payload) })
      navigate('/dashboard/skills')
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Không thể lưu kỹ năng')
    } finally {
      setSaving(false)
    }
  }

  if (!authChecked) return <p className="skills-cms-state">Đang kiểm tra quyền truy cập...</p>
  if (!user || user.role !== 'admin') return <Navigate to="/" replace />

  return <main className="skill-editor-page">
    <aside className="skills-cms-sidebar"><button type="button" onClick={() => navigate('/dashboard/skills')}>← Danh sách kỹ năng</button><h2>{isNew ? 'Kỹ năng mới' : 'Chỉnh sửa kỹ năng'}</h2><p>Mô tả được lưu cùng kỹ năng và hiển thị trên trang kỹ năng.</p></aside>
    <section className="skill-editor-main">
      <header className="skills-cms-header"><div><h1>{isNew ? 'Tạo kỹ năng' : 'Chỉnh sửa kỹ năng'}</h1><p>Thông tin, lĩnh vực và mô tả chi tiết.</p></div></header>
      {loading ? <p className="skills-cms-state">Đang tải...</p> : <form className="skill-editor-form" onSubmit={save}>
        {error && <p className="skills-cms-error">{error}</p>}
        <section className="skill-editor-fields">
          <label>Mã kỹ năng<input value={code} onChange={event => setCode(event.target.value)} maxLength={50} required /></label>
          <label>Tên kỹ năng<input value={name} onChange={event => setName(event.target.value)} maxLength={150} required /></label>
          <label>Lĩnh vực<select value={sector} onChange={event => setSector(event.target.value as CompetenceSector | '')}><option value="">Chưa phân loại</option>{sectors.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
          <label>Thứ tự hiển thị<input type="number" min="0" step="1" value={position} onChange={event => setPosition(event.target.value)} required /></label>
          <label className="skill-editor-parent">Kỹ năng cha<select value={parentId} onChange={event => setParentId(event.target.value)}><option value="">Không có kỹ năng cha</option>{skills.filter(item => item.id !== skillId).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        </section>
        <RichTextEditor value={description} onChange={setDescription} label="Mô tả kỹ năng" placeholder="Viết mô tả chi tiết về kỹ năng..." />
        <footer className="skill-editor-actions"><button type="button" className="skills-cms-secondary" onClick={() => navigate('/dashboard/skills')}>Hủy</button><button type="submit" className="skills-cms-primary" disabled={saving}>{saving ? 'Đang lưu...' : 'Lưu kỹ năng'}</button></footer>
      </form>}
    </section>
  </main>
}
