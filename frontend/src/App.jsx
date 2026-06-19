import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import useAuthStore from './store/authStore'

import Layout      from './components/common/Layout'
import LoginPage   from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import PredictPage from './pages/PredictPage'
import HistoryPage from './pages/HistoryPage'
import AnalyticsPage from './pages/AnalyticsPage'
import BlockchainPage from './pages/BlockchainPage'
import ResultPage  from './pages/ResultPage'

function PrivateRoute({ children }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  return isAuthenticated ? children : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: { background: '#1e293b', color: '#f1f5f9', border: '1px solid #334155' },
          success: { iconTheme: { primary: '#22c55e', secondary: '#0f172a' } },
          error:   { iconTheme: { primary: '#ef4444', secondary: '#0f172a' } },
        }}
      />
      <Routes>
        {/* Public */}
        <Route path="/login"    element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Protected */}
        <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
          <Route index element={<Navigate to="/predict" replace />} />
          <Route path="predict"    element={<PredictPage />} />
          <Route path="result/:id" element={<ResultPage />} />
          <Route path="history"    element={<HistoryPage />} />
          <Route path="analytics"  element={<AnalyticsPage />} />
          <Route path="blockchain" element={<BlockchainPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
