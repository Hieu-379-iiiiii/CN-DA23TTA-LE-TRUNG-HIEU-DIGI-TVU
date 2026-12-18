import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { apiRequest } from '../../api'
import type { User } from '../../types/database'
import SkillsListingPage from './SkillsListingPage'
import SkillTreeListingPage from './SkillTreeListingPage'
import SkillAssessmentEditorPage from './SkillAssessmentEditorPage'
import './DashboardPage.css'

type EntityKey = 'posts' | 'courses' | 'skills' | 'tags' | 'series' | 'tests' | 'cards' | 'users' | 'skill_trees' | 'skill_assessments'

type Field = {
  key: string
  label: string
  type?: 'text' | 'number' | 'textarea' | 'select'
  required?: boolean
  options?: string[]
}

const entities: Record<Exclude<EntityKey, 'skill_assessments'>, { label: string; endpoint: string; fields: Field[] }> = {
  posts: { label: 'Bài viết', endpoint: '/api/posts', fields: [
    { key: 'title', label: 'Tiêu đề', required: true },
    { key: 'content', label: 'Nội dung', type: 'textarea', required: true },
    { key: 'imageUrl', label: 'Ảnh', required: true }, { key: 'authorId', label: 'Author ID' },
  ] },
  courses: { label: 'Khóa học', endpoint: '/api/courses', fields: [
    { key: 'title', label: 'Tiêu đề', required: true }, { key: 'slug', label: 'Slug', required: true },
    { key: 'description', label: 'Mô tả', type: 'textarea' }, { key: 'imageUrl', label: 'Ảnh', required: true }, { key: 'createdBy', label: 'Creator ID' },
  ] },
  skills: { label: 'Kỹ năng', endpoint: '/api/skills', fields: [
    { key: 'name', label: 'Tên kỹ năng', required: true }, { key: 'description', label: 'Mô tả', type: 'textarea' },
    { key: 'iconUrl', label: 'Icon URL' }, { key: 'parentId', label: 'Parent skill ID' },
  ] },
  tags: { label: 'Thẻ', endpoint: '/api/tags', fields: [
    { key: 'name', label: 'Tên thẻ', required: true }, { key: 'slug', label: 'Slug', required: true },
  ] },
  series: { label: 'Chuỗi bài', endpoint: '/api/series', fields: [
    { key: 'title', label: 'Tiêu đề', required: true }, { key: 'slug', label: 'Slug', required: true },
    { key: 'description', label: 'Mô tả', type: 'textarea' }, { key: 'imageUrl', label: 'Ảnh' },
  ] },
  tests: { label: 'Bài kiểm tra', endpoint: '/api/tests', fields: [
    { key: 'title', label: 'Tiêu đề', required: true }, { key: 'passingScore', label: 'Điểm đạt', type: 'number' },
  ] },
  cards: { label: 'Thẻ nội dung', endpoint: '/api/cards', fields: [
    { key: 'title', label: 'Tiêu đề', required: true }, { key: 'imageUrl', label: 'Ảnh' },
    { key: 'targetLessonId', label: 'Target post ID' }, { key: 'targetTestId', label: 'Target test ID' },
  ] },
  skill_trees: { label: 'Cây kỹ năng', endpoint: '/api/skill-trees', fields: [
    { key: 'title', label: 'Tiêu đề', required: true }, { key: 'description', label: 'Mô tả', type: 'textarea' },
  ] },
  users: { label: 'Người dùng', endpoint: '/api/users', fields: [
    { key: 'name', label: 'Họ tên' }, { key: 'email', label: 'Email' },
    { key: 'role', label: 'Vai trò', type: 'select', options: ['user', 'admin'], required: true },
  ] },
}

const placeholder = '/images/post_placeholder.jpg'

export default function DashboardPage() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const initial = (params.get('entity') as EntityKey) || 'posts'
  const [active, setActive] = useState<EntityKey>(entities[initial] ? initial : 'posts')
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [checking, setChecking] = useState(true)
  const [rows, setRows] = useState<Record<string, unknown>[]>([])
  const [stats, setStats] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState<Record<string, unknown> | null>(null)
  const [creating, setCreating] = useState(false)
  const [backupRunning, setBackupRunning] = useState(false)
  const [backupMessage, setBackupMessage] = useState('')

  useEffect(() => {
    const requested = params.get('entity') as EntityKey | null
    setActive(requested && (requested === 'skill_assessments' || requested in entities) ? requested : 'posts')
  }, [params])

  useEffect(() => {
    apiRequest<{ data: User }>('/api/users/me').then(({ data }) => setCurrentUser(data)).catch(() => setCurrentUser(null)).finally(() => setChecking(false))
  }, [])

  useEffect(() => {
    if (currentUser?.role !== 'admin') return
    apiRequest<{ data: Record<string, number> }>('/api/dashboard/stats').then(({ data }) => setStats(data)).catch(() => undefined)
  }, [currentUser])

  useEffect(() => {
    if (currentUser?.role !== 'admin') return
    loadRows(active)
  }, [active, currentUser])

  async function loadRows(entity: EntityKey) {
    if (entity === 'skill_assessments') return
    setLoading(true)
    setError('')
    try {
      const endpoint = entity === 'courses'
        ? `${entities[entity].endpoint}?limit=100&includeDrafts=true`
        : `${entities[entity].endpoint}?limit=100`
      const response = await apiRequest<{ data: Record<string, unknown>[] }>(endpoint)
      setRows(response.data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu')
    } finally {
      setLoading(false)
    }
  }

  function selectEntity(entity: EntityKey) {
    setActive(entity)
    setEditing(null)
    setCreating(false)
    setParams({ entity })
  }

  if (checking) return <div className="dashboard-loading">Đang kiểm tra quyền truy cập...</div>
  if (!currentUser || currentUser.role !== 'admin') return <Navigate to="/" replace />

  const config = active === 'skill_assessments' ? undefined : entities[active]

  async function saveRecord(
    event: Parameters<NonNullable<React.ComponentProps<'form'>['onSubmit']>>[0]
  ) {
    event.preventDefault()
    if (!config) return
    const form = new FormData(event.currentTarget)
    const data: Record<string, unknown> = {}
    config.fields.forEach(field => {
      const value = String(form.get(field.key) || '').trim()
      if (value !== '') data[field.key] = field.type === 'number' ? Number(value) : value
    })
    if (active === 'courses' && !data.imageUrl) data.imageUrl = placeholder

    try {
      if (editing?.id) {
        await apiRequest(`${config.endpoint}/${String(editing.id)}`, { method: 'PUT', body: JSON.stringify(data) })
      } else {
        await apiRequest(config.endpoint, { method: 'POST', body: JSON.stringify(data) })
      }
      setEditing(null)
      setCreating(false)
      await loadRows(active)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu dữ liệu')
    }
  }

  async function deleteRecord(id: unknown) {
    if (!config) return
    if (!window.confirm('Xóa bản ghi này?')) return
    try {
      await apiRequest(`${config.endpoint}/${String(id)}`, { method: 'DELETE' })
      await loadRows(active)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xóa dữ liệu')
    }
  }

  async function createBackup() {
    setBackupRunning(true)
    setBackupMessage('')
    try {
      const { data } = await apiRequest<{ data: { filename: string } }>('/api/dashboard/backup', { method: 'POST' })
      setBackupMessage(`Đã tạo bản sao lưu: ${data.filename}`)
    } catch (err) {
      setBackupMessage(err instanceof Error ? err.message : 'Không thể tạo bản sao lưu')
    } finally {
      setBackupRunning(false)
    }
  }

  return (
    <div className="dashboard-page">
      <aside className="dashboard-sidebar">
        <nav aria-label="CMS menu">
          <button className={!params.get('entity') || active === 'posts' ? 'active' : ''} onClick={() => selectEntity('posts')}>Bài viết</button>
          <button className={active === 'courses' ? 'active' : ''} onClick={() => selectEntity('courses')}>Khóa học</button>
          <button className={active === 'skills' ? 'active' : ''} onClick={() => selectEntity('skills')}>Kỹ năng</button>
          <button className={active === 'tags' ? 'active' : ''} onClick={() => selectEntity('tags')}>Thẻ</button>
          <button className={active === 'series' ? 'active' : ''} onClick={() => selectEntity('series')}>Chuỗi bài</button>
          <button className={active === 'tests' ? 'active' : ''} onClick={() => selectEntity('tests')}>Bài kiểm tra</button>
          <button className={active === 'skill_assessments' ? 'active' : ''} onClick={() => selectEntity('skill_assessments')}>Câu hỏi đánh giá kỹ năng</button>
          <button className={active === 'cards' ? 'active' : ''} onClick={() => selectEntity('cards')}>Thẻ nội dung</button>
          <button className={active === 'users' ? 'active' : ''} onClick={() => selectEntity('users')}>Người dùng</button>
          <button className={active === 'skill_trees' ? 'active' : ''} onClick={() => selectEntity('skill_trees')}>Cây kỹ năng</button>
        </nav>
        <button className="dashboard-back" onClick={() => window.location.assign('/')}>← Về trang chủ</button>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div><span>QUẢN TRỊ NỘI DUNG</span><h1>Tổng quan</h1></div>
          <div className="dashboard-backup-control">
            <button type="button" className="cms-add" onClick={createBackup} disabled={backupRunning}>
              {backupRunning ? 'Đang sao lưu...' : 'Sao lưu cơ sở dữ liệu'}
            </button>
            {backupMessage && <p className={backupRunning ? '' : backupMessage.startsWith('Đã tạo') ? 'success' : 'error'} role="status">{backupMessage}</p>}
          </div>
        </header>

        <section className="dashboard-stats">
          {[['users','Người dùng'],['posts','Bài viết'],['courses','Khóa học'],['skills','Kỹ năng'],['tags','Thẻ'],['series','Chuỗi bài'],['tests','Bài kiểm tra'],['skillTrees','Cây kỹ năng']].map(([key,label]) => (
            <article key={key}><span>{label}</span><strong>{stats[key] ?? '—'}</strong></article>
          ))}
        </section>

        {active === 'skills' ? <SkillsListingPage /> : active === 'skill_trees' ? <SkillTreeListingPage /> : active === 'skill_assessments' ? <SkillAssessmentEditorPage /> : <section className="cms-panel">
          <div className="cms-panel-heading">
            <div><span>Dữ liệu</span><h2>{config.label}</h2></div>
            {active !== 'users' && <button type="button" className="cms-add" onClick={() => active === 'posts' ? navigate('/dashboard/post/new') : active === 'series' ? navigate('/dashboard/series/new') : active === 'tests' ? navigate('/dashboard/test/new') : active === 'courses' ? navigate('/dashboard/course/new') : active === 'skill_trees' ? navigate('/dashboard/skill-trees/new') : (setEditing({}), setCreating(true))}>+ Thêm mới</button>}
          </div>

          {error && <p className="cms-error">{error}</p>}
          {loading ? <p className="cms-empty">Đang tải...</p> : (
            <div className="cms-table-wrap">
              <table className="cms-table">
                <thead><tr>{config.fields.slice(0, 4).map(field => <th key={field.key}>{field.label}</th>)}<th>Thao tác</th></tr></thead>
                <tbody>
                  {rows.map(row => (
                    <tr key={String(row.id)}>
                      {config.fields.slice(0, 4).map(field => <td key={field.key}>{String(row[field.key] ?? '—')}</td>)}
                      <td><div className="cms-actions"><button onClick={() => active === 'posts' ? navigate(`/dashboard/post/${String(row.id)}/edit`) : active === 'series' ? navigate(`/dashboard/series/${String(row.id)}/edit`) : active === 'tests' ? navigate(`/dashboard/test/${String(row.id)}/edit`) : active === 'courses' ? navigate(`/dashboard/course/${String(row.id)}/edit`) : active === 'skill_trees' ? navigate(`/dashboard/skill-trees/${String(row.id)}/edit`) : (setEditing(row), setCreating(false))}>Sửa</button>{active !== 'users' && <button className="danger" onClick={() => deleteRecord(row.id)}>Xóa</button>}</div></td>
                    </tr>
                  ))}
                  {!rows.length && <tr><td colSpan={5} className="cms-empty">Chưa có dữ liệu</td></tr>}
                </tbody>
              </table>
            </div>
          )}
        </section>}

        {active !== 'posts' && active !== 'tests' && active !== 'skill_trees' && active !== 'skill_assessments' && (creating || editing) && config && (
          <div className="cms-modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setEditing(null) }}>
            <form className="cms-modal" onSubmit={saveRecord}>
              <div className="cms-modal-heading"><div><span>{editing?.id ? 'Chỉnh sửa' : 'Tạo mới'}</span><h2>{config.label}</h2></div><button type="button" onClick={() => { setEditing(null); setCreating(false) }}>×</button></div>
              <div className="cms-form-grid">
                {config.fields.map(field => (
                  <label key={field.key} className={field.type === 'textarea' ? 'full' : ''}>{field.label}
                    {field.type === 'textarea' ? <textarea name={field.key} defaultValue={String(editing?.[field.key] ?? (active === 'courses' ? (field.key === 'imageUrl' ? placeholder : '') : ''))} required={field.required} rows={5} /> :
                    field.type === 'select' ? <select name={field.key} defaultValue={String(editing?.[field.key] ?? 'user')} required={field.required}>{field.options?.map(option => <option key={option} value={option}>{option}</option>)}</select> :
                    <input name={field.key} type={field.type || 'text'} defaultValue={String(editing?.[field.key] ?? (active === 'courses' ? (field.key === 'imageUrl' ? placeholder : '') : ''))} required={field.required} />}
                  </label>
                ))}
              </div>
              <div className="cms-modal-actions"><button type="button" className="cms-secondary" onClick={() => { setEditing(null); setCreating(false) }}>Hủy</button><button type="submit" className="cms-save">Lưu</button></div>
            </form>
          </div>
        )}
      </main>
    </div>
  )
}
