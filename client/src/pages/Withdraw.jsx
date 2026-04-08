import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { API, useAuth, useToast } from '../App'

export default function Withdraw() {
  const { token, customer, updateCustomerBalance } = useAuth()
  const showToast = useToast()
  const navigate = useNavigate()
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const formatAmount = (val) => {
    return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(val)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const amt = parseFloat(amount)
    if (!amt || amt <= 0) {
      setError('Please enter a valid amount.')
      return
    }
    if (amt > (customer?.balance || 0)) {
      setError('Insufficient balance.')
      return
    }

    setLoading(true)
    try {
      const res = await fetch(`${API}/withdraw`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ amount: amt, description })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      updateCustomerBalance(data.newBalance)
      showToast(data.message)
      navigate('/dashboard')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const quickAmounts = [500, 1000, 2000, 5000, 10000]

  return (
    <div className="transaction-page">
      <div className="transaction-card">
        <div className="transaction-header">
          <div className="transaction-icon withdraw">💸</div>
          <h2>Withdraw Funds</h2>
          <p>Withdraw money from your account</p>
        </div>

        <div className="current-balance">
          <span className="label">Available Balance</span>
          <span className="amount">₹{formatAmount(customer?.balance || 0)}</span>
        </div>

        {error && <div className="error-message" style={{ marginBottom: 20 }}>{error}</div>}

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Amount</label>
            <div className="amount-input-wrapper">
              <span className="currency">₹</span>
              <input
                className="form-input"
                type="number"
                placeholder="0.00"
                value={amount}
                onChange={(e) => { setAmount(e.target.value); setError('') }}
                min="0"
                max={customer?.balance || 0}
                step="0.01"
                required
              />
            </div>
            <div className="quick-amounts">
              {quickAmounts.map(amt => (
                <button
                  key={amt}
                  type="button"
                  className="quick-amount-btn"
                  onClick={() => setAmount(String(amt))}
                  disabled={amt > (customer?.balance || 0)}
                  style={amt > (customer?.balance || 0) ? { opacity: 0.3 } : {}}
                >
                  ₹{formatAmount(amt)}
                </button>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Description (Optional)</label>
            <input
              className="form-input"
              placeholder="e.g., ATM withdrawal, Rent payment"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          {amount && parseFloat(amount) > 0 && parseFloat(amount) <= (customer?.balance || 0) && (
            <div className="current-balance" style={{ background: 'var(--danger-bg)', borderColor: 'rgba(239,68,68,0.15)' }}>
              <span className="label">Balance After</span>
              <span className="amount" style={{ color: 'var(--danger)' }}>
                ₹{formatAmount((customer?.balance || 0) - parseFloat(amount))}
              </span>
            </div>
          )}

          <button type="submit" className="btn btn-danger btn-lg" disabled={loading} style={{ width: '100%' }}>
            {loading ? <><span className="spinner" style={{ width: 20, height: 20 }}></span> Processing...</> : `Withdraw${amount ? ` ₹${formatAmount(parseFloat(amount) || 0)}` : ''}`}
          </button>
        </form>
      </div>
    </div>
  )
}
