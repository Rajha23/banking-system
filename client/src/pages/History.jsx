import { useState, useEffect } from 'react'
import { API, useAuth } from '../App'

export default function History() {
  const { token } = useAuth()
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    fetchTransactions()
  }, [filter])

  const fetchTransactions = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ limit: '100' })
      if (filter !== 'all') params.set('type', filter)

      const res = await fetch(`${API}/transactions?${params}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const data = await res.json()
      if (res.ok) {
        setTransactions(data.transactions)
      }
    } catch (err) {
      console.error('Fetch error:', err)
    } finally {
      setLoading(false)
    }
  }

  const formatAmount = (val) => {
    return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(val)
  }

  const formatDate = (dateStr) => {
    const d = new Date(dateStr)
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) +
           ' • ' + d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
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

  const getTxnLabel = (type) => {
    switch (type) {
      case 'deposit': return 'Deposit'
      case 'withdrawal': return 'Withdrawal'
      case 'transfer_in': return 'Received'
      case 'transfer_out': return 'Sent'
      default: return type
    }
  }

  const filters = [
    { key: 'all', label: 'All' },
    { key: 'deposit', label: 'Deposits' },
    { key: 'withdrawal', label: 'Withdrawals' },
    { key: 'transfer_out', label: 'Sent' },
    { key: 'transfer_in', label: 'Received' }
  ]

  return (
    <div className="page">
      <div className="container">
        <div className="page-header animate-fade-in">
          <h1>Transaction History</h1>
          <p>View all your past transactions</p>
        </div>

        {/* Filters */}
        <div className="history-filters animate-fade-in">
          {filters.map(f => (
            <button
              key={f.key}
              className={`filter-btn ${filter === f.key ? 'active' : ''}`}
              onClick={() => setFilter(f.key)}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Transaction List */}
        {loading ? (
          <div className="loading-overlay">
            <div className="spinner"></div>
            <span>Loading transactions...</span>
          </div>
        ) : transactions.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📭</div>
            <h3>No transactions found</h3>
            <p>{filter !== 'all' ? `No ${filter.replace('_', ' ')} transactions found.` : 'Your transaction history will appear here.'}</p>
          </div>
        ) : (
          <div className="animate-fade-in">
            <div style={{ marginBottom: 16, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Showing {transactions.length} transaction{transactions.length !== 1 ? 's' : ''}
            </div>
            {transactions.map((txn, i) => (
              <div
                key={txn.id}
                className="transaction-list-item"
                style={{ animationDelay: `${i * 0.03}s` }}
              >
                <div className={`txn-icon ${txn.type}`}>
                  {getTxnIcon(txn.type)}
                </div>
                <div className="txn-details">
                  <div className="txn-desc">{txn.description}</div>
                  <div className="txn-date">
                    <span className={`badge badge-${getTxnSign(txn.type) === '+' ? 'success' : 'danger'}`} style={{ marginRight: 8 }}>
                      {getTxnLabel(txn.type)}
                    </span>
                    {formatDate(txn.created_at)}
                    {txn.reference_id && (
                      <span style={{ marginLeft: 8, fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                        Ref: {txn.reference_id}
                      </span>
                    )}
                  </div>
                </div>
                <div className="txn-amount-col">
                  <div className={`txn-amount ${getTxnSign(txn.type) === '+' ? 'amount-positive' : 'amount-negative'}`}>
                    {getTxnSign(txn.type)}₹{formatAmount(txn.amount)}
                  </div>
                  <div className="txn-balance-after">Bal: ₹{formatAmount(txn.balance_after)}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
