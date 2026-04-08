import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { API, useAuth, useToast } from '../App'

export default function Login() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const showToast = useToast()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ accountNumber: '', pin: '' })

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!form.accountNumber || !form.pin) {
      setError('Account number and PIN are required.')
      return
    }

    setLoading(true)
    try {
      const res = await fetch(`${API}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      login(data.token, data.customer)
      showToast(`Welcome back, ${data.customer.name}!`)
      navigate('/dashboard')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-icon">🔐</div>
          <h2>Welcome Back</h2>
          <p>Login to your BankVault account</p>
        </div>

        {error && <div className="error-message">{error}</div>}

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Account Number</label>
            <input
              className="form-input form-input-lg"
              name="accountNumber"
              placeholder="Enter your 10-digit account number"
              value={form.accountNumber}
              onChange={handleChange}
              style={{ fontFamily: 'monospace', letterSpacing: '0.1em' }}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">4-Digit PIN</label>
            <input
              className="form-input form-input-lg"
              name="pin"
              type="password"
              maxLength={4}
              placeholder="••••"
              value={form.pin}
              onChange={handleChange}
              style={{ letterSpacing: '0.3em', textAlign: 'center' }}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-lg" disabled={loading} style={{ width: '100%' }}>
            {loading ? <><span className="spinner" style={{ width: 20, height: 20 }}></span> Logging in...</> : 'Login'}
          </button>
        </form>

        <div className="auth-footer">
          Don't have an account? <Link to="/register">Open one now</Link>
        </div>

        <div style={{ marginTop: 20, padding: '16px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center', marginBottom: 8 }}>Demo Credentials</p>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Account:</span>
            <span style={{ color: 'var(--text-accent)', fontFamily: 'monospace' }}>1001234567</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginTop: 4 }}>
            <span style={{ color: 'var(--text-secondary)' }}>PIN:</span>
            <span style={{ color: 'var(--text-accent)', fontFamily: 'monospace' }}>1234</span>
          </div>
        </div>
      </div>
    </div>
  )
}
