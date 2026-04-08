import { useState, useEffect, createContext, useContext } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import Navbar from './components/Navbar'
import Landing from './pages/Landing'
import Register from './pages/Register'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Deposit from './pages/Deposit'
import Withdraw from './pages/Withdraw'
import Transfer from './pages/Transfer'
import History from './pages/History'
import AdminLogin from './pages/AdminLogin'
import Admin from './pages/Admin'
import Toast from './components/Toast'
import './App.css'

const API = '/api'

// Auth Context
const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)
export { API }

// Toast Context
const ToastContext = createContext(null)
export const useToast = () => useContext(ToastContext)

function ProtectedRoute({ children }) {
  const { token } = useAuth()
  if (!token) return <Navigate to="/login" replace />
  return children
}

function AdminRoute({ children }) {
  const { adminToken } = useAuth()
  if (!adminToken) return <Navigate to="/admin-login" replace />
  return children
}

function App() {
  const [token, setToken] = useState(localStorage.getItem('bank_token') || '')
  const [adminToken, setAdminToken] = useState(localStorage.getItem('bank_admin_token') || '')
  const [customer, setCustomer] = useState(() => {
    const saved = localStorage.getItem('bank_customer')
    return saved ? JSON.parse(saved) : null
  })
  const [toast, setToast] = useState(null)

  const showToast = (message, type = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3500)
  }

  const login = (tok, cust) => {
    setToken(tok)
    setCustomer(cust)
    localStorage.setItem('bank_token', tok)
    localStorage.setItem('bank_customer', JSON.stringify(cust))
  }

  const logout = () => {
    setToken('')
    setCustomer(null)
    localStorage.removeItem('bank_token')
    localStorage.removeItem('bank_customer')
  }

  const adminLogin = (tok) => {
    setAdminToken(tok)
    localStorage.setItem('bank_admin_token', tok)
  }

  const adminLogout = () => {
    setAdminToken('')
    localStorage.removeItem('bank_admin_token')
  }

  const updateCustomerBalance = (newBalance) => {
    if (customer) {
      const updated = { ...customer, balance: newBalance }
      setCustomer(updated)
      localStorage.setItem('bank_customer', JSON.stringify(updated))
    }
  }

  return (
    <AuthContext.Provider value={{ token, customer, login, logout, adminToken, adminLogin, adminLogout, updateCustomerBalance }}>
      <ToastContext.Provider value={showToast}>
        <Router>
          <Navbar />
          <main style={{ flex: 1 }}>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/register" element={<Register />} />
              <Route path="/login" element={<Login />} />
              <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
              <Route path="/deposit" element={<ProtectedRoute><Deposit /></ProtectedRoute>} />
              <Route path="/withdraw" element={<ProtectedRoute><Withdraw /></ProtectedRoute>} />
              <Route path="/transfer" element={<ProtectedRoute><Transfer /></ProtectedRoute>} />
              <Route path="/history" element={<ProtectedRoute><History /></ProtectedRoute>} />
              <Route path="/admin-login" element={<AdminLogin />} />
              <Route path="/admin" element={<AdminRoute><Admin /></AdminRoute>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
        </Router>
      </ToastContext.Provider>
    </AuthContext.Provider>
  )
}

export default App
