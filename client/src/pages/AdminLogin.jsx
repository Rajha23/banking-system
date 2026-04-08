import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { API, useAuth, useToast } from '../App'

export default function AdminLogin() {
  const navigate = useNavigate()
  const { adminLogin } = useAuth()
  const showToast = useToast()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ username: '', password: '' })

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!form.username || !form.password) {
      setError('Username and password are required.')
      return
    }

    setLoading(true)
    try {
      const res = await fetch(`${API}/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      adminLogin(data.token)
      showToast('Admin login successful!')
      navigate('/admin')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ maxWidth: 420 }}>
        <div className="auth-header">
          <div className="auth-icon">🛡️</div>
          <h2>Admin Access</h2>
          <p>Login to the admin dashboard</p>
        </div>

        {error && <div className="error-message">{error}</div>}

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Username</label>
            <input
              className="form-input"
              name="username"
              placeholder="Enter admin username"
              value={form.username}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              className="form-input"
              name="password"
              type="password"
              placeholder="Enter admin password"
              value={form.password}
              onChange={handleChange}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-lg" disabled={loading} style={{ width: '100%' }}>
            {loading ? <><span className="spinner" style={{ width: 20, height: 20 }}></span> Logging in...</> : 'Login as Admin'}
          </button>
        </form>

        <div className="auth-footer">
          <Link to="/login">← Back to customer login</Link>
        </div>

        <div style={{ marginTop: 20, padding: '16px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center', marginBottom: 8 }}>Demo Admin Credentials</p>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Username:</span>
            <span style={{ color: 'var(--text-accent)', fontFamily: 'monospace' }}>admin</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginTop: 4 }}>
            <span style={{ color: 'var(--text-secondary)' }}>Password:</span>
            <span style={{ color: 'var(--text-accent)', fontFamily: 'monospace' }}>admin123</span>
          </div>
        </div>
      </div>
    </div>
  )
}
