import './CourseCard.css'

interface CourseCardProps {
  title: string
  meta: string
  progress: number
  color: string
  imageUrl?: string
  onOpen: () => void
}

export default function CourseCard({ title, meta, progress, color, imageUrl, onOpen }: CourseCardProps) {
  const percentage = Math.max(0, Math.min(100, Math.round(progress || 0)))
  return (
    <button type="button" className="course-card" onClick={onOpen}>
      {imageUrl && <img className="course-cover" src={imageUrl} alt="" />}
      <h3>{title}</h3>
      <p>{meta}</p>
      <div className="progress-label"><span>Hoàn thành</span><strong style={{ color }}>{percentage}%</strong></div>
      <div className="progress-track" role="progressbar" aria-label={`Tiến độ ${title}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percentage}><span style={{ width: `${percentage}%`, background: color }} /></div>
    </button>
  )
}
