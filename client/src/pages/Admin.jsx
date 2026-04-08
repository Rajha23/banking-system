import { useState, useEffect } from 'react'
import { API, useAuth, useToast } from '../App'

export default function Admin() {
  const { adminToken } = useAuth()
  const showToast = useToast()
  const [activeTab, setActiveTab] = useState('overview')
  const [stats, setStats] = useState(null)
  const [customers, setCustomers] = useState([])
  const [accounts, setAccounts] = useState([])
  const [transactions, setTransactions] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [loading, setLoading] = useState(true)
  const [txnTypeFilter, setTxnTypeFilter] = useState('')

  const headers = { Authorization: `Bearer ${adminToken}` }

  useEffect(() => {
    fetchStats()
    fetchCustomers()
    fetchAccounts()
    fetchTransactions()
  }, [])

  const fetchStats = async () => {
    try {
      const res = await fetch(`${API}/admin/stats`, { headers })
      const data = await res.json()
      if (res.ok) setStats(data)
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }

  const fetchCustomers = async (search = '') => {
    try {
      const params = search ? `?search=${encodeURIComponent(search)}` : ''
      const res = await fetch(`${API}/admin/customers${params}`, { headers })
      const data = await res.json()
      if (res.ok) setCustomers(data.customers)
    } catch (err) { console.error(err) }
  }

  const fetchAccounts = async (search = '') => {
    try {
      const params = search ? `?search=${encodeURIComponent(search)}` : ''
      const res = await fetch(`${API}/admin/accounts${params}`, { headers })
      const data = await res.json()
      if (res.ok) setAccounts(data.accounts)
    } catch (err) { console.error(err) }
  }

  const fetchTransactions = async (search = '', type = '') => {
    try {
      const params = new URLSearchParams({ limit: '100' })
      if (search) params.set('search', search)
      if (type) params.set('type', type)
      const res = await fetch(`${API}/admin/transactions?${params}`, { headers })
      const data = await res.json()
      if (res.ok) setTransactions(data.transactions)
    } catch (err) { console.error(err) }
  }

  const handleSearch = (e) => {
    const val = e.target.value
    setSearchTerm(val)
    if (activeTab === 'customers') fetchCustomers(val)
    else if (activeTab === 'accounts') fetchAccounts(val)
    else if (activeTab === 'transactions') fetchTransactions(val, txnTypeFilter)
  }

  const handleTxnFilter = (type) => {
    setTxnTypeFilter(type)
    fetchTransactions(searchTerm, type)
  }

  const toggleAccountStatus = async (id, currentStatus) => {
    const newStatus = currentStatus === 'active' ? 'frozen' : 'active'
    try {
      const res = await fetch(`${API}/admin/accounts/${id}/status`, {
        method: 'PUT',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      showToast(data.message)
      fetchAccounts(searchTerm)
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  const formatAmount = (val) => {
    return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(val)
  }

  const formatDate = (dateStr) => {
    const d = new Date(dateStr)
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) +
           ' ' + d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
  }

  const tabs = [
    { key: 'overview', label: '📊 Overview' },
    { key: 'customers', label: '👥 Customers' },
    { key: 'accounts', label: '🏦 Accounts' },
    { key: 'transactions', label: '💳 Transactions' }
  ]

  if (loading) {
    return (
      <div className="page">
        <div className="container">
          <div className="loading-overlay" style={{ minHeight: '50vh' }}>
            <div className="spinner"></div>
            <span>Loading admin dashboard...</span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="container">
        <div className="page-header animate-fade-in">
          <h1>🛡️ Admin Dashboard</h1>
          <p>Manage customers, accounts, and transactions</p>
        </div>

        {/* Stats Cards */}
        {stats && (
          <div className="admin-stats">
            <div className="stat-card animate-fade-in-up stagger-1">
              <div className="stat-card-icon" style={{ background: 'var(--info-bg)', border: '1px solid rgba(59,130,246,0.15)' }}>👥</div>
              <div className="stat-card-value">{stats.totalCustomers}</div>
              <div className="stat-card-label">Total Customers</div>
            </div>
            <div className="stat-card animate-fade-in-up stagger-2">
              <div className="stat-card-icon" style={{ background: 'var(--success-bg)', border: '1px solid rgba(34,197,94,0.15)' }}>🏦</div>
              <div className="stat-card-value">{stats.totalAccounts}</div>
              <div className="stat-card-label">Total Accounts</div>
            </div>
            <div className="stat-card animate-fade-in-up stagger-3">
              <div className="stat-card-icon" style={{ background: 'var(--warning-bg)', border: '1px solid rgba(245,158,11,0.15)' }}>💳</div>
              <div className="stat-card-value">{stats.totalTransactions}</div>
              <div className="stat-card-label">Total Transactions</div>
            </div>
            <div className="stat-card animate-fade-in-up stagger-4">
              <div className="stat-card-icon" style={{ background: 'linear-gradient(135deg, rgba(59,130,246,0.1), rgba(37,99,235,0.1))', border: '1px solid rgba(59,130,246,0.15)' }}>💰</div>
              <div className="stat-card-value">₹{formatAmount(stats.totalBalance)}</div>
              <div className="stat-card-label">Total Holdings</div>
            </div>
          </div>
        )}

        {/* Volume Summary */}
        {stats && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 32 }}>
            <div className="card" style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Deposits</div>
              <div style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--success)' }}>₹{formatAmount(stats.totalDeposits)}</div>
            </div>
            <div className="card" style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Withdrawals</div>
              <div style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--danger)' }}>₹{formatAmount(stats.totalWithdrawals)}</div>
            </div>
            <div className="card" style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Transfers</div>
              <div style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-accent)' }}>₹{formatAmount(stats.totalTransfers)}</div>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="admin-tabs">
          {tabs.map(tab => (
            <button
              key={tab.key}
              className={`admin-tab ${activeTab === tab.key ? 'active' : ''}`}
              onClick={() => { setActiveTab(tab.key); setSearchTerm('') }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search */}
        {activeTab !== 'overview' && (
          <div className="admin-search">
            <input
              className="form-input"
              placeholder={`Search ${activeTab}...`}
              value={searchTerm}
              onChange={handleSearch}
            />
          </div>
        )}

        {/* Tab Content */}
        <div className="admin-table-wrap">
          {/* Overview - Recent Transactions */}
          {activeTab === 'overview' && stats && (
            <div>
              <h3 style={{ marginBottom: 16 }}>Recent Transactions</h3>
              {stats.recentTransactions?.length > 0 ? (
                <div className="table-container">
                  <table>
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Customer</th>
                        <th>Account</th>
                        <th>Type</th>
                        <th>Amount</th>
                        <th>Balance After</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.recentTransactions.map(txn => (
                        <tr key={txn.id}>
                          <td style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>#{txn.id}</td>
                          <td>{txn.customer_name}</td>
                          <td style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>{txn.account_number}</td>
                          <td>
                            <span className={`badge badge-${txn.type === 'deposit' || txn.type === 'transfer_in' ? 'success' : 'danger'}`}>
                              {txn.type.replace('_', ' ')}
                            </span>
                          </td>
                          <td style={{ fontWeight: 600 }}>₹{formatAmount(txn.amount)}</td>
                          <td>₹{formatAmount(txn.balance_after)}</td>
                          <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{formatDate(txn.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="empty-state"><div className="empty-icon">📭</div><h3>No transactions yet</h3></div>
              )}
            </div>
          )}

          {/* Customers Table */}
          {activeTab === 'customers' && (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Accounts</th>
                    <th>Total Balance</th>
                    <th>Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.length === 0 ? (
                    <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>No customers found</td></tr>
                  ) : (
                    customers.map(c => (
                      <tr key={c.id}>
                        <td style={{ fontFamily: 'monospace' }}>#{c.id}</td>
                        <td style={{ fontWeight: 600 }}>{c.name}</td>
                        <td style={{ color: 'var(--text-secondary)' }}>{c.email}</td>
                        <td style={{ color: 'var(--text-secondary)' }}>{c.phone || '-'}</td>
                        <td><span className="badge badge-info">{c.account_count}</span></td>
                        <td style={{ fontWeight: 600, color: 'var(--text-accent)' }}>₹{formatAmount(c.total_balance)}</td>
                        <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{formatDate(c.created_at)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Accounts Table */}
          {activeTab === 'accounts' && (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Account No.</th>
                    <th>Customer</th>
                    <th>Type</th>
                    <th>Balance</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {accounts.length === 0 ? (
                    <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>No accounts found</td></tr>
                  ) : (
                    accounts.map(a => (
                      <tr key={a.id}>
                        <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{a.account_number}</td>
                        <td>{a.customer_name}</td>
                        <td>
                          <span className="badge badge-info">{a.account_type}</span>
                        </td>
                        <td style={{ fontWeight: 600, color: 'var(--text-accent)' }}>₹{formatAmount(a.balance)}</td>
                        <td>
                          <span className={`badge badge-${a.status === 'active' ? 'success' : a.status === 'frozen' ? 'danger' : 'warning'}`}>
                            {a.status}
                          </span>
                        </td>
                        <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{formatDate(a.created_at)}</td>
                        <td>
                          <button
                            className={`btn btn-sm ${a.status === 'active' ? 'btn-danger' : 'btn-success'}`}
                            onClick={() => toggleAccountStatus(a.id, a.status)}
                            style={{ fontSize: '0.75rem', padding: '4px 12px' }}
                          >
                            {a.status === 'active' ? 'Freeze' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Transactions Table */}
          {activeTab === 'transactions' && (
            <>
              <div className="history-filters" style={{ marginBottom: 16 }}>
                {['', 'deposit', 'withdrawal', 'transfer_in', 'transfer_out'].map(type => (
                  <button
                    key={type}
                    className={`filter-btn ${txnTypeFilter === type ? 'active' : ''}`}
                    onClick={() => handleTxnFilter(type)}
                  >
                    {type ? type.replace('_', ' ') : 'All'}
                  </button>
                ))}
              </div>
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Customer</th>
                      <th>Account</th>
                      <th>Type</th>
                      <th>Amount</th>
                      <th>Balance After</th>
                      <th>Description</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.length === 0 ? (
                      <tr><td colSpan={8} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>No transactions found</td></tr>
                    ) : (
                      transactions.map(txn => (
                        <tr key={txn.id}>
                          <td style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>#{txn.id}</td>
                          <td style={{ fontWeight: 500 }}>{txn.customer_name}</td>
                          <td style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>{txn.account_number}</td>
                          <td>
                            <span className={`badge badge-${txn.type === 'deposit' || txn.type === 'transfer_in' ? 'success' : 'danger'}`}>
                              {txn.type.replace('_', ' ')}
                            </span>
                          </td>
                          <td style={{ fontWeight: 600, color: txn.type === 'deposit' || txn.type === 'transfer_in' ? 'var(--success)' : 'var(--danger)' }}>
                            {txn.type === 'deposit' || txn.type === 'transfer_in' ? '+' : '-'}₹{formatAmount(txn.amount)}
                          </td>
                          <td>₹{formatAmount(txn.balance_after)}</td>
                          <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {txn.description}
                          </td>
                          <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>{formatDate(txn.created_at)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
