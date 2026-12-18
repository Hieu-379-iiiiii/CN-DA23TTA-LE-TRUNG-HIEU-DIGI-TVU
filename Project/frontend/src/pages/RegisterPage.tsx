import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiRequest } from '../api'
import './AuthPages.css'

export default function RegisterPage() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [accepted, setAccepted] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    if (!accepted) {
      setError('Bạn cần đồng ý với Điều khoản sử dụng')
      return
    }
    setSubmitting(true)
    try {
      const response = await apiRequest<{ data: { token: string } }>('/api/users/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      })
      localStorage.setItem('auth_token', response.data.token)
      navigate('/assessment')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng ký thất bại')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-form-panel">
        <div className="auth-form-wrap">
          <h2>Tạo tài khoản</h2>
          <p>Điền thông tin bên dưới để bắt đầu học tập.</p>
          <form className="auth-form" onSubmit={submit}>
            <div className="auth-field">
              <label htmlFor="register-name">Họ và tên</label>
              <input id="register-name" type="text" required value={name} onChange={(event) => setName(event.target.value)} placeholder="Nguyễn Văn A" />
            </div>
            <div className="auth-field">
              <label htmlFor="register-email">Email</label>
              <input id="register-email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="student@tvu.edu.vn" />
            </div>
            <div className="auth-field">
              <label htmlFor="register-password">Mật khẩu</label>
              <input id="register-password" type="password" minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Tạo mật khẩu" />
            </div>
            <label className="auth-check"><input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} /> Tôi đồng ý với <a href="#terms">Điều khoản sử dụng</a></label>
            {error && <p className="auth-recovery-note">{error}</p>}
            <button className="auth-submit" type="submit" disabled={submitting}>{submitting ? 'Đang tạo tài khoản...' : 'Tạo tài khoản'}</button>
          </form>
          <p className="auth-switch">Đã có tài khoản?<Link to="/login"> Đăng nhập</Link></p>
        </div>
      </section>
    </main>
  )
}
