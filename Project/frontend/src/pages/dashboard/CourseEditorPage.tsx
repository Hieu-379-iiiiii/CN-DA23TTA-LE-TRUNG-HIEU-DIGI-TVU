import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { apiRequest } from '../../api'
import ImageUploader from '../../components/ImageUploader'
import SkillTargetPicker from '../../components/SkillTargetPicker'
import { CONTENT_LEVELS, levelLabel } from '../../contentLevel'
import type { ContentLevel, Course, CourseSectionDetail, Post, Skill, SkillLevelTarget, Test, User } from '../../types/database'
import './CourseEditorPage.css'

type ItemDraft = { stepType: 'post' | 'test'; postId?: string; testId?: string }
type SectionDraft = { id?: string; title: string; description: string; items: ItemDraft[] }
export default function CourseEditorPage() {
  const { courseId } = useParams()
  const navigate = useNavigate()
  const isNew = !courseId || courseId === 'new'
  const [user, setUser] = useState<User|null>(null)
  const [posts, setPosts] = useState<Post[]>([])
  const [tests, setTests] = useState<Test[]>([])
  const [skills, setSkills] = useState<Skill[]>([])
  const [skillTargets, setSkillTargets] = useState<SkillLevelTarget[]>([])
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [description, setDescription] = useState('')
  const [imageUrl, setImageUrl] = useState('/images/post_placeholder.jpg')
  const [status, setStatus] = useState<'draft'|'published'>('draft')
  const [accessMode, setAccessMode] = useState<'sequential'|'free'>('sequential')
  const [level, setLevel] = useState<ContentLevel>(1)
  const [sections, setSections] = useState<SectionDraft[]>([{ title: 'Phần 1', description: '', items: [] }])
  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    apiRequest<{data:User}>('/api/users/me').then(({data})=>setUser(data)).catch(()=>setUser(null))
    Promise.all([
      apiRequest<{data:Post[]}>('/api/posts?limit=100'),
      apiRequest<{data:Test[]}>('/api/tests?limit=100'),
      apiRequest<{data:Skill[]}>('/api/skills?limit=100'),
    ]).then(([p,t,s])=>{setPosts(p.data);setTests(t.data);setSkills(s.data)}).catch(()=>undefined)
  }, [])

  useEffect(() => {
    if (isNew) return
    apiRequest<{ data: Course }>(`/api/courses/${courseId}`)
      .then(response => {
        const data = response.data
        setTitle(data.title || '')
        setSlug(data.slug || '')
        setDescription(data.description || '')
        setImageUrl(data.imageUrl || '/images/post_placeholder.jpg')
        setStatus(data.status === 'published' ? 'published' : 'draft')
        setAccessMode(data.accessMode || 'sequential')
        setLevel(data.level || 1)
        setSkillTargets((data.skillTargets || []).map(target => ({ skillId: target.skillId, level: target.level, maxProgress: target.maxProgress ?? 100, increaseAmount: target.increaseAmount ?? 0 })))
        setSections((data.sections || []).map((section: CourseSectionDetail) => ({
          id: section.id,
          title: section.title,
          description: section.description || '',
          items: (section.items || [])
            .filter(item => item.stepType === 'post' || item.stepType === 'test')
            .map(item => ({ stepType: item.stepType, postId: item.postId, testId: item.testId })),
        })))
      })
      .catch((loadError: unknown) => {
        setError(loadError instanceof Error ? loadError.message : 'Không thể tải khóa học')
      })
      .finally(() => setLoading(false))
  }, [courseId, isNew])

  if (user && user.role !== 'admin') return <Navigate to="/" replace />

  function addSection(){setSections(current=>[...current,{title:`Phần ${current.length+1}`,description:'',items:[]}])}
  function moveSection(index:number,direction:-1|1){setSections(current=>{const next=[...current];const target=index+direction;if(target<0||target>=next.length)return current;[next[index],next[target]]=[next[target],next[index]];return next})}
  function addItem(sectionIndex:number,stepType:'post'|'test'){setSections(current=>current.map((section,index)=>index===sectionIndex?{...section,items:[...section.items,{stepType}]}:section))}
  function updateItem(sectionIndex:number,itemIndex:number,patch:Partial<ItemDraft>){setSections(current=>current.map((section,si)=>si===sectionIndex?{...section,items:section.items.map((item,ii)=>ii===itemIndex?{...item,...patch}:item)}:section))}
  function removeItem(sectionIndex:number,itemIndex:number){setSections(current=>current.map((section,si)=>si===sectionIndex?{...section,items:section.items.filter((_,ii)=>ii!==itemIndex)}:section))}
  function moveItem(sectionIndex:number,itemIndex:number,direction:-1|1){setSections(current=>current.map((section,si)=>{if(si!==sectionIndex)return section;const items=[...section.items];const target=itemIndex+direction;if(target<0||target>=items.length)return section;[items[itemIndex],items[target]]=[items[target],items[itemIndex]];return {...section,items}}))}

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!title.trim()) { setError('Vui lòng nhập tiêu đề.'); return }
    setSaving(true)
    setError('')
    const testIds = [...new Set(sections.flatMap(section => section.items
      .filter(item => item.stepType === 'test')
      .map(item => item.testId)
      .filter((id): id is string => Boolean(id))))]
    const payload = { title: title.trim(), slug: slug.trim(), description, imageUrl, status, accessMode, level, skillTargets, sections, testIds }
    try {
      if (isNew) {
        const response = await apiRequest<{ data: Course }>('/api/courses', { method: 'POST', body: JSON.stringify(payload) })
        navigate(`/dashboard/course/${response.data.id}/edit`)
      } else {
        await apiRequest(`/api/courses/${courseId}`, { method: 'PUT', body: JSON.stringify(payload) })
        navigate('/dashboard?entity=courses')
      }
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Không thể lưu khóa học')
    } finally {
      setSaving(false)
    }
  }

  return <div className="course-editor-page">
    <aside className="course-editor-sidebar">
  <button type="button" onClick={() => navigate('/dashboard?entity=courses')}>
    ← Quay lại CMS
  </button>
  <div className="course-editor-skill-picker">
    <SkillTargetPicker
      skills={skills}
      value={skillTargets}
      onChange={setSkillTargets}
      showRewards
      title="Điểm thưởng theo kỹ năng con"
    />
  </div>
</aside>
    <main className="course-editor-main">
      <header className="course-editor-header"><div><span>CẤU TRÚC KHÓA HỌC</span><h1>{isNew?'Tạo khóa học':'Chỉnh sửa khóa học'}</h1></div><div className="course-editor-status"><span>Trạng thái</span><select value={status} onChange={event=>setStatus(event.target.value as 'draft'|'published')}><option value="draft">Bản nháp</option><option value="published">Xuất bản</option></select></div></header>
      {loading?<p>Đang tải...</p>:<form onSubmit={save} className="course-editor-form">
        {error&&<p className="course-editor-error">{error}</p>}
        <section className="course-editor-section course-editor-basics"><label>Tiêu đề khóa học<input value={title} onChange={event=>setTitle(event.target.value)} required /></label><label>Slug<input value={slug} onChange={event=>setSlug(event.target.value)} placeholder="Tự động tạo từ tiêu đề" /></label><label>Mô tả<textarea value={description} onChange={event=>setDescription(event.target.value)} rows={4}/></label><div className="course-editor-cover"><ImageUploader label="Ảnh khóa học" value={imageUrl} onChange={setImageUrl}/></div></section>
        <section className="course-editor-section"><label>Chế độ truy cập<select value={accessMode} onChange={event=>setAccessMode(event.target.value as 'sequential'|'free')}><option value="sequential">Tiến trình tuần tự (khóa bài tiếp theo)</option><option value="free">Tự do điều hướng</option></select></label></section>
        <section className="course-editor-section"><label>Bậc khóa học<select value={level} onChange={event=>setLevel(Number(event.target.value) as ContentLevel)}>{CONTENT_LEVELS.map(value=><option key={value} value={value}>{levelLabel(value)}</option>)}</select></label><p>Bậc tổng quát được dùng khi khóa học chưa gắn kỹ năng con cụ thể.</p></section>
        <section className="course-editor-section"><div className="course-editor-section-heading"><div><span>NỘI DUNG</span><h2>{sections.length} phần</h2></div><button type="button" onClick={addSection}>+ Thêm phần</button></div>
          <div className="course-editor-sections">{sections.map((section,si)=><article className="course-editor-section-card" key={section.id||si}><header><strong>Phần {si+1}</strong><div><button type="button" disabled={si===0} onClick={()=>moveSection(si,-1)}>↑</button><button type="button" disabled={si===sections.length-1} onClick={()=>moveSection(si,1)}>↓</button><button type="button" className="danger" onClick={()=>setSections(current=>current.filter((_,i)=>i!==si))}>Xóa</button></div></header><div className="course-editor-section-fields"><input value={section.title} onChange={event=>setSections(current=>current.map((item,index)=>index===si?{...item,title:event.target.value}:item))} placeholder="Tên phần"/><textarea value={section.description} onChange={event=>setSections(current=>current.map((item,index)=>index===si?{...item,description:event.target.value}:item))} placeholder="Mô tả phần" rows={2}/></div>
            <div className="course-editor-items">{section.items.map((item,ii)=><div className="course-editor-item" key={ii}><select value={item.stepType} onChange={event=>updateItem(si,ii,{stepType:event.target.value as ItemDraft['stepType']})}><option value="post">Bài viết</option><option value="test">Bài kiểm tra</option></select>{item.stepType==='post'&&<select value={item.postId||''} onChange={event=>updateItem(si,ii,{postId:event.target.value})}><option value="">Chọn bài viết</option>{posts.map(post=><option key={post.id} value={post.id}>{post.title}</option>)}</select>}{item.stepType==='test'&&<select value={item.testId||''} onChange={event=>updateItem(si,ii,{testId:event.target.value})}><option value="">Chọn bài kiểm tra</option>{tests.map(test=><option key={test.id} value={test.id}>{test.title}</option>)}</select>}<button type="button" onClick={()=>moveItem(si,ii,-1)} disabled={ii===0}>↑</button><button type="button" onClick={()=>moveItem(si,ii,1)} disabled={ii===section.items.length-1}>↓</button><button type="button" className="danger" onClick={()=>removeItem(si,ii)}>Xóa</button></div>)}</div>
            <div className="course-editor-add-items"><button type="button" onClick={()=>addItem(si,'post')}>+ Bài viết</button><button type="button" onClick={()=>addItem(si,'test')}>+ Bài kiểm tra</button></div>
          </article>)}</div>
        </section>
        <div className="course-editor-actions"><button type="submit" disabled={saving}>{saving?'Đang lưu...':status==='published'?'Xuất bản khóa học':'Lưu khóa học'}</button></div>
      </form>}
    </main>
  </div>
}
