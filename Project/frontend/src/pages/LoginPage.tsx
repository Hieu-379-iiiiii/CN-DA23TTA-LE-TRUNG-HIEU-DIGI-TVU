import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiRequest } from '../api'
import './AuthPages.css'

export default function LoginPage() {
  const navigate = useNavigate()
  const [recovering, setRecovering] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleLogin(event: FormEvent) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const response = await apiRequest<{ data: { token: string } }>('/api/users/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })
      localStorage.setItem('auth_token', response.data.token)
      navigate('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập thất bại')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page">

      <section className="auth-form-panel">
        <div className="auth-form-wrap">
          {recovering ? (
            <>
              <h2>Khôi phục mật khẩu</h2>
              <p>Chức năng khôi phục cần được cấu hình email ở backend.</p>
              <button className="auth-link" type="button" onClick={() => setRecovering(false)}>← Quay lại đăng nhập</button>
            </>
          ) : (
            <>
              <h2>Chào mừng trở lại</h2>
              <p>Đăng nhập để tiếp tục hành trình học tập của bạn.</p>
              <form className="auth-form" onSubmit={handleLogin}>
                <div className="auth-field">
                  <label htmlFor="login-email">Email</label>
                  <input id="login-email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="student@tvu.edu.vn" />
                </div>
                <div className="auth-field">
                  <label htmlFor="login-password">Mật khẩu</label>
                  <input id="login-password" type="password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Nhập mật khẩu" />
                </div>
                {error && <p className="auth-recovery-note">{error}</p>}
                <div className="auth-row">
                  <label className="auth-check"><input type="checkbox" /> Ghi nhớ đăng nhập</label>
                  <button className="auth-link" type="button" onClick={() => setRecovering(true)}>Quên mật khẩu?</button>
                </div>
                <button className="auth-submit" type="submit" disabled={submitting}>{submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}</button>
              </form>
              <p className="auth-switch">Chưa có tài khoản?<Link to="/register"> Tạo tài khoản</Link></p>
            </>
          )}
        </div>
      </section>
    </main>
  )
}
