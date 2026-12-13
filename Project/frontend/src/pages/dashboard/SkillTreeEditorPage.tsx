import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { apiRequest } from '../../api';
import type { Post, Skill, Test } from '../../types/database';
import './SkillTreeEditorPage.css';

type NodeContent = {
  id: string;
  contentType: 'post' | 'test';
  contentId: string;
  position: number;
};

type NodeItem = {
  id: string;
  title?: string;
  skillId: string;
  skillName?: string;
  positionX: number;
  positionY: number;
  contents: NodeContent[];
};

type Connection = {
  id: string;
  sourceNodeId: string;
  targetNodeId: string;
  pathPoints: { x: number; y: number }[];
};

type Tree = {
  id: string;
  title: string;
  description?: string;
  nodes: NodeItem[];
  skills: Array<{ skillId: string; skill: Skill }>;
  connections: Connection[];
};

type DragState = {
  nodeId: string;
  startX: number;
  startY: number;
  originX: number;
  originY: number;
  currentX: number;
  currentY: number;
  moved: boolean;
};

type PanState = {
  startX: number;
  startY: number;
  originX: number;
  originY: number;
};

const DRAG_THRESHOLD_PX = 4;
const MIN_ZOOM = 0.45;
const MAX_ZOOM = 2;

export default function SkillTreeEditorPage() {
  const { treeId } = useParams<{ treeId: string }>();
  const navigate = useNavigate();

  const [tree, setTree] = useState<Tree | null>(null);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [tests, setTests] = useState<Test[]>([]);

  const [selected, setSelected] = useState<NodeItem | null>(null);
  const [camera, setCamera] = useState({ x: 0, y: 0, zoom: 1 });
  const [drag, setDrag] = useState<DragState | null>(null);
  const [pan, setPan] = useState<PanState | null>(null);
  const [linkSource, setLinkSource] = useState<string | null>(null);

  const [error, setError] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [treeSkillIds, setTreeSkillIds] = useState<string[]>([]);

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLElement | null>(null);
  const suppressClickRef = useRef(false);

  function applyTreeData(data: Tree) {
    setTree(data);
    setTitle(data.title);
    setDescription(data.description || '');
    setTreeSkillIds(data.skills.map(item => item.skillId));

    setSelected(prev =>
      prev ? data.nodes.find(node => node.id === prev.id) ?? null : null
    );
  }

  async function loadTree(id: string) {
    const { data } = await apiRequest<{ data: Tree }>(`/api/skill-trees/${id}`);
    applyTreeData(data);
    return data;
  }

  useEffect(() => {
    let ignore = false;

    Promise.all([
      apiRequest<{ data: Skill[] }>('/api/skills?limit=100'),
      apiRequest<{ data: Post[] }>('/api/posts?limit=100'),
      apiRequest<{ data: Test[] }>('/api/tests?limit=100'),
    ])
      .then(([skillsRes, postsRes, testsRes]) => {
        if (ignore) return;
        setSkills(skillsRes.data);
        setPosts(postsRes.data);
        setTests(testsRes.data);
      })
      .catch(() => undefined);

    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    if (!treeId) return;
    let ignore = false;

    (async () => {
      try {
        const { data } = await apiRequest<{ data: Tree }>(
          `/api/skill-trees/${treeId}`
        );
        if (!ignore) {
          applyTreeData(data);
        }
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : 'Không thể tải');
        }
      }
    })();

    return () => {
      ignore = true;
    };
  }, [treeId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.1 : -0.1;
      setCamera(prev => ({
        ...prev,
        zoom: Number(
          Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, prev.zoom + delta)).toFixed(2)
        ),
      }));
    };

    canvas.addEventListener('wheel', handleWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', handleWheel);
  }, [tree]);

  useEffect(() => {
    if (!selected) return;

    const handleDocumentPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (panelRef.current?.contains(target)) return;
      if (target.closest('.editor-node')) return;
      setSelected(null);
    };

    document.addEventListener('pointerdown', handleDocumentPointerDown);
    return () =>
      document.removeEventListener('pointerdown', handleDocumentPointerDown);
  }, [selected]);

  async function saveTreeInfo() {
    if (!treeId) return;
    try {
      await apiRequest(`/api/skill-trees/${treeId}`, {
        method: 'PUT',
        body: JSON.stringify({ title, description, skillIds: treeSkillIds }),
      });
      await loadTree(treeId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu');
    }
  }

  async function createTree() {
    if (!title.trim()) {
      setError('Tên cây kỹ năng là bắt buộc');
      return;
    }
    try {
      const { data } = await apiRequest<{ data: Tree }>('/api/skill-trees', {
        method: 'POST',
        body: JSON.stringify({ title, description, skillIds: treeSkillIds }),
      });
      navigate(`/dashboard/skill-trees/${data.id}/edit`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tạo');
    }
  }

  async function addNode() {
    if (!tree || !skills.length) return;

    const skillId = treeSkillIds[0] || skills[0].id;
    if (!treeSkillIds.length) {
      setTreeSkillIds([skillId]);
    }

    const rect = canvasRef.current?.getBoundingClientRect();
    const centerScreenX = rect ? rect.width / 2 : 400;
    const centerScreenY = rect ? rect.height / 2 : 300;
    const stagger = (tree.nodes.length % 5) * 20;

    const positionX =
      Math.round((centerScreenX - camera.x) / camera.zoom) + stagger;
    const positionY =
      Math.round((centerScreenY - camera.y) / camera.zoom) + stagger;

    try {
      await apiRequest<{ data: NodeItem }>(
        `/api/skill-tree-nodes/${tree.id}/nodes`,
        {
          method: 'POST',
          body: JSON.stringify({
            skillId,
            title: 'Nút kỹ năng',
            positionX,
            positionY,
          }),
        }
      );
      await loadTree(tree.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tạo nút');
    }
  }

  async function saveNode() {
    if (!tree || !selected) return;
    const latestNode = tree.nodes.find(n => n.id === selected.id) ?? selected;

    try {
      await apiRequest(`/api/skill-tree-nodes/${selected.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: selected.title,
          skillId: selected.skillId,
          positionX: latestNode.positionX,
          positionY: latestNode.positionY,
          contents: selected.contents,
        }),
      });
      await loadTree(tree.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu nút');
    }
  }

  async function deleteNode() {
    if (!selected) return;
    if (!confirm('Xóa nút này và các kết nối liên quan?')) return;

    try {
      await apiRequest(`/api/skill-tree-nodes/${selected.id}`, {
        method: 'DELETE',
      });
      setSelected(null);
      if (tree) await loadTree(tree.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xóa');
    }
  }

  async function handleNodeClick(node: NodeItem) {
    if (linkSource === '__select_source') {
      setLinkSource(node.id);
      setError('Đã chọn node nguồn. Chọn node đích để tạo kết nối.');
      return;
    }

    if (linkSource && linkSource !== node.id && tree) {
      try {
        await apiRequest('/api/skill-tree-connections', {
          method: 'POST',
          body: JSON.stringify({
            skillTreeId: tree.id,
            sourceNodeId: linkSource,
            targetNodeId: node.id,
            pathPoints: [],
          }),
        });
        setLinkSource(null);
        setError('');
        await loadTree(tree.id);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Không thể kết nối');
        setLinkSource(null);
      }
      return;
    }

    setSelected(node);
  }

  async function deleteConnection(connectionId: string) {
    try {
      await apiRequest(`/api/skill-tree-connections/${connectionId}`, {
        method: 'DELETE',
      });
      if (tree) await loadTree(tree.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xóa đường nối');
    }
  }

  async function editPath(connection: Connection) {
    const value = prompt(
      'Nhập tọa độ đường nối dạng JSON, ví dụ [[100,0],[100,100]]',
      JSON.stringify(connection.pathPoints)
    );
    if (!value) return;

    try {
      const points = JSON.parse(value);
      if (!Array.isArray(points)) throw new Error('Phải là mảng');

      const normalized = points
        .map(point =>
          Array.isArray(point)
            ? { x: Number(point[0]), y: Number(point[1]) }
            : { x: Number(point.x), y: Number(point.y) }
        )
        .filter(point => Number.isFinite(point.x) && Number.isFinite(point.y));

      await apiRequest(`/api/skill-tree-connections/${connection.id}`, {
        method: 'PUT',
        body: JSON.stringify({ pathPoints: normalized }),
      });
      if (tree) await loadTree(tree.id);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Tọa độ đường nối không hợp lệ'
      );
    }
  }

  // --- Node Drag Handlers ---

  function handleNodePointerDown(
    e: React.PointerEvent<HTMLButtonElement>,
    node: NodeItem
  ) {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);

    suppressClickRef.current = false;
    setDrag({
      nodeId: node.id,
      startX: e.clientX,
      startY: e.clientY,
      originX: node.positionX,
      originY: node.positionY,
      currentX: node.positionX,
      currentY: node.positionY,
      moved: false,
    });
  }

  function handleNodePointerMove(e: React.PointerEvent<HTMLButtonElement>) {
    if (!drag || !e.currentTarget.hasPointerCapture(e.pointerId)) return;

    const rawDx = e.clientX - drag.startX;
    const rawDy = e.clientY - drag.startY;
    const moved =
      drag.moved || Math.hypot(rawDx, rawDy) > DRAG_THRESHOLD_PX;

    const nextX = Math.round(drag.originX + rawDx / camera.zoom);
    const nextY = Math.round(drag.originY + rawDy / camera.zoom);

    setDrag(prev =>
      prev ? { ...prev, currentX: nextX, currentY: nextY, moved } : null
    );

    setTree(prev =>
      prev
        ? {
            ...prev,
            nodes: prev.nodes.map(n =>
              n.id === drag.nodeId
                ? { ...n, positionX: nextX, positionY: nextY }
                : n
            ),
          }
        : prev
    );

    setSelected(prev =>
      prev && prev.id === drag.nodeId
        ? { ...prev, positionX: nextX, positionY: nextY }
        : prev
    );
  }

  async function handleNodePointerUp(
    e: React.PointerEvent<HTMLButtonElement>,
    node: NodeItem
  ) {
    if (!drag || drag.nodeId !== node.id) return;

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const finishedDrag = drag;
    setDrag(null);

    if (!finishedDrag.moved) return;

    suppressClickRef.current = true;
    if (!tree) return;

    try {
      await apiRequest(`/api/skill-tree-nodes/${node.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: node.title,
          skillId: node.skillId,
          positionX: finishedDrag.currentX,
          positionY: finishedDrag.currentY,
          contents: node.contents,
        }),
      });
      await loadTree(tree.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu vị trí node');
    }
  }

  function handleNodePointerCancel(e: React.PointerEvent<HTMLButtonElement>) {
    if (!drag) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const { nodeId, originX, originY } = drag;
    setDrag(null);

    setTree(prev =>
      prev
        ? {
            ...prev,
            nodes: prev.nodes.map(n =>
              n.id === nodeId
                ? { ...n, positionX: originX, positionY: originY }
                : n
            ),
          }
        : prev
    );
  }

  // --- Canvas Pan Handlers ---

  function handleCanvasPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.button !== 0 || drag) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setPan({
      startX: e.clientX,
      startY: e.clientY,
      originX: camera.x,
      originY: camera.y,
    });
  }

  function handleCanvasPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!pan || drag) return;
    setCamera(prev => ({
      ...prev,
      x: pan.originX + (e.clientX - pan.startX),
      y: pan.originY + (e.clientY - pan.startY),
    }));
  }

  function handleCanvasPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (pan && e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setPan(null);
  }

  // --- Connection Geometry ---

  function getOrthogonalPath(
    source: NodeItem,
    target: NodeItem,
    customPoints: { x: number; y: number }[]
  ) {
    if (customPoints.length > 0) {
      return customPoints
        .map((p, index) => `${index === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
        .join(' ');
    }

    const sx = source.positionX + 220;
    const sy = source.positionY + 41;
    const tx = target.positionX;
    const ty = target.positionY + 41;
    const midX = sx + (tx - sx) / 2;

    return `M ${sx} ${sy} H ${midX} V ${ty} H ${tx}`;
  }

  // --- Render: Create Mode ---

  if (!treeId) {
    return (
      <div className="skill-editor">
        <aside className="editor-info">
          <button onClick={() => navigate('/dashboard')}>← Dashboard</button>
          <h1>Tạo Skill Tree</h1>

          <label>
            Tên
            <input value={title} onChange={e => setTitle(e.target.value)} />
          </label>

          <label>
            Mô tả
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
            />
          </label>

          <h3>Kỹ năng</h3>
          {skills.map(skill => (
            <label className="skill-check" key={skill.id}>
              <input
                type="checkbox"
                checked={treeSkillIds.includes(skill.id)}
                onChange={e =>
                  setTreeSkillIds(prev =>
                    e.target.checked
                      ? [...prev, skill.id]
                      : prev.filter(id => id !== skill.id)
                  )
                }
              />
              {skill.name}
            </label>
          ))}

          <button className="editor-save" onClick={createTree}>
            Tạo và mở editor
          </button>
          {error && <p className="editor-error">{error}</p>}
        </aside>
      </div>
    );
  }

  if (!tree) {
    return (
      <section className="detail-state">
        <h1>Đang tải...</h1>
      </section>
    );
  }

  // --- Render: Editor Mode ---

  return (
    <div className="skill-editor">
      <aside className="editor-info">
        <button onClick={() => navigate('/dashboard')}>← Dashboard</button>
        <h1>Skill Tree Editor</h1>

        <label>
          Tên
          <input value={title} onChange={e => setTitle(e.target.value)} />
        </label>

        <label>
          Mô tả
          <textarea
            value={description}
            onChange={e => setDescription(e.target.value)}
          />
        </label>

        <h3>Kỹ năng trong cây</h3>
        {skills.map(skill => (
          <label className="skill-check" key={skill.id}>
            <input
              type="checkbox"
              checked={treeSkillIds.includes(skill.id)}
              onChange={e =>
                setTreeSkillIds(prev =>
                  e.target.checked
                    ? [...prev, skill.id]
                    : prev.filter(id => id !== skill.id)
                )
              }
            />
            {skill.name}
          </label>
        ))}

        <button className="editor-save" onClick={saveTreeInfo}>
          Lưu cây
        </button>
        {error && <p className="editor-error">{error}</p>}
      </aside>

      <main className="editor-main">
        <header className="editor-toolbar">
          <div>
            <strong>{tree.title}</strong>
            <span>{tree.nodes.length} nodes</span>
          </div>
          <div>
            <button onClick={addNode}>+ Thêm node</button>
            <button
              className={linkSource ? 'active' : ''}
              onClick={() =>
                setLinkSource(linkSource ? null : '__select_source')
              }
            >
              {linkSource === '__select_source'
                ? 'Chọn node nguồn'
                : linkSource
                  ? 'Chọn node đích'
                  : 'Tạo kết nối'}
            </button>
            <button onClick={() => setCamera({ x: 0, y: 0, zoom: 1 })}>
              Về tâm
            </button>
          </div>
        </header>

        <div
          ref={canvasRef}
          className="editor-canvas"
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerUp}
          onPointerCancel={handleCanvasPointerUp}
        >
          <div
            className="editor-world"
            style={{
              transform: `translate(${camera.x}px, ${camera.y}px) scale(${camera.zoom})`,
            }}
          >
            <svg
              className="editor-edges"
              width="2400"
              height="1600"
              viewBox="-1200 -800 2400 1600"
            >
              {tree.connections.map(connection => {
                const source = tree.nodes.find(
                  n => n.id === connection.sourceNodeId
                );
                const target = tree.nodes.find(
                  n => n.id === connection.targetNodeId
                );
                if (!source || !target) return null;

                return (
                  <g key={connection.id}>
                    <path
                      d={getOrthogonalPath(
                        source,
                        target,
                        connection.pathPoints
                      )}
                      onDoubleClick={() => editPath(connection)}
                    />
                    <circle
                      r="7"
                      cx={target.positionX}
                      cy={target.positionY + 38}
                      onClick={() => deleteConnection(connection.id)}
                    />
                  </g>
                );
              })}
            </svg>

            {tree.nodes.map(node => {
              const skillName =
                skills.find(s => s.id === node.skillId)?.name || '';
              const isSelected = selected?.id === node.id;
              const isDragging = drag?.nodeId === node.id;

              return (
                <button
                  key={node.id}
                  type="button"
                  className={`editor-node ${isSelected ? 'selected' : ''} ${isDragging ? 'dragging' : ''}`}
                  style={{
                    left: node.positionX,
                    top: node.positionY,
                    touchAction: 'none',
                  }}
                  onPointerDown={e => handleNodePointerDown(e, node)}
                  onPointerMove={handleNodePointerMove}
                  onPointerUp={e => handleNodePointerUp(e, node)}
                  onPointerCancel={handleNodePointerCancel}
                  onClick={e => {
                    e.stopPropagation();
                    if (suppressClickRef.current) {
                      suppressClickRef.current = false;
                      return;
                    }
                    handleNodeClick(node);
                  }}
                >
                  <strong>{node.title || node.skillName || 'Node'}</strong>
                  <small>{skillName}</small>
                </button>
              );
            })}
          </div>
        </div>
      </main>

      {selected && (
        <aside ref={panelRef} className="editor-node-panel">
          <button className="node-close" onClick={() => setSelected(null)}>
            ×
          </button>
          <h2>Cấu hình node</h2>

          <label>
            Tên node
            <input
              value={selected.title || ''}
              onChange={e =>
                setSelected({ ...selected, title: e.target.value })
              }
            />
          </label>

          <label>
            Skill
            <select
              value={selected.skillId}
              onChange={e =>
                setSelected({ ...selected, skillId: e.target.value })
              }
            >
              {skills.map(skill => (
                <option key={skill.id} value={skill.id}>
                  {skill.name}
                </option>
              ))}
            </select>
          </label>

          <h3>Nội dung</h3>
          <label>
            Thêm bài viết
            <select
              value=""
              onChange={e => {
                const id = e.target.value;
                if (!id) return;
                setSelected({
                  ...selected,
                  contents: [
                    ...selected.contents,
                    {
                      id: '',
                      contentType: 'post',
                      contentId: id,
                      position: selected.contents.length,
                    },
                  ],
                });
              }}
            >
              <option value="">Chọn bài viết...</option>
              {posts.map(post => (
                <option key={post.id} value={post.id}>
                  {post.title}
                </option>
              ))}
            </select>
          </label>

          <label>
            Thêm bài kiểm tra
            <select
              value=""
              onChange={e => {
                const id = e.target.value;
                if (!id) return;
                setSelected({
                  ...selected,
                  contents: [
                    ...selected.contents,
                    {
                      id: '',
                      contentType: 'test',
                      contentId: id,
                      position: selected.contents.length,
                    },
                  ],
                });
              }}
            >
              <option value="">Chọn bài kiểm tra...</option>
              {tests.map(test => (
                <option key={test.id} value={test.id}>
                  {test.title}
                </option>
              ))}
            </select>
          </label>

          <div className="editor-content-list">
            {selected.contents.map((item, index) => {
              const contentTitle =
                item.contentType === 'post'
                  ? posts.find(p => p.id === item.contentId)?.title
                  : tests.find(t => t.id === item.contentId)?.title;

              return (
                <div key={`${item.contentType}-${item.contentId}-${index}`}>
                  <span>
                    {item.contentType === 'post' ? 'Bài viết' : 'Kiểm tra'}
                  </span>
                  <strong>{contentTitle}</strong>
                  <button
                    onClick={() =>
                      setSelected({
                        ...selected,
                        contents: selected.contents.filter(
                          (_, i) => i !== index
                        ),
                      })
                    }
                  >
                    ×
                  </button>
                </div>
              );
            })}
          </div>

          <div className="editor-node-actions">
            <button onClick={saveNode}>Lưu node</button>
            <button className="danger" onClick={deleteNode}>
              Xóa node
            </button>
          </div>
        </aside>
      )}
    </div>
  );
}