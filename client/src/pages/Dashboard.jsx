import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { API, useAuth } from '../App'

export default function Dashboard() {
  const { token, customer, updateCustomerBalance } = useAuth()
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      // Refresh account data
      const accRes = await fetch(`${API}/account`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const accData = await accRes.json()
      if (accRes.ok && accData.accounts?.[0]) {
        updateCustomerBalance(accData.accounts[0].balance)
      }

      // Fetch recent transactions
      const txnRes = await fetch(`${API}/transactions?limit=5`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const txnData = await txnRes.json()
      if (txnRes.ok) {
        setTransactions(txnData.transactions)
      }
    } catch (err) {
      console.error('Dashboard fetch error:', err)
    } finally {
      setLoading(false)
    }
  }

  const formatAmount = (amount) => {
    return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(amount)
  }

  const formatDate = (dateStr) => {
    const d = new Date(dateStr)
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) +
           ' ' + d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
  }

  const getTxnIcon = (type) => {
    switch (type) {
      case 'deposit': return '💰'
      case 'withdrawal': return '💸'
      case 'transfer_in': return '📥'
      case 'transfer_out': return '📤'
      default: return '💳'
    }
  }

  const getTxnSign = (type) => {
    return type === 'deposit' || type === 'transfer_in' ? '+' : '-'
  }

  if (!customer) return null

  return (
    <div className="page">
      <div className="container">
        {/* Welcome */}
        <div className="dashboard-welcome animate-fade-in">
          <h1>Welcome, <span>{customer.name}</span> 👋</h1>
          <p>Here's your account overview</p>
        </div>

        {/* Account Overview Card */}
        <div className="account-overview">
          <div className="account-overview-content">
            <div className="balance-label">Available Balance</div>
            <div className="balance-amount">₹{formatAmount(customer.balance)}</div>
            <div className="account-meta">
              <div className="account-meta-item">
                <span className="label">Account No.</span>
                <span className="value mono">{customer.accountNumber}</span>
              </div>
              <div className="account-meta-item">
                <span className="label">Type</span>
                <span className="value">{customer.accountType?.charAt(0).toUpperCase() + customer.accountType?.slice(1)} Account</span>
              </div>
              <div className="account-meta-item">
                <span className="label">Status</span>
                <span className="value">● Active</span>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="quick-actions">
          <Link to="/deposit" className="quick-action-btn animate-fade-in-up stagger-1">
            <div className="quick-action-icon deposit">💰</div>
            <span>Deposit</span>
          </Link>
          <Link to="/withdraw" className="quick-action-btn animate-fade-in-up stagger-2">
            <div className="quick-action-icon withdraw">💸</div>
            <span>Withdraw</span>
          </Link>
          <Link to="/transfer" className="quick-action-btn animate-fade-in-up stagger-3">
            <div className="quick-action-icon transfer">🔄</div>
            <span>Transfer</span>
          </Link>
          <Link to="/history" className="quick-action-btn animate-fade-in-up stagger-4">
            <div className="quick-action-icon history">📊</div>
            <span>History</span>
          </Link>
        </div>

        {/* Recent Transactions */}
        <div className="recent-section">
          <div className="section-header">
            <h3>Recent Transactions</h3>
            <Link to="/history">View All →</Link>
          </div>

          {loading ? (
            <div className="loading-overlay">
              <div className="spinner"></div>
              <span>Loading transactions...</span>
            </div>
          ) : transactions.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📭</div>
              <h3>No transactions yet</h3>
              <p>Make your first deposit to get started!</p>
            </div>
          ) : (
            transactions.map((txn) => (
              <div key={txn.id} className="transaction-list-item">
                <div className={`txn-icon ${txn.type}`}>
                  {getTxnIcon(txn.type)}
                </div>
                <div className="txn-details">
                  <div className="txn-desc">{txn.description}</div>
                  <div className="txn-date">{formatDate(txn.created_at)}</div>
                </div>
                <div className="txn-amount-col">
                  <div className={`txn-amount ${getTxnSign(txn.type) === '+' ? 'amount-positive' : 'amount-negative'}`}>
                    {getTxnSign(txn.type)}₹{formatAmount(txn.amount)}
                  </div>
                  <div className="txn-balance-after">Bal: ₹{formatAmount(txn.balance_after)}</div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
