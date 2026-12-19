import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiRequest } from '../api'
import type { Unit } from '../types/database'
import './AuthPages.css'

export default function RegisterPage() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [units, setUnits] = useState<Unit[]>([])
  const [unitId, setUnitId] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    apiRequest<{ data: Unit[] }>('/api/units').then(({ data }) => setUnits(data)).catch(() => setUnits([]))
  }, [])

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      if (!otpSent) {
        const response = await apiRequest<{ message: string }>('/api/users/register', {
          method: 'POST',
          body: JSON.stringify({ name, email, password, unitId: unitId || null }),
        })
        setOtpSent(true)
        setNotice(response.message)
      } else {
        const response = await apiRequest<{ data: { token: string } }>('/api/users/register/verify', {
          method: 'POST',
          body: JSON.stringify({ email, code }),
        })
        localStorage.setItem('auth_token', response.data.token)
        navigate('/assessment')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng ký thất bại')
    } finally {
      setSubmitting(false)
    }
  }

  async function resendCode() {
    setError('')
    setNotice('')
    setSubmitting(true)
    try {
      const response = await apiRequest<{ message: string }>('/api/users/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password, unitId: unitId || null }),
      })
      setNotice(response.message)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể gửi lại mã')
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
            {!otpSent ? (
              <>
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
                <div className="auth-field">
                  <label htmlFor="register-unit">Đơn vị đào tạo</label>
                  <select id="register-unit" value={unitId} onChange={event => setUnitId(event.target.value)}>
                    <option value="">Chọn sau</option>
                    {units.map(unit => <option key={unit.id} value={unit.id}>{unit.name}</option>)}
                  </select>
                </div>
              </>
            ) : (
              <>
                <p className="auth-recovery-note">Nhập mã 6 chữ số đã gửi đến {email}. Mã có hiệu lực trong 2 phút.</p>
                <div className="auth-field">
                  <label htmlFor="register-code">Mã xác minh</label>
                  <input id="register-code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="000000" />
                </div>
                <button className="auth-link" type="button" onClick={resendCode} disabled={submitting}>Gửi lại mã</button>
              </>
            )}
            {error && <p className="auth-recovery-note">{error}</p>}
            {notice && <p className="auth-recovery-note">{notice}</p>}
            <button className="auth-submit" type="submit" disabled={submitting}>{submitting ? 'Đang xử lý...' : otpSent ? 'Xác minh và tạo tài khoản' : 'Gửi mã xác minh'}</button>
          </form>
          <p className="auth-switch">Đã có tài khoản?<Link to="/login"> Đăng nhập</Link></p>
        </div>
      </section>
    </main>
  )
}
