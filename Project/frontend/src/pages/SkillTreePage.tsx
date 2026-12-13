import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { apiRequest } from '../api';
import './SkillTreePage.css';

type ContentItem = {
  id: string;
  contentType: 'post' | 'test';
  contentId: string;
  position: number;
  content: { id: string; title: string; slug?: string } | null;
};

type NodeItem = {
  id: string;
  title: string;
  skillName: string;
  skillId: string;
  positionX: number;
  positionY: number;
  contents: ContentItem[];
};

type ConnectionItem = {
  id: string;
  sourceNodeId: string;
  targetNodeId: string;
  pathPoints: { x: number; y: number }[];
};

type ProgressData = {
  completionPercentage: number;
  completed: boolean;
  nodeProgress: Record<string, { progress: number; completed: boolean }>;
  skillProgress: Record<string, number>;
};

type TreeItem = {
  id: string;
  title: string;
  description?: string;
  nodes: NodeItem[];
  skills: Array<{ skillId: string; skill: { id: string; name: string } }>;
  connections: ConnectionItem[];
  progress?: ProgressData | null;
};

type PanState = {
  startX: number;
  startY: number;
  originX: number;
  originY: number;
};

const MIN_ZOOM = 0.45;
const MAX_ZOOM = 2;

function getOrthogonalPath(
  source: NodeItem,
  target: NodeItem,
  customPoints?: { x: number; y: number }[]
) {
  if (customPoints && customPoints.length > 0) {
    return customPoints
      .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
      .join(' ');
  }

  const sx = source.positionX + 220;
  const sy = source.positionY + 48;
  const tx = target.positionX;
  const ty = target.positionY + 48;
  const midX = sx + (tx - sx) / 2;

  return `M ${sx} ${sy} H ${midX} V ${ty} H ${tx}`;
}

export default function SkillTreePage() {
  const { treeId } = useParams<{ treeId: string }>();
  const navigate = useNavigate();

  const [trees, setTrees] = useState<TreeItem[]>([]);
  const [tree, setTree] = useState<TreeItem | null>(null);
  const [selected, setSelected] = useState<NodeItem | null>(null);
  const [camera, setCamera] = useState({ x: 0, y: 0, zoom: 1 });
  const [pan, setPan] = useState<PanState | null>(null);
  const [currentUser, setCurrentUser] = useState<{ role: 'admin' | 'user' } | null>(
    null
  );

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLElement | null>(null);

  // --- Data Loading ---

  useEffect(() => {
    apiRequest<{ data: TreeItem[] }>('/api/skill-trees?limit=100')
      .then(({ data }) => setTrees(data))
      .catch(() => setTrees([]));

    apiRequest<{ data: { role: 'admin' | 'user' } }>('/api/users/me')
      .then(({ data }) => setCurrentUser(data))
      .catch(() => setCurrentUser(null));
  }, []);

  useEffect(() => {
    if (!treeId) {
      setTree(null);
      setSelected(null);
      return;
    }

    setSelected(null);
    apiRequest<{ data: TreeItem }>(`/api/skill-trees/${treeId}`)
      .then(({ data }) => {
        setTree(data);
        setCamera({ x: 0, y: 0, zoom: 1 });
      })
      .catch(() => setTree(null));
  }, [treeId]);

  // --- Non-Passive Wheel Zoom ---

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      const delta = event.deltaY < 0 ? 0.1 : -0.1;
      setCamera(current => ({
        ...current,
        zoom: Number(
          Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, current.zoom + delta)).toFixed(2)
        ),
      }));
    };

    canvas.addEventListener('wheel', handleWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', handleWheel);
  }, [tree]);

  // --- Click Outside Node Sidebar to Deselect ---

  useEffect(() => {
    if (!selected) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (panelRef.current?.contains(target)) return;
      if (target.closest('.skill-node')) return;
      setSelected(null);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [selected]);

  const skills = useMemo(
    () => tree?.skills.map(item => item.skill) || [],
    [tree]
  );

  // --- Canvas Pan Handlers ---

  function handleCanvasPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setPan({
      startX: event.clientX,
      startY: event.clientY,
      originX: camera.x,
      originY: camera.y,
    });
  }

  function handleCanvasPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!pan) return;
    setCamera(current => ({
      ...current,
      x: pan.originX + (event.clientX - pan.startX),
      y: pan.originY + (event.clientY - pan.startY),
    }));
  }

  function handleCanvasPointerEnd(event: React.PointerEvent<HTMLDivElement>) {
    if (pan && event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setPan(null);
  }

  function resetView() {
    setCamera({ x: 0, y: 0, zoom: 1 });
  }

  // --- Render: Library View ---

  if (!treeId) {
    return (
      <section className="skill-tree-library">
        <header>
          <h1>Cây kỹ năng</h1>
        </header>

        <div className="skill-tree-grid">
          {trees.map(item => (
            <article key={item.id}>
              <button onClick={() => navigate(`/skill-tree/${item.id}`)}>
                <strong>{item.title}</strong>
                <p>
                  {item.description || 'Khám phá nội dung và bài kiểm tra.'}
                </p>
                <span>{item.nodes.length} nút</span>
              </button>
              {currentUser?.role === 'admin' && (
                <button
                  className="tree-edit-link"
                  onClick={() => navigate(`/dashboard/skill-trees/${item.id}/edit`)}
                >
                  Chỉnh sửa
                </button>
              )}
            </article>
          ))}
        </div>
      </section>
    );
  }

  if (!tree) {
    return (
      <section className="detail-state">
        <h1>Đang tải cây kỹ năng...</h1>
      </section>
    );
  }

  // --- Render: Tree Viewer ---

  const nodeProgress = tree.progress?.nodeProgress || {};
  const skillProgress = tree.progress?.skillProgress || {};
  const overallProgress = tree.progress?.completionPercentage || 0;
  const selectedProgress = selected
    ? nodeProgress[selected.id]?.progress || 0
    : 0;
  const selectedCompleted = selected
    ? Boolean(nodeProgress[selected.id]?.completed)
    : false;

  return (
    <div className="skill-tree-viewer">
      <aside className="tree-info-sidebar">
        <button className="tree-back" onClick={() => navigate('/skill-tree')}>
          ← Tất cả cây
        </button>
        <h1>{tree.title}</h1>
        <p>{tree.description || ''}</p>

        <div className="tree-overall">
          <span>Tổng tiến độ</span>
          <strong>{overallProgress}%</strong>
        </div>
        <div className="progress-track">
          <span style={{ width: `${overallProgress}%` }} />
        </div>

        <h3>Kỹ năng</h3>
        <div className="tree-skill-list">
          {skills.map(skill => (
            <div key={skill.id}>
              <span>{skill.name}</span>
              <strong>{skillProgress[skill.id] || 0}%</strong>
            </div>
          ))}
        </div>
      </aside>

      <main className="tree-main">
        <header className="tree-canvas-toolbar">
          <div>
            <strong>{tree.title}</strong>
            <span>
              {tree.nodes.length} nodes · Study rate {overallProgress}%
            </span>
          </div>
          <button onClick={resetView}>Về tâm (0, 0)</button>
        </header>

        <div
          ref={canvasRef}
          className="tree-canvas"
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerEnd}
          onPointerCancel={handleCanvasPointerEnd}
        >
          <div
            className="tree-world"
            style={{
              transform: `translate(${camera.x}px, ${camera.y}px) scale(${camera.zoom})`,
            }}
          >
            <svg
              className="tree-edges"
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
                  <path
                    key={connection.id}
                    d={getOrthogonalPath(
                      source,
                      target,
                      connection.pathPoints
                    )}
                  />
                );
              })}
            </svg>

            {tree.nodes.map(node => {
              const progress = nodeProgress[node.id]?.progress || 0;
              const completed = Boolean(nodeProgress[node.id]?.completed);
              const isSelected = selected?.id === node.id;
              const statusIcon = completed ? '✓' : progress > 0 ? '↗' : '•';
              const statusClass = completed
                ? 'completed'
                : progress > 0
                  ? 'in-progress'
                  : '';

              return (
                <button
                  key={node.id}
                  type="button"
                  className={`skill-node ${isSelected ? 'selected' : ''} ${statusClass}`}
                  style={{
                    left: node.positionX,
                    top: node.positionY,
                    touchAction: 'none',
                  }}
                  onPointerDown={event => event.stopPropagation()}
                  onClick={event => {
                    event.stopPropagation();
                    setSelected(node);
                  }}
                >
                  <span className="node-status">{statusIcon}</span>
                  <strong>{node.title || node.skillName}</strong>
                  <small>{node.skillName}</small>
                  <div className="node-progress">
                    <span style={{ width: `${progress}%` }} />
                  </div>
                  <small>{progress}%</small>
                </button>
              );
            })}
          </div>
        </div>
      </main>

      {selected && (
        <aside ref={panelRef} className="node-content-sidebar">
          <button className="node-close" onClick={() => setSelected(null)}>
            ×
          </button>
          <span className="eyebrow">Node</span>
          <h2>{selected.title || selected.skillName}</h2>
          <p>
            <strong>Kỹ năng:</strong> {selected.skillName}
          </p>

          <div className="node-progress-summary">
            <span>Tiến độ</span>
            <strong>{selectedProgress}%</strong>
          </div>
          <div className="progress-track">
            <span style={{ width: `${selectedProgress}%` }} />
          </div>
          <p className="completion-state">
            {selectedCompleted ? 'Đã hoàn thành' : 'Chưa hoàn thành'}
          </p>

          <h3>Tài liệu học tập</h3>
          <div className="node-content-list">
            {selected.contents.length > 0 ? (
              selected.contents.map(item => (
                <button
                  key={`${item.id}-${item.contentType}-${item.contentId}`}
                  onClick={() =>
                    navigate(
                      item.contentType === 'post'
                        ? `/post/${item.contentId}`
                        : `/test/${item.contentId}`
                    )
                  }
                >
                  <span className={item.contentType}>
                    {item.contentType === 'post' ? 'Bài viết' : 'Kiểm tra'}
                  </span>
                  <strong>{item.content?.title || 'Nội dung'}</strong>
                  <small>
                    Mở {item.contentType === 'post' ? 'bài viết' : 'bài kiểm tra'} →
                  </small>
                </button>
              ))
            ) : (
              <p>Node chưa có nội dung.</p>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}