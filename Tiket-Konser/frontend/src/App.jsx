import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import './App.css'

import { getStoredSession } from './api'
import LoginPage from './pages/LoginPage'
import HomePage from './pages/HomePage'
import DetailPage from './pages/DetailPage'
import PaymentSuccessPage from './pages/PaymentSuccessPage'
import AdminDashboardPage from './pages/AdminDashboardPage'
import SuperAdminDashboardPage from './pages/SuperAdminDashboardPage'
import QrisConfirmPage from './pages/QrisConfirmPage'
import ToastContainer from './components/Toast'

function useAuthSession() {
  const [session, setSession] = useState(() => getStoredSession())

  useEffect(() => {
    const sync = () => setSession(getStoredSession())
    window.addEventListener('sonata:sync', sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener('sonata:sync', sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  return session
}

function PublicBuyerRoute({ children }) {
  const session = useAuthSession()
  const role = session?.user?.role
  if (role === 'super_admin') {
    return <Navigate to="/super-admin" replace />
  }
  if (role === 'admin') {
    return <Navigate to="/admin" replace />
  }
  return children
}

function AdminRoute({ children }) {
  const session = useAuthSession()
  const role = session?.user?.role
  if (!session) return <Navigate to="/login" replace />
  if (role === 'super_admin') return <Navigate to="/super-admin" replace />
  if (role !== 'admin') return <Navigate to="/" replace />
  return children
}

function SuperAdminRoute({ children }) {
  const session = useAuthSession()
  const role = session?.user?.role
  if (!session) return <Navigate to="/login" replace />
  if (role === 'admin') return <Navigate to="/admin" replace />
  if (role !== 'super_admin') return <Navigate to="/" replace />
  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastContainer />
      <Routes>
        <Route
          path="/"
          element={
            <PublicBuyerRoute>
              <HomePage />
            </PublicBuyerRoute>
          }
        />
        <Route
          path="/home"
          element={
            <PublicBuyerRoute>
              <HomePage />
            </PublicBuyerRoute>
          }
        />
        <Route
          path="/detail"
          element={
            <PublicBuyerRoute>
              <DetailPage />
            </PublicBuyerRoute>
          }
        />
        <Route
          path="/detail/:id"
          element={
            <PublicBuyerRoute>
              <DetailPage />
            </PublicBuyerRoute>
          }
        />
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminDashboardPage />
            </AdminRoute>
          }
        />
        <Route
          path="/super-admin"
          element={
            <SuperAdminRoute>
              <SuperAdminDashboardPage />
            </SuperAdminRoute>
          }
        />
        <Route path="/homeadmin" element={<Navigate to="/admin" replace />} />
        <Route
          path="/payment-success"
          element={
            <PublicBuyerRoute>
              <PaymentSuccessPage />
            </PublicBuyerRoute>
          }
        />
        <Route
          path="/payment-confirm"
          element={
            <PublicBuyerRoute>
              <QrisConfirmPage />
            </PublicBuyerRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
