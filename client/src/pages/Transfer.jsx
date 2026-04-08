import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { API, useAuth, useToast } from '../App'

export default function Transfer() {
  const { token, customer, updateCustomerBalance } = useAuth()
  const showToast = useToast()
  const navigate = useNavigate()
  const [recipientAccount, setRecipientAccount] = useState('')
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

    if (!recipientAccount) {
      setError('Please enter recipient account number.')
      return
    }
    const amt = parseFloat(amount)
    if (!amt || amt <= 0) {
      setError('Please enter a valid amount.')
      return
    }
    if (amt > (customer?.balance || 0)) {
      setError('Insufficient balance.')
      return
    }
    if (recipientAccount === customer?.accountNumber) {
      setError('Cannot transfer to your own account.')
      return
    }

    setLoading(true)
    try {
      const res = await fetch(`${API}/transfer`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ recipientAccount, amount: amt, description })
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

  return (
    <div className="transaction-page">
      <div className="transaction-card">
        <div className="transaction-header">
          <div className="transaction-icon transfer">🔄</div>
          <h2>Transfer Funds</h2>
          <p>Send money to another account (ACID Transaction)</p>
        </div>

        <div className="current-balance">
          <span className="label">Your Balance</span>
          <span className="amount">₹{formatAmount(customer?.balance || 0)}</span>
        </div>

        {error && <div className="error-message" style={{ marginBottom: 20 }}>{error}</div>}

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Recipient Account Number</label>
            <input
              className="form-input form-input-lg"
              placeholder="Enter 10-digit account number"
              value={recipientAccount}
              onChange={(e) => { setRecipientAccount(e.target.value); setError('') }}
              style={{ fontFamily: 'monospace', letterSpacing: '0.1em' }}
              required
            />
          </div>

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
          </div>

          <div className="form-group">
            <label className="form-label">Description (Optional)</label>
            <input
              className="form-input"
              placeholder="e.g., Payment for goods, Rent"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          {amount && parseFloat(amount) > 0 && parseFloat(amount) <= (customer?.balance || 0) && (
            <div style={{ padding: '16px 20px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Transfer Amount</span>
                <span style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--danger)' }}>-₹{formatAmount(parseFloat(amount))}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Remaining Balance</span>
                <span style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-accent)' }}>₹{formatAmount((customer?.balance || 0) - parseFloat(amount))}</span>
              </div>
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-lg" disabled={loading} style={{ width: '100%' }}>
            {loading ? <><span className="spinner" style={{ width: 20, height: 20 }}></span> Transferring...</> : `Transfer${amount ? ` ₹${formatAmount(parseFloat(amount) || 0)}` : ''}`}
          </button>
        </form>

        <div style={{ marginTop: 20, padding: '12px 16px', background: 'var(--info-bg)', borderRadius: 'var(--radius-md)', border: '1px solid rgba(59,130,246,0.15)', fontSize: '0.8rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
          🔒 This transfer uses ACID transactions — both accounts are updated atomically
        </div>
      </div>
    </div>
  )
}
