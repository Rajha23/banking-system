import { Link } from 'react-router-dom'
import { useAuth } from '../App'

export default function Landing() {
  const { token } = useAuth()

  return (
    <>
      {/* Hero Section */}
      <section className="landing-hero">
        <div className="hero-content">
          <div className="hero-text">
            <div className="hero-badge">
              🔒 DBMS Mini Project — Transaction Management
            </div>
            <h1 className="hero-title">
              Smart Banking<br />
              Made <span className="highlight">Simple</span>
            </h1>
            <p className="hero-subtitle">
              A complete Banking Transaction Management System demonstrating ACID properties, 
              referential integrity, and secure transaction processing with real-time balance tracking.
            </p>
            <div className="hero-actions">
              {token ? (
                <Link to="/dashboard" className="btn btn-primary btn-lg">Go to Dashboard →</Link>
              ) : (
                <>
                  <Link to="/register" className="btn btn-primary btn-lg">Open Account</Link>
                  <Link to="/login" className="btn btn-outline btn-lg">Login</Link>
                </>
              )}
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-card-stack">
              <div className="bank-card bank-card-1">
                <div className="bank-card-top">
                  <div className="bank-card-chip"></div>
                  <div className="bank-card-logo">BANKVAULT</div>
                </div>
                <div className="bank-card-number">1001 •••• •••• 4567</div>
                <div className="bank-card-bottom">
                  <div>
                    <div className="bank-card-name">RAHUL SHARMA</div>
                  </div>
                  <div className="bank-card-expiry">SAVINGS</div>
                </div>
              </div>
              <div className="bank-card bank-card-2">
                <div className="bank-card-top">
                  <div className="bank-card-chip"></div>
                  <div className="bank-card-logo">BANKVAULT</div>
                </div>
                <div className="bank-card-number">1001 •••• •••• 8901</div>
                <div className="bank-card-bottom">
                  <div>
                    <div className="bank-card-name">PRIYA KRISHNAN</div>
                  </div>
                  <div className="bank-card-expiry">CURRENT</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features-section">
        <div className="features-header">
          <h2>Powerful Banking Features</h2>
          <p>Everything you need for seamless banking operations</p>
        </div>
        <div className="features-grid">
          <div className="feature-card animate-fade-in-up stagger-1">
            <div className="feature-icon">💰</div>
            <h3>Deposits</h3>
            <p>Securely deposit funds into your account with instant balance updates and transaction receipts.</p>
          </div>
          <div className="feature-card animate-fade-in-up stagger-2">
            <div className="feature-icon">💸</div>
            <h3>Withdrawals</h3>
            <p>Withdraw funds with real-time balance verification ensuring data consistency.</p>
          </div>
          <div className="feature-card animate-fade-in-up stagger-3">
            <div className="feature-icon">🔄</div>
            <h3>Transfers</h3>
            <p>Transfer between accounts using ACID-compliant transactions for guaranteed reliability.</p>
          </div>
          <div className="feature-card animate-fade-in-up stagger-4">
            <div className="feature-icon">📊</div>
            <h3>Transaction History</h3>
            <p>Complete audit trail with filterable transaction history and balance tracking.</p>
          </div>
        </div>
      </section>

      {/* DBMS Concepts Section */}
      <section className="dbms-section">
        <div className="features-header">
          <h2>DBMS Concepts Demonstrated</h2>
          <p>Core database principles implemented in this project</p>
        </div>
        <div className="dbms-grid">
          <div className="dbms-card animate-fade-in-up stagger-1">
            <div className="dbms-card-letter">A</div>
            <h4>Atomicity</h4>
            <p>Transfers are all-or-nothing — both debit and credit succeed together or roll back entirely.</p>
          </div>
          <div className="dbms-card animate-fade-in-up stagger-2">
            <div className="dbms-card-letter">C</div>
            <h4>Consistency</h4>
            <p>CHECK constraints ensure balances stay non-negative and account types remain valid.</p>
          </div>
          <div className="dbms-card animate-fade-in-up stagger-3">
            <div className="dbms-card-letter">I</div>
            <h4>Isolation</h4>
            <p>SQLite WAL mode provides concurrent read access while writes are serialized safely.</p>
          </div>
          <div className="dbms-card animate-fade-in-up stagger-4">
            <div className="dbms-card-letter">D</div>
            <h4>Durability</h4>
            <p>All committed transactions are persisted to disk, surviving system failures or crashes.</p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <p>
          <span className="footer-brand">BankVault</span> — Banking Transaction Management System
          <br />DBMS Mini Project • Built with React + Node.js + SQLite
        </p>
      </footer>
    </>
  )
}
