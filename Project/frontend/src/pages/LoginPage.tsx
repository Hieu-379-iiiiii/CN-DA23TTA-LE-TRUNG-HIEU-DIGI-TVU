import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiRequest } from '../api'
import './AuthPages.css'

export default function LoginPage() {
  const navigate = useNavigate()
  const [recovering, setRecovering] = useState(false)
  const [resetCodeRequested, setResetCodeRequested] = useState(false)
  const [resetCode, setResetCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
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

  async function handlePasswordReset(event: FormEvent) {
    event.preventDefault()
    setError('')
    setNotice('')
    setSubmitting(true)
    try {
      if (!resetCodeRequested) {
        const response = await apiRequest<{ message: string }>('/api/users/forgot-password', {
          method: 'POST',
          body: JSON.stringify({ email }),
        })
        setResetCodeRequested(true)
        setNotice(response.message)
      } else {
        const response = await apiRequest<{ message: string }>('/api/users/forgot-password/verify', {
          method: 'POST',
          body: JSON.stringify({ email, code: resetCode, password: newPassword }),
        })
        setNotice(response.message)
        setRecovering(false)
        setResetCodeRequested(false)
        setResetCode('')
        setNewPassword('')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể khôi phục mật khẩu')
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
              <p>{resetCodeRequested ? 'Nhập mã trong email và mật khẩu mới của bạn.' : 'Nhận mã xác minh qua email để đặt lại mật khẩu.'}</p>
              <form className="auth-form" onSubmit={handlePasswordReset}>
                <div className="auth-field">
                  <label htmlFor="reset-email">Email</label>
                  <input id="reset-email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="student@tvu.edu.vn" />
                </div>
                {resetCodeRequested && (
                  <>
                    <div className="auth-field">
                      <label htmlFor="reset-code">Mã xác minh</label>
                      <input id="reset-code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={resetCode} onChange={(event) => setResetCode(event.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="000000" />
                    </div>
                    <div className="auth-field">
                      <label htmlFor="reset-password">Mật khẩu mới</label>
                      <input id="reset-password" type="password" minLength={8} required value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="Ít nhất 8 ký tự" />
                    </div>
                  </>
                )}
                {error && <p className="auth-recovery-note">{error}</p>}
                {notice && <p className="auth-recovery-note">{notice}</p>}
                <button className="auth-submit" type="submit" disabled={submitting}>{submitting ? 'Đang xử lý...' : resetCodeRequested ? 'Xác minh và đổi mật khẩu' : 'Gửi mã xác minh'}</button>
                <button className="auth-link" type="button" onClick={() => { setRecovering(false); setResetCodeRequested(false); setError(''); setNotice('') }}>← Quay lại đăng nhập</button>
              </form>
            </>
          ) : (
            <>
              <h2>Chào mừng trở lại</h2>
              <p>Đăng nhập để tiếp tục hành trình học tập của bạn.</p>
              {notice && <p className="auth-recovery-note">{notice}</p>}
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
                  <button className="auth-link" type="button" onClick={() => { setRecovering(true); setError(''); setNotice('') }}>Quên mật khẩu?</button>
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
