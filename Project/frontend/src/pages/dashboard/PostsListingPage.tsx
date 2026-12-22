import { useMemo, useState } from 'react'
import './PostsListingPage.css'

type PostRow = Record<string, unknown> & {
  id?: string
  title?: string
  slug?: string
  content?: string
  authorId?: string | null
  visibility?: string
  course?: { id?: string; title?: string } | null
  steps?: { course?: { id?: string; title?: string } | null }[]
}

type PostsListingPageProps = {
  posts: PostRow[]
  loading: boolean
  error: string
  onCreate: () => void
  onEdit: (id: string) => void
  onDelete: (id: string) => void
}

function getCourseNames(post: PostRow) {
  return [...new Set([post.course?.title, ...(post.steps ?? []).map(step => step.course?.title)].filter((title): title is string => Boolean(title)))]
}

export default function PostsListingPage({ posts, loading, error, onCreate, onEdit, onDelete }: PostsListingPageProps) {
  const [search, setSearch] = useState('')
  const filteredPosts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    if (!query) return posts
    return posts.filter(post => {
      const courseNames = getCourseNames(post).join(' ')
      return [post.title, post.slug, post.content, courseNames]
        .some(value => String(value ?? '').toLocaleLowerCase().includes(query))
    })
  }, [posts, search])

  return (
    <section className="cms-panel posts-listing">
      <div className="cms-panel-heading">
        <div><span>Dữ liệu</span><h2>Bài viết</h2></div>
        <button type="button" className="cms-add" onClick={onCreate}>+ Thêm mới</button>
      </div>

      <div className="posts-listing-toolbar">
        <label className="posts-search">
          <span className="posts-search-icon" aria-hidden="true">⌕</span>
          <input
            type="search"
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder="Tìm theo tiêu đề, nội dung hoặc khóa học..."
            aria-label="Tìm bài viết"
          />
        </label>
        <span className="posts-result-count">{filteredPosts.length} / {posts.length} bài viết</span>
      </div>

      {error && <p className="cms-error">{error}</p>}
      {loading ? <p className="cms-empty">Đang tải...</p> : (
        <div className="cms-table-wrap">
          <table className="cms-table posts-table">
            <thead><tr><th>Bài viết</th><th>Khóa học</th><th>Phạm vi</th><th>Tác giả</th><th>Thao tác</th></tr></thead>
            <tbody>
              {filteredPosts.map(post => {
                const id = String(post.id ?? '')
                const courseNames = getCourseNames(post)
                const isCoursePost = courseNames.length > 0 || post.visibility === 'course' || Boolean(post.courseId)
                return (
                  <tr key={id}>
                    <td className="posts-title-cell"><strong>{String(post.title ?? '—')}</strong><small>{String(post.slug ?? '')}</small></td>
                    <td>{courseNames.length ? courseNames.join(', ') : isCoursePost ? 'Bài học khóa học' : '—'}</td>
                    <td><span className={`posts-visibility ${isCoursePost ? 'course' : ''}`}>{isCoursePost ? 'Khóa học' : String(post.visibility ?? 'Độc lập')}</span></td>
                    <td>{String(post.authorId ?? '—')}</td>
                    <td><div className="cms-actions"><button onClick={() => onEdit(id)}>Sửa</button><button className="danger" onClick={() => onDelete(id)}>Xóa</button></div></td>
                  </tr>
                )
              })}
              {!filteredPosts.length && <tr><td colSpan={5} className="cms-empty">{search ? 'Không tìm thấy bài viết phù hợp' : 'Chưa có dữ liệu'}</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
