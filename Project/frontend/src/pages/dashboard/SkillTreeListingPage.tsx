import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiRequest } from '../../api'
import './SkillTreeListingPage.css'

type Tree = {
  id: string
  title: string
  description?: string
  nodes?: unknown[]
}

export default function SkillTreeListingPage() {
  const navigate = useNavigate()
  const [trees, setTrees] = useState<Tree[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    apiRequest<{ data: Tree[] }>('/api/skill-trees?limit=100')
      .then(({ data }) => setTrees(data))
      .catch(err => setError(err instanceof Error ? err.message : 'Không thể tải cây kỹ năng'))
      .finally(() => setLoading(false))
  }, [])

  async function deleteTree(tree: Tree) {
    if (!window.confirm(`Xóa cây kỹ năng "${tree.title}"?`)) return
    try {
      await apiRequest(`/api/skill-trees/${tree.id}`, { method: 'DELETE' })
      setTrees(current => current.filter(item => item.id !== tree.id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xóa cây kỹ năng')
    }
  }

  return (
    <main className="skill-tree-listing-page">
      <aside className="skill-tree-listing-sidebar">
        <button type="button" onClick={() => navigate('/dashboard')}>← Dashboard</button>
        <h2>Cây kỹ năng</h2>
        <p>Danh sách các lộ trình kỹ năng.</p>
      </aside>

      <section className="skill-tree-listing-main">
        <header>
          <div>
            <span>QUẢN TRỊ</span>
            <h1>Tất cả cây kỹ năng</h1>
          </div>
          <button type="button" className="skill-tree-add" onClick={() => navigate('/dashboard/skill-trees/new')}>
            + Tạo cây mới
          </button>
        </header>

        {error && <p className="skill-tree-listing-error">{error}</p>}
        {loading ? <p className="skill-tree-listing-empty">Đang tải...</p> : (
          <div className="skill-tree-listing-grid">
            {trees.map(tree => (
              <article key={tree.id}>
                <div>
                  <span className="skill-tree-card-label">SKILL TREE</span>
                  <h2>{tree.title}</h2>
                  <p>{tree.description || 'Chưa có mô tả.'}</p>
                  <small>{tree.nodes?.length ?? 0} nút</small>
                </div>
                <footer>
                  <button type="button" onClick={() => navigate(`/skill-tree/${tree.id}`)}>Xem</button>
                  <button type="button" onClick={() => navigate(`/dashboard/skill-trees/${tree.id}/edit`)}>Chỉnh sửa</button>
                  <button type="button" className="danger" onClick={() => deleteTree(tree)}>Xóa</button>
                </footer>
              </article>
            ))}
            {!trees.length && <p className="skill-tree-listing-empty">Chưa có cây kỹ năng nào.</p>}
          </div>
        )}
      </section>
    </main>
  )
}
