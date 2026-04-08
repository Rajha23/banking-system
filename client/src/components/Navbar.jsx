import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../App'

export default function Navbar() {
  const { token, customer, logout, adminToken, adminLogout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)

  const isActive = (path) => location.pathname === path ? 'nav-link active' : 'nav-link'

  const handleLogout = () => {
    logout()
    navigate('/')
    setMobileOpen(false)
  }

  const handleAdminLogout = () => {
    adminLogout()
    navigate('/')
    setMobileOpen(false)
  }

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand">
          <div className="brand-icon">🏦</div>
          BankVault
        </Link>

        <button className="navbar-mobile-toggle" onClick={() => setMobileOpen(!mobileOpen)}>
          {mobileOpen ? '✕' : '☰'}
        </button>

        <div className={`navbar-links ${mobileOpen ? 'open' : ''}`}>
          {!token && !adminToken && (
            <>
              <Link to="/" className={isActive('/')} onClick={() => setMobileOpen(false)}>Home</Link>
              <Link to="/login" className={isActive('/login')} onClick={() => setMobileOpen(false)}>Login</Link>
              <Link to="/register" className={isActive('/register')} onClick={() => setMobileOpen(false)}>Open Account</Link>
              <Link to="/admin-login" className={isActive('/admin-login')} onClick={() => setMobileOpen(false)}>Admin</Link>
            </>
          )}

          {token && customer && (
            <>
              <Link to="/dashboard" className={isActive('/dashboard')} onClick={() => setMobileOpen(false)}>Dashboard</Link>
              <Link to="/deposit" className={isActive('/deposit')} onClick={() => setMobileOpen(false)}>Deposit</Link>
              <Link to="/withdraw" className={isActive('/withdraw')} onClick={() => setMobileOpen(false)}>Withdraw</Link>
              <Link to="/transfer" className={isActive('/transfer')} onClick={() => setMobileOpen(false)}>Transfer</Link>
              <Link to="/history" className={isActive('/history')} onClick={() => setMobileOpen(false)}>History</Link>
              <button className="btn btn-ghost btn-sm" onClick={handleLogout}>Logout</button>
            </>
          )}

          {adminToken && (
            <>
              <Link to="/admin" className={isActive('/admin')} onClick={() => setMobileOpen(false)}>Dashboard</Link>
              <button className="btn btn-ghost btn-sm" onClick={handleAdminLogout}>Logout</button>
            </>
          )}
        </div>

        {token && customer && (
          <div className="navbar-user">
            <div className="navbar-user-info">
              <div className="navbar-user-name">{customer.name}</div>
              <div className="navbar-user-account">{customer.accountNumber}</div>
            </div>
          </div>
        )}
      </div>
    </nav>
  )
}
