import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { apiRequest } from '../api'
import type { User } from '../types/database'
import userPlaceholder from '../assets/user_placeholder.jpeg'
import ImageUploader from '../components/ImageUploader'
import Hexagon from '../components/Hexagon'
import './UserPage.css'

export default function UserPage() {
  const { mode } = useParams()
  const navigate = useNavigate()
  const isEditing = mode === 'edit'
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [name, setName] = useState('')
  const [major, setMajor] = useState('')
  const [yearOfStudy, setYearOfStudy] = useState('')
  const [description, setDescription] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiRequest<{ data: User }>('/api/users/me')
      .then(response => {
        const user = response.data
        setCurrentUser(user)
        setName(user.name || '')
        setMajor(user.major || '')
        setYearOfStudy(user.yearOfStudy?.toString() || '')
        setDescription(user.description || '')
        setAvatarUrl(user.avatarUrl || '')
      })
      .catch(() => setCurrentUser(null))
      .finally(() => setLoading(false))
  }, [])

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!currentUser) return

    setSaving(true)
    setError('')
    try {
      const response = await apiRequest<{ data: User }>(`/api/users/${currentUser.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: name.trim(),
          major: major.trim(),
          yearOfStudy: yearOfStudy ? Number(yearOfStudy) : null,
          description: description.trim(),
          avatarUrl,
        }),
      })
      setCurrentUser(response.data)
      navigate('/user')
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Không thể lưu hồ sơ')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <section className="panel user-profile"><p>Đang tải hồ sơ...</p></section>
  }

  if (isEditing) {
    if (!currentUser) {
      return (
        <section className="panel user-profile user-profile-signin">
          <h1>Vui lòng đăng nhập</h1>
          <p>Bạn cần đăng nhập để xem và chỉnh sửa ảnh hồ sơ của mình.</p>
          <button type="button" className="profile-save-button" onClick={() => navigate('/login')}>Đăng nhập</button>
        </section>
      )
    }

    return (
      <section className="panel user-profile user-profile-edit">
        <div className="profile-edit-heading">
          <div><h1>Chỉnh sửa hồ sơ</h1></div>
          <button type="button" className="profile-secondary-button" onClick={() => navigate('/user')}>Hủy</button>
        </div>

        <form className="profile-edit-form" onSubmit={saveProfile}>
          <ImageUploader label="Ảnh đại diện" value={avatarUrl} onChange={setAvatarUrl} compact />

          <label>Họ và tên<input value={name} onChange={event => setName(event.target.value)} maxLength={255} placeholder="Tên của bạn" /></label>
          <label>Ngành học<input value={major} onChange={event => setMajor(event.target.value)} maxLength={100} placeholder="Ví dụ: Công nghệ thông tin" /></label>
          <label>Năm học<input type="number" min="1" max="12" value={yearOfStudy} onChange={event => setYearOfStudy(event.target.value)} placeholder="Ví dụ: 3" /></label>
          <label>Giới thiệu<textarea value={description} onChange={event => setDescription(event.target.value)} rows={5} placeholder="Viết đôi nét về bản thân..." /></label>

          {error && <p className="profile-error">{error}</p>}
          <button type="submit" className="profile-save-button" disabled={saving}>{saving ? 'Đang lưu...' : 'Lưu hồ sơ'}</button>
        </form>
      </section>
    )
  }

  if (!currentUser) {
    return (
      <section className="panel user-profile user-profile-signin">
        <h1>Vui lòng đăng nhập</h1>
        <p>Đăng nhập để xem hồ sơ và thay đổi ảnh đại diện.</p>
        <button type="button" className="profile-save-button" onClick={() => navigate('/login')}>Đăng nhập</button>
      </section>
    )
  }

  return (
    <div className="user-page">
      <section className="panel user-profile">
        <div className="user-profile-head">
          <img src={currentUser.avatarUrl || userPlaceholder} alt={currentUser.name || 'Người dùng'} />
          <div className="user-profile-copy">
            <span className="profile-eyebrow">HỒ SƠ CÁ NHÂN</span>
          </div>
          <button type="button" className="profile-edit-button" onClick={() => navigate('/user/edit')}>Chỉnh sửa hồ sơ</button>
        </div>

        <div className="profile-section-heading">
          <div><span className="profile-eyebrow">THÔNG TIN CHUNG</span><h2>Thông tin cá nhân</h2></div>
        </div>
        <dl className="user-details">
          <div><dt>Email</dt><dd>{currentUser.email || 'Chưa cập nhật'}</dd></div>
          <div><dt>Ngành học</dt><dd>{currentUser.major || 'Chưa cập nhật'}</dd></div>
          <div><dt>Năm học</dt><dd>{currentUser.yearOfStudy ? `Năm ${currentUser.yearOfStudy}` : 'Chưa cập nhật'}</dd></div>
          <div><dt>Vai trò</dt><dd>{currentUser.role === 'admin' ? 'Quản trị viên' : 'Thành viên'}</dd></div>
        </dl>
        <div className="profile-about">
          <h3>Giới thiệu</h3>
          <p>{currentUser.description?.trim() || 'Bạn chưa thêm phần giới thiệu. Hãy cập nhật hồ sơ để mọi người hiểu thêm về bạn.'}</p>
        </div>
      </section>

      <Hexagon />
    </div>
  )
}