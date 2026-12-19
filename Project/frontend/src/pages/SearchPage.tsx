import { useEffect, useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { apiRequest } from '../api'
import { postTextPreview } from '../html'
import { CONTENT_LEVELS, levelGroup, levelLabel } from '../contentLevel'
import type { Course, Post, Series, Skill } from '../types/database'
import './SearchPage.css'

interface SkillTreeSearchResult {
  id: string
  title: string
  description?: string
}

interface SearchResponse {
  data: { courses: Course[]; posts: Post[]; series: Series[]; skillTrees: SkillTreeSearchResult[] }
  totals?: { courses: number; posts: number; series: number; skillTrees: number }
}

const LEVEL_OPTIONS: Array<[string, string]> = [['', 'Bất kỳ'], ...CONTENT_LEVELS.map(level => [String(level), levelLabel(level)] as [string, string])]

export default function SearchPage() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [courses, setCourses] = useState<Course[]>([])
  const [series, setSeries] = useState<Series[]>([])
  const [skillTrees, setSkillTrees] = useState<SkillTreeSearchResult[]>([])
  const [skills, setSkills] = useState<Skill[]>([])
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const query = params.get('q') || ''
  const selected = params.get('type') || 'all'
  const sector = params.get('sector') || ''
  const skillParam = params.get('skill') || ''
  const selectedSkills = (params.get('subskill') || skillParam).split(',').filter(Boolean)
  const levelMin = params.get('levelMin') || ''
  const levelMax = params.get('levelMax') || ''
  const rerank = params.get('rerank') === '1'


  useEffect(() => {
    apiRequest<{ data: Skill[] }>('/api/skills?limit=100')
      .then(response => setSkills(response.data))
      .catch(() => setSkills([]))
  }, [])

  useEffect(() => {
    let cancelled = false
    const activeSkills = (params.get('subskill') || skillParam).split(',').filter(Boolean)

    async function loadResults() {
      setLoading(true)
      setError('')
      const searchParams = new URLSearchParams({ limit: '100', type: selected })
      if (query.trim()) searchParams.set('q', query.trim())
      if (sector) searchParams.set('sector', sector)
      if (activeSkills.length) searchParams.set('subskill', activeSkills.join(','))
      if (levelMin) searchParams.set('levelMin', levelMin)
      if (levelMax) searchParams.set('levelMax', levelMax)
      if (rerank) searchParams.set('rerank', '1')

      try {
        const hasFilter = Boolean(query.trim() || sector || activeSkills.length || levelMin || levelMax)
        if (hasFilter || selected !== 'all') {
          const response = await apiRequest<SearchResponse>(`/api/search?${searchParams.toString()}`)
          if (!cancelled) {
            setCourses(response.data.courses)
            setPosts(response.data.posts)
            setSeries(response.data.series)
            setSkillTrees(response.data.skillTrees)
          }
        } else {
          const [courseResponse, postResponse, seriesResponse, treeResponse] = await Promise.all([
            apiRequest<{ data: Course[] }>('/api/courses?limit=100'),
            apiRequest<{ data: Post[] }>('/api/posts/newest?limit=100'),
            apiRequest<{ data: Series[] }>('/api/series/newest?limit=100'),
            apiRequest<{ data: SkillTreeSearchResult[] }>('/api/skill-trees?limit=100'),
          ])
          if (!cancelled) {
            setCourses(courseResponse.data)
            setPosts(postResponse.data)
            setSeries(seriesResponse.data)
            setSkillTrees(treeResponse.data)
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Không thể tải kết quả tìm kiếm')
          setCourses([])
          setPosts([])
          setSeries([])
          setSkillTrees([])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadResults()
    return () => { cancelled = true }
  }, [query, selected, sector, skillParam, params, levelMin, levelMax, rerank])

  const setType = (type: string) => {
    const next = new URLSearchParams(params)
    next.set('type', type)
    setParams(next)
  }

  const toggleSkillTag = (skillId: string) => {
    const next = new URLSearchParams(params)
    const current = (next.get('subskill') || next.get('skill') || '').split(',').filter(Boolean)
    const updated = current.includes(skillId)
      ? current.filter(id => id !== skillId)
      : [...current, skillId]
    if (updated.length) next.set('subskill', updated.join(','))
    else next.delete('subskill')
    next.delete('skill')
    setParams(next)
  }

  const setRange = (key: 'levelMin' | 'levelMax', value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    const min = next.get('levelMin') || ''
    const max = next.get('levelMax') || ''
    if (min && max && Number(min) > Number(max)) {
      next.set(key === 'levelMin' ? 'levelMax' : 'levelMin', value)
    }
    setParams(next)
  }

  const toggleRerank = () => {
    const next = new URLSearchParams(params)
    if (rerank) next.delete('rerank')
    else next.set('rerank', '1')
    setParams(next)
  }

  const total = selected === 'course' ? courses.length
    : selected === 'post' ? posts.length
      : selected === 'series' ? series.length
        : selected === 'skillTree' ? skillTrees.length
          : courses.length + posts.length + series.length + skillTrees.length

  return (
    <div className="search-page">
      <aside className="search-sidebar">
        <h2>Bộ lọc</h2>
        <div className="filter-group">
          <h3>Loại kết quả</h3>
          {[
            ['all', 'Tất cả'], ['post', 'Bài viết'], ['course', 'Khóa học'], ['series', 'Chuỗi bài'], ['skillTree', 'Cây kỹ năng'],
          ].map(([value, label]) => (
            <button type="button" key={value} className={selected === value ? 'selected' : ''} onClick={() => setType(value)}>
              <span className="filter-radio" /><span>{label}</span>{value === 'all' && <b>{total}</b>}
            </button>
          ))}
        </div>
        <div className="filter-group">
          <h3>Khoảng bậc</h3>
          <label className="search-level-select">Từ<select value={levelMin} onChange={event => setRange('levelMin', event.target.value)}>{LEVEL_OPTIONS.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
          <label className="search-level-select">Đến<select value={levelMax} onChange={event => setRange('levelMax', event.target.value)}>{LEVEL_OPTIONS.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
        </div>
        <div className="filter-group">
          <h3>Cá nhân hóa</h3>
          <label><input type="checkbox" checked={rerank} onChange={toggleRerank} /> Ưu tiên kỹ năng & trường</label>
          <small className="search-filter-hint">BM25 vẫn là tín hiệu xếp hạng chính.</small>
        </div>
        <div className="filter-group">
          <h3>Tag kỹ năng</h3>
          {skills.map(skill => (
            <label key={skill.id}>
              <input type="checkbox" checked={selectedSkills.includes(skill.id)} onChange={() => toggleSkillTag(skill.id)} />
              {skill.name}
            </label>
          ))}
        </div>
      </aside>

      <main className="search-results">
        <div className="search-summary">
          <div><span>KẾT QUẢ TÌM KIẾM</span><h1>{query ? `“${query}”` : sector ? 'Theo lĩnh vực' : 'Khám phá tất cả'}</h1></div>
          <strong>{loading ? 'Đang tải...' : `${total} kết quả`}</strong>
        </div>
        {error && <p className="auth-recovery-note">{error}</p>}

        {(selected === 'all' || selected === 'course') && (
          <section className="result-section">
            <div className="result-heading"><h2>Khóa học</h2><span>{courses.length}</span></div>
            <div className="course-results">
              {courses.map(course => (
                <button type="button" className="course-result" key={course.id} onClick={() => navigate(`/course/${course.slug}`)}>
                  {course.imageUrl && <img src={course.imageUrl} alt="" />}
                  <div><span className="result-kind">KHÓA HỌC</span><h3>{course.title}</h3><p>{course.description}</p><b className={`course-level level-group-${levelGroup(course.level || 1).key}`}>{levelLabel(course.level || 1)} · Khóa học</b></div>
                </button>
              ))}
            </div>
          </section>
        )}

        {(selected === 'all' || selected === 'series') && (
          <section className="result-section">
            <div className="result-heading"><h2>Chuỗi bài</h2><span>{series.length}</span></div>
            <div className="search-extra-results">
              {series.map(item => <button type="button" className="search-extra-result" key={item.id} onClick={() => navigate(`/series/${item.slug}`)}>
                <span className="result-kind">CHUỖI BÀI</span><h3>{item.title}</h3><p>{item.description}</p>
              </button>)}
            </div>
          </section>
        )}

        {(selected === 'all' || selected === 'skillTree') && (
          <section className="result-section">
            <div className="result-heading"><h2>Cây kỹ năng</h2><span>{skillTrees.length}</span></div>
            <div className="search-extra-results">
              {skillTrees.map(item => <button type="button" className="search-extra-result" key={item.id} onClick={() => navigate(`/skill-tree/${item.id}`)}>
                <span className="result-kind">CÂY KỸ NĂNG</span><h3>{item.title}</h3><p>{item.description}</p>
              </button>)}
            </div>
          </section>
        )}

        {(selected === 'all' || selected === 'post') && (
          <section className="result-section">
            <div className="result-heading"><h2>Bài viết</h2><span>{posts.length}</span></div>
            <div className="post-results">
              {posts.map(post => (
                <article className="post-result" key={post.id} role="link" tabIndex={0} onClick={() => navigate(`/post/${post.slug}`)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') navigate(`/post/${post.slug}`) }}>
                  {post.imageUrl && <img src={post.imageUrl} alt="" />}
                  <div><span className="result-kind">BÀI VIẾT</span><h3>{post.title}</h3><p>{postTextPreview(post.content)}</p><b>{post.slug}</b></div>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  )
}
