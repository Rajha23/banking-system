import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { API, useToast } from '../App'

export default function Register() {
  const navigate = useNavigate()
  const showToast = useToast()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(null)
  const [form, setForm] = useState({
    name: '', email: '', phone: '', address: '', pin: '', confirmPin: '', accountType: 'savings'
  })

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!form.name || !form.email || !form.pin) {
      setError('Name, email, and PIN are required.')
      return
    }
    if (form.pin.length !== 4 || !/^\d{4}$/.test(form.pin)) {
      setError('PIN must be exactly 4 digits.')
      return
    }
    if (form.pin !== form.confirmPin) {
      setError('PINs do not match.')
      return
    }

    setLoading(true)
    try {
      const res = await fetch(`${API}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          phone: form.phone,
          address: form.address,
          pin: form.pin,
          accountType: form.accountType
        })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setSuccess(data)
      showToast('Account created successfully!')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="success-box">
            <div className="check-icon">✓</div>
            <h3>Account Created Successfully!</h3>
            <p>Your account number is:</p>
            <div className="account-number">{success.accountNumber}</div>
            <p>Please save this number. You'll need it along with your PIN to login.</p>
            <div style={{ marginTop: 24, display: 'flex', gap: 12, justifyContent: 'center' }}>
              <Link to="/login" className="btn btn-primary">Login Now</Link>
              <Link to="/" className="btn btn-outline">Home</Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-icon">🏦</div>
          <h2>Open New Account</h2>
          <p>Create your BankVault account in seconds</p>
        </div>

        {error && <div className="error-message">{error}</div>}

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Full Name *</label>
            <input
              className="form-input"
              name="name"
              placeholder="Enter your full name"
              value={form.name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Email *</label>
              <input
                className="form-input"
                name="email"
                type="email"
                placeholder="your@email.com"
                value={form.email}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input
                className="form-input"
                name="phone"
                placeholder="Phone number"
                value={form.phone}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Address</label>
            <input
              className="form-input"
              name="address"
              placeholder="Your address"
              value={form.address}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Account Type</label>
            <select className="form-select" name="accountType" value={form.accountType} onChange={handleChange}>
              <option value="savings">Savings Account</option>
              <option value="current">Current Account</option>
            </select>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">4-Digit PIN *</label>
              <input
                className="form-input"
                name="pin"
                type="password"
                maxLength={4}
                placeholder="••••"
                value={form.pin}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Confirm PIN *</label>
              <input
                className="form-input"
                name="confirmPin"
                type="password"
                maxLength={4}
                placeholder="••••"
                value={form.confirmPin}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-lg" disabled={loading} style={{ width: '100%' }}>
            {loading ? <><span className="spinner" style={{ width: 20, height: 20 }}></span> Creating...</> : 'Create Account'}
          </button>
        </form>

        <div className="auth-footer">
          Already have an account? <Link to="/login">Login here</Link>
        </div>
      </div>
    </div>
  )
}
