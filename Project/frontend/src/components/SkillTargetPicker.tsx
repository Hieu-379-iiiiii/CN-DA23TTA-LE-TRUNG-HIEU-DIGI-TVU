import { useState } from 'react'
import type { ContentLevel, Skill, SkillLevelTarget } from '../types/database'
import { CONTENT_LEVELS, levelLabel } from '../contentLevel'
import './SkillTargetPicker.css'

type Props = {
  skills: Skill[]
  value: SkillLevelTarget[]
  onChange: (targets: SkillLevelTarget[]) => void
  showRewards?: boolean
  title?: string
}

export default function SkillTargetPicker({ skills, value, onChange, showRewards = false, title = 'Kỹ năng con mục tiêu' }: Props) {
  const [query, setQuery] = useState('')
  const [selectedSkillId, setSelectedSkillId] = useState('')
  const parentIds = new Set(skills.map(skill => skill.parentId).filter((id): id is string => Boolean(id)))
  const subskills = skills.filter(skill => Boolean(skill.parentId) && !parentIds.has(skill.id))
  const selected = new Map(value.map(target => [target.skillId, target]))
  const available = subskills
    .filter(skill => !selected.has(skill.id))
    .filter(skill => {
      const parent = skills.find(item => item.id === skill.parentId)
      const text = `${skill.name} ${parent?.name || ''}`.toLocaleLowerCase()
      return text.includes(query.trim().toLocaleLowerCase())
    })

  function addTarget() {
    if (!selectedSkillId) return
    onChange([...value, {
      skillId: selectedSkillId,
      level: 1,
      ...(showRewards ? { maxProgress: 100, increaseAmount: 5 } : {}),
    }])
    setSelectedSkillId('')
  }

  function update(skillId: string, patch: Partial<SkillLevelTarget>) {
    onChange(value.map(target => target.skillId === skillId ? { ...target, ...patch } : target))
  }

  function remove(skillId: string) {
    onChange(value.filter(target => target.skillId !== skillId))
  }

  return <section className={`skill-target-picker${showRewards ? ' with-rewards' : ''}`}>
    <header><div><strong>{title}</strong><p>{showRewards ? 'Thưởng chỉ áp dụng khi hoàn thành khóa học; mức tăng bị giới hạn bởi bậc kỹ năng đã chọn.' : 'Thêm kỹ năng cụ thể để gợi ý nội dung phù hợp.'}</p></div><span>{selected.size} đã thêm</span></header>
    {!subskills.length ? <p className="skill-target-empty">Chưa có kỹ năng con để chọn.</p> : <>
      <div className="skill-target-add">
        <input aria-label="Tìm kỹ năng con" value={query} onChange={event => { setQuery(event.target.value); setSelectedSkillId('') }} placeholder="Tìm kỹ năng con…" />
        <select aria-label="Chọn kỹ năng con để thêm" value={selectedSkillId} onChange={event => setSelectedSkillId(event.target.value)}>
          <option value="">{available.length ? 'Chọn kỹ năng…' : 'Không còn kết quả'}</option>
          {available.map(skill => {
            const parent = skills.find(item => item.id === skill.parentId)
            return <option key={skill.id} value={skill.id}>{parent?.name ? `${parent.name} / ` : ''}{skill.name}</option>
          })}
        </select>
        <button type="button" onClick={addTarget} disabled={!selectedSkillId}>+ Thêm</button>
      </div>
      {!value.length ? <p className="skill-target-empty">Chưa thêm kỹ năng nào.</p> : <div className="skill-target-list">
        {value.map(target => {
          const skill = subskills.find(item => item.id === target.skillId)
          if (!skill) return null
          const parent = skills.find(item => item.id === skill.parentId)
          return <div className="skill-target-row selected" key={target.skillId}>
            <span className="skill-target-name"><strong>{skill.name}</strong><small>{parent?.name || 'Kỹ năng con'}</small></span>
            <label className="skill-target-level">Bậc<select aria-label={`Bậc yêu cầu cho ${skill.name}`} value={target.level} onChange={event => update(skill.id, { level: Number(event.target.value) as ContentLevel })}>
              {CONTENT_LEVELS.map(level => <option key={level} value={level}>{levelLabel(level)}</option>)}
            </select></label>
            {showRewards && <label className="skill-target-reward-field">Giới hạn sau khóa học (%)<input type="number" min="0" max="100" step="1" value={target.maxProgress ?? 100} onChange={event => update(skill.id, { maxProgress: Number(event.target.value) })} /><small>Luôn bị chặn thêm bởi bậc kỹ năng: tối đa {((target.level / 8) * 100).toFixed(1)}%.</small></label>}
            {showRewards && <label className="skill-target-reward-field">Mức tăng (%)<input type="number" min="0" max="100" step="1" value={target.increaseAmount ?? 0} onChange={event => update(skill.id, { increaseAmount: Number(event.target.value) })} /></label>}
            <button type="button" className="skill-target-remove" aria-label={`Xóa ${skill.name}`} onClick={() => remove(skill.id)}>×</button>
          </div>
        })}
      </div>}
    </>}
  </section>
}
