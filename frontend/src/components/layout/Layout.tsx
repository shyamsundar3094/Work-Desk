import React, { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../context/authStore'
import { Avatar } from '../shared/ui'
import NotificationPanel from './NotificationPanel'

const NavItem: React.FC<{ to: string; icon: string; label: string; badge?: number }> = ({ to, icon, label, badge }) => (
  <NavLink to={to} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
    <span className="text-sm w-4 text-center">{icon}</span>
    <span className="flex-1 text-[13px]">{label}</span>
    {badge ? <span className="bg-red-500 text-white text-[9px] font-bold rounded-full px-1.5 py-0.5">{badge}</span> : null}
  </NavLink>
)

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const [notifOpen, setNotifOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(4)

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: 'var(--bg)' }}>
      {/* Sidebar */}
      <aside className="w-[220px] flex-shrink-0 flex flex-col border-r border-[#2a3347] overflow-y-auto"
        style={{ background: 'var(--bg2)' }}>
        {/* Logo */}
        <div className="h-14 flex items-center px-4 border-b border-[#2a3347] flex-shrink-0">
          <div className="font-display text-lg font-bold bg-gradient-to-r from-[#22d3ee] to-[#8b5cf6] bg-clip-text text-transparent">
            WorkDesk
          </div>
          <span className="text-[10px] text-[#64748b] ml-2 mt-0.5">v1.0</span>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-2 pt-3">
          {/* BDE & BA */}
          <div className="section-label">BDE & BA</div>
          <NavItem to="/leads" icon="🎯" label="Lead Management" />
          <NavItem to="/demos" icon="📅" label="DEMO Management" />
          <NavItem to="/docs" icon="📄" label="Quotation & Docs" />

          {/* PC */}
          <div className="section-label mt-4">Project Coordinator</div>
          {user?.role === 'ADMIN' && <NavItem to="/members" icon="👥" label="Members" />}
          <NavItem to="/projects" icon="📁" label="Projects" />
          <NavItem to="/agile" icon="⚡" label="Agile Board" />
          <NavItem to="/workdesk" icon="💬" label="Work Desk" badge={2} />
          {user?.role === 'ADMIN' && <NavItem to="/reports" icon="📊" label="Reports" />}
        </nav>

        {/* User area */}
        <div className="p-2 border-t border-[#2a3347]">
          <button className="nav-item w-full" onClick={() => navigate('/settings')}>
            <span className="text-sm">⚙️</span>
            <span className="text-[13px]">Settings</span>
          </button>
          <button className="nav-item w-full" onClick={handleLogout}>
            <span className="text-sm">🔓</span>
            <span className="text-[13px]">Logout</span>
          </button>
          <div className="flex items-center gap-2 px-3 py-2 mt-1">
            <Avatar name={user?.name || 'User'} size="sm" photo={user?.profilePhoto} />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">{user?.name}</p>
              <p className="text-[10px] text-[#64748b]">{user?.role}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-14 flex-shrink-0 flex items-center px-4 gap-3 border-b border-[#2a3347]"
          style={{ background: 'var(--bg2)' }}>
          <div className="flex-1" />

          <button
            className="btn btn-outline text-xs py-1.5 px-3 relative"
            onClick={() => setNotifOpen(v => !v)}
          >
            🔔 Notifications
            {unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[9px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          <div className="flex items-center gap-2">
            <Avatar name={user?.name || 'User'} size="sm" photo={user?.profilePhoto} />
            <div className="hidden sm:block">
              <p className="text-xs font-semibold text-white">{user?.name}</p>
              <p className="text-[10px] text-[#64748b]">{user?.role}</p>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>

      {/* Notification Panel */}
      <NotificationPanel
        isOpen={notifOpen}
        onClose={() => setNotifOpen(false)}
        onUnreadChange={setUnreadCount}
      />
    </div>
  )
}

export default Layout
