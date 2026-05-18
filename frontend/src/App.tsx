import React, { useEffect } from 'react'
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import { useAuthStore } from './context/authStore'
import { useSocket } from './hooks/useSocket'

import Layout from './components/layout/Layout'
import LoginPage from './pages/LoginPage'
import LeadsPage from './pages/LeadsPage'
import DemosPage from './pages/DemosPage'
import DocsPage from './pages/DocsPage'
import MembersPage from './pages/MembersPage'
import ProjectsPage from './pages/ProjectsPage'
import AgilePage from './pages/AgilePage'
import WorkDeskPage from './pages/WorkDeskPage'
import ReportsPage from './pages/ReportsPage'

// Protected route wrapper
const ProtectedRoute: React.FC<{ children: React.ReactNode; adminOnly?: boolean }> = ({ children, adminOnly }) => {
  const { isAuthenticated, user } = useAuthStore()
  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (adminOnly && user?.role !== 'ADMIN') return <Navigate to="/projects" replace />
  return <>{children}</>
}

function AppContent() {
  // Initialize socket globally
  useSocket()
  return null
}

export default function App() {
  const { isAuthenticated } = useAuthStore()

  return (
    <>
      {isAuthenticated && <AppContent />}
      <Routes>
        {/* Auth */}
        <Route path="/login" element={isAuthenticated ? <Navigate to="/" replace /> : <LoginPage />} />

        {/* App */}
        <Route path="/" element={<ProtectedRoute><Layout><Navigate to="/leads" replace /></Layout></ProtectedRoute>} />

        <Route path="/leads" element={
          <ProtectedRoute><Layout><LeadsPage /></Layout></ProtectedRoute>
        } />
        <Route path="/demos" element={
          <ProtectedRoute><Layout><DemosPage /></Layout></ProtectedRoute>
        } />
        <Route path="/docs" element={
          <ProtectedRoute><Layout><DocsPage /></Layout></ProtectedRoute>
        } />
        <Route path="/members" element={
          <ProtectedRoute adminOnly><Layout><MembersPage /></Layout></ProtectedRoute>
        } />
        <Route path="/projects" element={
          <ProtectedRoute><Layout><ProjectsPage /></Layout></ProtectedRoute>
        } />
        <Route path="/agile" element={
          <ProtectedRoute><Layout><AgilePage /></Layout></ProtectedRoute>
        } />
        <Route path="/workdesk" element={
          <ProtectedRoute><Layout><WorkDeskPage /></Layout></ProtectedRoute>
        } />
        <Route path="/reports" element={
          <ProtectedRoute adminOnly><Layout><ReportsPage /></Layout></ProtectedRoute>
        } />

        {/* Catch-all */}
        <Route path="*" element={<Navigate to={isAuthenticated ? '/leads' : '/login'} replace />} />
      </Routes>
    </>
  )
}
