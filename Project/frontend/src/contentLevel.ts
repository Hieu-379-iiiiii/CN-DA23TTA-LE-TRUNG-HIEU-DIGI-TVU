import type { ContentLevel } from './types/database'
import './contentLevel.css'

export const CONTENT_LEVELS: ContentLevel[] = [1, 2, 3, 4, 5, 6, 7, 8]

export function levelGroup(level: number) {
  if (level <= 2) return { key: 'basic', label: 'Cơ bản' }
  if (level <= 4) return { key: 'intermediate', label: 'Trung cấp' }
  if (level <= 6) return { key: 'advanced', label: 'Nâng cao' }
  return { key: 'expert', label: 'Chuyên sâu' }
}

export function levelLabel(level: number) {
  const { label } = levelGroup(level)
  return `${label} · Bậc ${level}`
}
