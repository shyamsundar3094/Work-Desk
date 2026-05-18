import React, { useState, useEffect, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { chatAPI, projectsAPI } from '../utils/api'
import { Avatar, Badge, EmptyState, PageHeader } from '../components/shared/ui'
import { useAuthStore } from '../context/authStore'
import { joinProjectRoom, leaveProjectRoom, getSocket, emitTyping } from '../hooks/useSocket'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

export default function WorkDeskPage() {
  const [sp] = useSearchParams()
  const qc = useQueryClient()
  const { user } = useAuthStore()
  const [selectedProject, setSelectedProject] = useState(sp.get('project') || '')
  const [message, setMessage] = useState('')
  const [isTyping, setIsTyping] = useState<string | null>(null)
  const [pinnedOpen, setPinnedOpen] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const messagesRef = useRef<HTMLDivElement>(null)
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const { data: projects = [] } = useQuery({
    queryKey: ['projects'],
    queryFn: () => projectsAPI.list().then(r => r.data),
  })

  const proj = selectedProject || projects.filter((p: any) => p.status !== 'SCHEDULED')[0]?.id

  const { data: messages = [], isLoading: msgsLoading } = useQuery({
    queryKey: ['chat-messages', proj],
    queryFn: () => chatAPI.messages(proj).then(r => r.data),
    enabled: !!proj,
    refetchInterval: false,
  })

  const { data: pinned = [] } = useQuery({
    queryKey: ['chat-pinned', proj],
    queryFn: () => chatAPI.pinned(proj).then(r => r.data),
    enabled: !!proj && pinnedOpen,
  })

  const sendMsg = useMutation({
    mutationFn: (fd: FormData) => chatAPI.send(proj, fd),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['chat-messages', proj] }); setMessage('') },
    onError: (e: any) => toast.error(e.response?.data?.error || 'Send failed'),
  })

  const pinMsg = useMutation({
    mutationFn: (messageId: string) => chatAPI.pin(messageId),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['chat-pinned', proj] }); toast.success('Message pinned') },
  })

  // Join socket room when project changes
  useEffect(() => {
    if (!proj) return
    joinProjectRoom(proj)
    return () => leaveProjectRoom(proj)
  }, [proj])

  // Real-time messages
  useEffect(() => {
    const socket = getSocket()
    if (!socket || !proj) return
    const handler = (msg: any) => {
      qc.setQueryData(['chat-messages', proj], (old: any[] = []) => [...old, msg])
      scrollToBottom()
    }
    socket.on('chat:message', handler)
    const typingHandler = ({ name }: any) => {
      setIsTyping(name)
      setTimeout(() => setIsTyping(null), 2000)
    }
    socket.on('typing:user', typingHandler)
    socket.on('typing:stopped', () => setIsTyping(null))
    return () => {
      socket.off('chat:message', handler)
      socket.off('typing:user', typingHandler)
      socket.off('typing:stopped')
    }
  }, [proj, qc])

  // Scroll to bottom
  const scrollToBottom = () => {
    setTimeout(() => {
      if (messagesRef.current) messagesRef.current.scrollTop = messagesRef.current.scrollHeight
    }, 50)
  }
  useEffect(scrollToBottom, [messages])

  const handleSend = () => {
    if (!message.trim() && !fileRef.current?.files?.length) return
    const fd = new FormData()
    if (message.trim()) fd.append('text', message.trim())
    if (fileRef.current?.files?.length) {
      fd.append('file', fileRef.current.files[0])
      fileRef.current.value = ''
    }
    sendMsg.mutate(fd)
  }

  const handleTyping = (v: string) => {
    setMessage(v)
    emitTyping(proj, true)
    if (typingTimer.current) clearTimeout(typingTimer.current)
    typingTimer.current = setTimeout(() => emitTyping(proj, false), 1500)
  }

  const currentProject = projects.find((p: any) => p.id === proj)
  const activeProjects = projects.filter((p: any) => p.status !== 'SCHEDULED')

  const fileIcon = (type: string) => {
    if (!type) return '📎'
    if (type.startsWith('image')) return '🖼️'
    if (type.includes('pdf')) return '📕'
    if (type.includes('video')) return '🎬'
    return '📄'
  }

  return (
    <div>
      <PageHeader title="Work Desk" subtitle="Project chat rooms — Real-time collaboration" accent="violet" />

      <div className="grid gap-4" style={{ gridTemplateColumns: '220px 1fr', height: 'calc(100vh - 180px)' }}>
        {/* Project list */}
        <div className="flex flex-col gap-1 overflow-y-auto">
          <p className="text-[10px] text-[#64748b] uppercase tracking-widest font-bold px-1 mb-1">Projects</p>
          {activeProjects.map((p: any) => (
            <button
              key={p.id}
              onClick={() => setSelectedProject(p.id)}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left transition-all duration-150 ${
                p.id === proj
                  ? 'border-[#6d28d9]/40 bg-violet-900/10 text-white'
                  : 'border-[#2a3347] bg-[#161b27] text-[#a0aec0] hover:border-[#354060] hover:bg-[#1e2535]'
              }`}
            >
              <div className="w-8 h-8 rounded-lg flex items-center justify-center text-base flex-shrink-0"
                style={{ background: p.status === 'ONGOING' ? 'rgba(34,211,238,.1)' : 'rgba(16,185,129,.1)' }}>
                {p.status === 'ONGOING' ? '💼' : '✅'}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[12px] font-semibold truncate">{p.name}</div>
                <div className="text-[10px] text-[#64748b] truncate">{p.clientName}</div>
              </div>
              {p.status === 'ONGOING' && (
                <div className="w-1.5 h-1.5 rounded-full bg-green-400 flex-shrink-0" />
              )}
            </button>
          ))}
          {activeProjects.length === 0 && (
            <p className="text-xs text-[#64748b] px-2">No active projects</p>
          )}
        </div>

        {/* Chat area */}
        {!proj ? (
          <EmptyState icon="💬" title="Select a project" description="Choose a project from the left to open its chat room" />
        ) : (
          <div className="flex flex-col min-h-0 card overflow-hidden">
            {/* Chat header */}
            <div className="flex items-center gap-3 px-4 py-3 border-b border-[#2a3347] flex-shrink-0">
              <div className="w-8 h-8 rounded-lg bg-violet-900/20 flex items-center justify-center text-sm">💼</div>
              <div className="flex-1 min-w-0">
                <div className="font-bold text-sm text-white">{currentProject?.name}</div>
                <div className="text-[11px] text-[#64748b]">
                  {currentProject?.members?.length || 0} members · {currentProject?.clientName}
                </div>
              </div>
              <button className="btn btn-outline text-[11px] py-1 px-2.5" onClick={() => setPinnedOpen(v => !v)}>
                📌 Pinned
              </button>
              <label className="btn btn-outline text-[11px] py-1 px-2.5 cursor-pointer">
                📎 File
                <input ref={fileRef} type="file" className="hidden" onChange={() => handleSend()} />
              </label>
            </div>

            {/* Pinned messages */}
            {pinnedOpen && (
              <div className="border-b border-[#2a3347] bg-[#161b27] px-4 py-2 max-h-32 overflow-y-auto">
                <p className="text-[10px] text-[#64748b] uppercase tracking-wide mb-2">Pinned Messages</p>
                {pinned.length === 0 ? (
                  <p className="text-xs text-[#64748b]">No pinned messages</p>
                ) : pinned.map((pm: any) => (
                  <div key={pm.id} className="text-xs text-[#a0aec0] mb-1">
                    📌 <span className="font-semibold text-[#22d3ee]">{pm.message.sender?.fullName}</span>: {pm.message.text}
                  </div>
                ))}
              </div>
            )}

            {/* Messages */}
            <div ref={messagesRef} className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 min-h-0">
              {msgsLoading ? (
                <div className="flex items-center justify-center h-full text-[#64748b] text-sm">Loading messages...</div>
              ) : messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <div className="text-4xl mb-3">💬</div>
                  <p className="text-sm text-[#64748b]">No messages yet. Start the conversation!</p>
                </div>
              ) : (
                messages.map((msg: any) => {
                  const isMe = msg.sender?.id === user?.memberId
                  return (
                    <div key={msg.id} className={`flex gap-2.5 items-end group ${isMe ? 'flex-row-reverse' : ''}`}>
                      {!isMe && <Avatar name={msg.sender?.fullName || '?'} size="sm" photo={msg.sender?.profilePhoto} />}
                      <div className={`max-w-[75%] ${isMe ? 'items-end' : 'items-start'} flex flex-col`}>
                        {!isMe && (
                          <span className="text-[11px] text-[#a0aec0] mb-1 ml-1">{msg.sender?.fullName}</span>
                        )}
                        <div className={`chat-bubble ${isMe ? 'me' : ''} relative group`}>
                          {msg.text && <p className="text-[13px] leading-relaxed">{msg.text}</p>}
                          {msg.fileUrl && (
                            <a href={msg.fileUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-xs text-[#22d3ee] hover:underline mt-1">
                              <span>{fileIcon(msg.fileType)}</span>
                              <span>{msg.fileName || 'View file'}</span>
                            </a>
                          )}
                          {msg.linkUrl && (
                            <a href={msg.linkUrl} target="_blank" rel="noreferrer" className="text-xs text-[#22d3ee] underline mt-1 block">
                              🔗 {msg.linkUrl}
                            </a>
                          )}
                          {/* Pin button on hover */}
                          <button
                            className="absolute -top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-[#252d40] border border-[#2a3347] rounded text-[10px] px-1.5 py-0.5 text-[#64748b] hover:text-[#22d3ee]"
                            onClick={() => pinMsg.mutate(msg.id)}
                          >
                            📌
                          </button>
                        </div>
                        <span className="text-[10px] text-[#64748b] mt-0.5 mx-1">
                          {format(new Date(msg.createdAt), 'HH:mm')}
                        </span>
                      </div>
                    </div>
                  )
                })
              )}
              {isTyping && (
                <div className="flex gap-2 items-center">
                  <div className="text-[11px] text-[#64748b] italic">{isTyping} is typing...</div>
                </div>
              )}
            </div>

            {/* Input */}
            <div className="flex items-center gap-2 px-4 py-3 border-t border-[#2a3347] flex-shrink-0">
              <button className="text-lg leading-none text-[#64748b] hover:text-[#a0aec0]" onClick={() => toast('Emoji picker — coming soon', { icon: '😊' })}>😊</button>
              <input
                className="form-input flex-1 text-[13px]"
                placeholder="Type a message... (Enter to send)"
                value={message}
                onChange={e => handleTyping(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() } }}
              />
              <label className="btn btn-ghost py-1.5 px-2 cursor-pointer text-[#64748b] hover:text-[#a0aec0]">
                📎
                <input ref={fileRef} type="file" className="hidden"
                  onChange={() => { if (fileRef.current?.files?.length) handleSend() }} />
              </label>
              <button
                className="btn btn-primary text-xs py-1.5 px-3"
                onClick={handleSend}
                disabled={sendMsg.isPending || (!message.trim())}
              >
                {sendMsg.isPending ? '...' : 'Send'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
