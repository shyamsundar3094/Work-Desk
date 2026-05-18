import React from 'react'

// ─── BADGE ────────────────────────────────────────────────
interface BadgeProps { label: string; variant?: string; className?: string }
export const Badge: React.FC<BadgeProps> = ({ label, variant, className = '' }) => {
  const v = (variant || label).toLowerCase().replace(/ /g, '_')
  return (
    <span className={`badge badge-${v} ${className}`}>
      {label.replace(/_/g, ' ')}
    </span>
  )
}

// ─── MODAL ────────────────────────────────────────────────
interface ModalProps { isOpen: boolean; onClose: () => void; title: string; children: React.ReactNode; size?: 'sm' | 'md' | 'lg' }
export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children, size = 'md' }) => {
  if (!isOpen) return null
  const widths = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl' }
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.65)' }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className={`card w-full ${widths[size]} max-h-[85vh] overflow-y-auto p-6`}>
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-bold text-white">{title}</h2>
          <button onClick={onClose} className="text-[#64748b] hover:text-white text-xl leading-none transition-colors">×</button>
        </div>
        {children}
      </div>
    </div>
  )
}

// ─── SKELETON ─────────────────────────────────────────────
export const Skeleton: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`skeleton ${className}`} />
)

export const TableSkeleton: React.FC<{ rows?: number; cols?: number }> = ({ rows = 5, cols = 5 }) => (
  <div className="card overflow-hidden">
    <div className="p-4 border-b border-[#2a3347] flex gap-3">
      {Array(cols).fill(0).map((_, i) => <Skeleton key={i} className="h-4 flex-1" />)}
    </div>
    {Array(rows).fill(0).map((_, i) => (
      <div key={i} className="p-4 border-b border-[#2a3347]/60 flex gap-3">
        {Array(cols).fill(0).map((_, j) => <Skeleton key={j} className="h-4 flex-1" />)}
      </div>
    ))}
  </div>
)

// ─── EMPTY STATE ──────────────────────────────────────────
interface EmptyStateProps { icon?: string; title: string; description?: string; action?: React.ReactNode }
export const EmptyState: React.FC<EmptyStateProps> = ({ icon = '📭', title, description, action }) => (
  <div className="flex flex-col items-center justify-center py-16 text-center">
    <div className="text-5xl mb-4">{icon}</div>
    <h3 className="text-base font-semibold text-white mb-1">{title}</h3>
    {description && <p className="text-sm text-[#64748b] mb-4 max-w-xs">{description}</p>}
    {action}
  </div>
)

// ─── FORM FIELD ───────────────────────────────────────────
interface FormFieldProps { label: string; required?: boolean; children: React.ReactNode; hint?: string }
export const FormField: React.FC<FormFieldProps> = ({ label, required, children, hint }) => (
  <div className="mb-4">
    <label className="block text-[11px] font-semibold text-[#a0aec0] uppercase tracking-wide mb-1.5">
      {label}{required && <span className="text-red-400 ml-0.5">*</span>}
    </label>
    {children}
    {hint && <p className="text-[11px] text-[#64748b] mt-1">{hint}</p>}
  </div>
)

// ─── STATS CARD ───────────────────────────────────────────
interface StatsCardProps { label: string; value: string | number; color?: string; percentage?: number; sub?: string; icon?: string }
export const StatsCard: React.FC<StatsCardProps> = ({ label, value, color = '#22d3ee', percentage, sub, icon }) => (
  <div className="stat-card">
    <div className="flex items-start justify-between">
      <div>
        <p className="text-[11px] text-[#64748b] uppercase tracking-wide mb-2">{label}</p>
        <p className="text-3xl font-bold" style={{ color }}>{value}</p>
        {sub && <p className="text-[11px] text-[#64748b] mt-1">{sub}</p>}
      </div>
      {icon && <span className="text-2xl opacity-50">{icon}</span>}
    </div>
    {percentage !== undefined && (
      <div className="mt-3 h-1 bg-[#252d40] rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${percentage}%`, background: color }} />
      </div>
    )}
  </div>
)

// ─── CONFIRM DIALOG ───────────────────────────────────────
interface ConfirmProps { isOpen: boolean; onClose: () => void; onConfirm: () => void; title: string; message: string; danger?: boolean }
export const ConfirmDialog: React.FC<ConfirmProps> = ({ isOpen, onClose, onConfirm, title, message, danger }) => (
  <Modal isOpen={isOpen} onClose={onClose} title={title} size="sm">
    <p className="text-sm text-[#a0aec0] mb-6">{message}</p>
    <div className="flex gap-3">
      <button className={`btn flex-1 ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm}>Confirm</button>
      <button className="btn btn-outline flex-1" onClick={onClose}>Cancel</button>
    </div>
  </Modal>
)

// ─── AVATAR ───────────────────────────────────────────────
const colors = ['#22d3ee', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899', '#3b82f6', '#ef4444']
export const Avatar: React.FC<{ name: string; size?: 'sm' | 'md' | 'lg'; photo?: string }> = ({ name, size = 'md', photo }) => {
  const initials = name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
  const color = colors[name.charCodeAt(0) % colors.length]
  const sizes = { sm: 'w-7 h-7 text-[10px]', md: 'w-9 h-9 text-xs', lg: 'w-12 h-12 text-sm' }
  if (photo) return <img src={photo} alt={name} className={`${sizes[size]} rounded-full object-cover`} />
  return (
    <div className={`${sizes[size]} rounded-full flex items-center justify-center font-bold flex-shrink-0`}
      style={{ background: `${color}22`, color }}>
      {initials}
    </div>
  )
}

// ─── PROGRESS BAR ─────────────────────────────────────────
export const ProgressBar: React.FC<{ value: number; color?: string; className?: string }> = ({ value, color, className = '' }) => {
  const c = value === 100 ? '#10b981' : value > 60 ? '#22d3ee' : value > 30 ? '#f59e0b' : '#ef4444'
  return (
    <div className={`h-1.5 bg-[#252d40] rounded-full overflow-hidden ${className}`}>
      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${value}%`, background: color || c }} />
    </div>
  )
}

// ─── PAGE HEADER ──────────────────────────────────────────
interface PageHeaderProps { title: string; subtitle?: string; accent?: 'cyan' | 'violet'; actions?: React.ReactNode }
export const PageHeader: React.FC<PageHeaderProps> = ({ title, subtitle, accent = 'cyan', actions }) => (
  <div className="page-header flex items-start justify-between">
    <div>
      <h1 className="page-title">{title}</h1>
      {subtitle && (
        <p className={`page-sub pl-2 border-l-2 ${accent === 'cyan' ? 'border-[#22d3ee]' : 'border-[#8b5cf6]'}`}>
          {subtitle}
        </p>
      )}
    </div>
    {actions && <div className="flex items-center gap-2 ml-4">{actions}</div>}
  </div>
)
