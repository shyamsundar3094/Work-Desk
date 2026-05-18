import React, { useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { notificationsAPI } from '../../utils/api'
import { useSocket } from '../../hooks/useSocket'
import { formatDistanceToNow } from 'date-fns'
import toast from 'react-hot-toast'

interface NotifPanelProps {
  isOpen: boolean
  onClose: () => void
  onUnreadChange: (count: number) => void
}

const sectionColors: Record<string, string> = {
  BDE: '#22d3ee',
  BA: '#8b5cf6',
  PC: '#10b981',
}

const NotificationPanel: React.FC<NotifPanelProps> = ({ isOpen, onClose, onUnreadChange }) => {
  const qc = useQueryClient()
  const socket = useSocket()

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationsAPI.list().then(r => r.data),
    enabled: isOpen,
  })

  const markRead = useMutation({
    mutationFn: (id: string) => notificationsAPI.markRead(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  })

  const markAll = useMutation({
    mutationFn: () => notificationsAPI.markAllRead(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] })
      toast.success('All marked as read')
    },
  })

  // Real-time notifications
  useEffect(() => {
    if (!socket) return
    socket.on('notification:new', (notif: any) => {
      qc.invalidateQueries({ queryKey: ['notifications'] })
      toast(`${notif.message}`, { icon: '🔔' })
    })
    return () => { socket.off('notification:new') }
  }, [socket, qc])

  const unread = notifications.filter((n: any) => !n.isRead)
  useEffect(() => { onUnreadChange(unread.length) }, [unread.length, onUnreadChange])

  return (
    <>
      {/* Backdrop */}
      {isOpen && <div className="fixed inset-0 z-30" onClick={onClose} />}

      {/* Panel */}
      <div
        className="fixed top-14 right-0 w-[340px] h-[calc(100vh-56px)] z-40 flex flex-col border-l border-[#2a3347] transition-transform duration-250"
        style={{
          background: 'var(--bg2)',
          transform: isOpen ? 'translateX(0)' : 'translateX(100%)',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#2a3347] flex-shrink-0">
          <div>
            <span className="font-bold text-sm text-white">Notifications</span>
            {unread.length > 0 && (
              <span className="ml-2 bg-red-500 text-white text-[9px] font-bold rounded-full px-1.5 py-0.5">{unread.length}</span>
            )}
          </div>
          <button className="btn btn-outline text-[11px] py-1 px-2" onClick={() => markAll.mutate()}>
            Mark all read
          </button>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-[#64748b]">
              <span className="text-3xl mb-2">🔕</span>
              <p className="text-sm">No notifications</p>
            </div>
          ) : (
            notifications.map((n: any) => (
              <div
                key={n.id}
                className={`px-4 py-3 border-b border-[#2a3347]/60 cursor-pointer hover:bg-[#252d40] transition-colors ${!n.isRead ? 'border-l-2' : ''}`}
                style={{ borderLeftColor: !n.isRead ? sectionColors[n.section] : undefined }}
                onClick={() => !n.isRead && markRead.mutate(n.id)}
              >
                <div className="flex items-start gap-2.5">
                  {!n.isRead && (
                    <div className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0" style={{ background: sectionColors[n.section] }} />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-[#e8eaf0] leading-relaxed">{n.message}</p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className="text-[10px] font-bold" style={{ color: sectionColors[n.section] }}>
                        {n.section}
                      </span>
                      <span className="text-[10px] text-[#64748b]">
                        {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  )
}

export default NotificationPanel
