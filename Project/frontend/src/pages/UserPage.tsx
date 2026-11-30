import { useEffect, useState } from 'react'
import { apiRequest } from '../api'
import type { User } from '../types/database'
import userPlaceholder from '../assets/user_placeholder.jpeg'
import './UserPage.css'

export default function UserPage() {
  const [currentUser, setCurrentUser] = useState<User | null>(null)

  useEffect(() => {
    apiRequest<{ data: User }>('/api/users/me')
      .then(response => setCurrentUser(response.data))
      .catch(() => setCurrentUser(null))
  }, [])

  return <section className="panel user-profile"><div className="user-profile-head"><img src={currentUser?.avatarUrl || userPlaceholder} alt={currentUser?.name || 'Người dùng'} /><div><span className="eyebrow">Hồ sơ người dùng</span><h1>{currentUser?.name || 'Người dùng'}</h1><p>{currentUser?.email || ''}</p></div></div>
    <dl className="user-details"><div><dt>Ngành</dt><dd>{currentUser?.major || 'Chưa cập nhật'}</dd></div><div><dt>Năm học</dt><dd>{currentUser?.yearOfStudy ?? 'Chưa cập nhật'}</dd></div></dl>
  </section>
}