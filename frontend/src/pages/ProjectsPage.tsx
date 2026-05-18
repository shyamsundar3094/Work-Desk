import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { projectsAPI, membersAPI } from '../utils/api'
import { Badge, Modal, FormField, EmptyState, PageHeader, Avatar, ProgressBar, StatsCard } from '../components/shared/ui'
import { useAuthStore } from '../context/authStore'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

const STATUSES = ['SCHEDULED', 'ONGOING', 'COMPLETED', 'HANDED_OVER']

export default function ProjectsPage() {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const [filterStatus, setFilterStatus] = useState('')
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [addMemberModal, setAddMemberModal] = useState<string | null>(null)
  const [selectedMemberId, setSelectedMemberId] = useState('')
  const [form, setForm] = useState({
    name: '', clientName: '', description: '', startDate: '', endDate: '',
    status: 'SCHEDULED', managerId: '', memberIds: [] as string[],
  })

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ['projects', filterStatus, search],
    queryFn: () => projectsAPI.list({ status: filterStatus, search }).then(r => r.data),
  })

  const { data: members = [] } = useQuery({
    queryKey: ['members-list'],
    queryFn: () => membersAPI.list({ status: 'ACTIVE' }).then(r => r.data),
  })

  const create = useMutation({
    mutationFn: (d: any) => projectsAPI.create(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['projects'] }); setModalOpen(false); toast.success('Project created!') },
    onError: (e: any) => toast.error(e.response?.data?.error || 'Error'),
  })

  const update = useMutation({
    mutationFn: ({ id, d }: any) => projectsAPI.update(id, d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['projects'] }); setModalOpen(false); toast.success('Project updated') },
  })

  const addMember = useMutation({
    mutationFn: ({ id, memberId }: any) => projectsAPI.addMember(id, memberId),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['projects'] }); setAddMemberModal(null); toast.success('Member added & notified') },
  })

  const removeMember = useMutation({
    mutationFn: ({ id, memberId }: any) => projectsAPI.removeMember(id, memberId),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['projects'] }); toast.success('Member removed') },
  })

  const openEdit = (p: any) => {
    setEditId(p.id)
    setForm({
      name: p.name, clientName: p.clientName, description: p.description || '',
      startDate: p.startDate.split('T')[0], endDate: p.endDate.split('T')[0],
      status: p.status, managerId: p.managerId || '',
      memberIds: p.members?.map((pm: any) => pm.memberId) || [],
    })
    setModalOpen(true)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const payload = { ...form, managerId: form.managerId || null }
    if (editId) update.mutate({ id: editId, d: payload })
    else create.mutate(payload)
  }

  const getProgress = (p: any) => {
    const tasks = p.tasks || []
    if (!tasks.length) return p.status === 'COMPLETED' || p.status === 'HANDED_OVER' ? 100 : 0
    return Math.round(tasks.filter((t: any) => t.status === 'DONE').length / tasks.length * 100)
  }

  const statusCounts = STATUSES.reduce((acc: any, s) => {
    acc[s] = projects.filter((p: any) => p.status === s).length; return acc
  }, {})

  return (
    <div>
      <PageHeader
        title="Projects"
        subtitle="Project Coordinator — All client projects and assignments"
        accent="violet"
        actions={user?.role === 'ADMIN' ? (
          <button className="btn btn-primary" onClick={() => { setEditId(null); setForm({ name: '', clientName: '', description: '', startDate: '', endDate: '', status: 'SCHEDULED', managerId: '', memberIds: [] }); setModalOpen(true) }}>
            + New Project
          </button>
        ) : undefined}
      />

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Total', value: projects.length, color: '#22d3ee' },
          { label: 'Ongoing', value: statusCounts.ONGOING || 0, color: '#f59e0b' },
          { label: 'Completed', value: statusCounts.COMPLETED || 0, color: '#10b981' },
          { label: 'Scheduled', value: statusCounts.SCHEDULED || 0, color: '#8b5cf6' },
        ].map(s => <StatsCard key={s.label} label={s.label} value={s.value} color={s.color} />)}
      </div>

      {/* Toolbar */}
      <div className="flex gap-2 mb-4 flex-wrap">
        <input className="form-input max-w-[240px]" placeholder="🔍 Search projects..."
          value={search} onChange={e => setSearch(e.target.value)} />
        <select className="form-select w-44" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="">All Status</option>
          {STATUSES.map(s => <option key={s}>{s}</option>)}
        </select>
      </div>

      {/* Project cards */}
      {isLoading ? (
        <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="card h-36 skeleton" />)}</div>
      ) : projects.length === 0 ? (
        <EmptyState icon="📁" title="No projects" description="Create your first project to get started" />
      ) : (
        <div className="space-y-3">
          {projects.map((p: any) => {
            const progress = getProgress(p)
            return (
              <div key={p.id} className="card overflow-hidden">
                <div className="p-5">
                  <div className="flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-white text-sm">{p.name}</span>
                        <Badge label={p.status} />
                      </div>
                      <p className="text-xs text-[#64748b] mt-1">
                        {p.clientName} &nbsp;·&nbsp; Manager: {p.manager?.fullName || '—'} &nbsp;·&nbsp;
                        {format(new Date(p.startDate), 'dd MMM yyyy')} → {format(new Date(p.endDate), 'dd MMM yyyy')}
                      </p>
                      {p.description && <p className="text-xs text-[#a0aec0] mt-1.5">{p.description}</p>}
                    </div>
                    <div className="flex gap-1.5 flex-shrink-0">
                      <button className="btn btn-outline text-[11px] py-1 px-2" onClick={() => navigate(`/agile?project=${p.id}`)}>Board</button>
                      <button className="btn btn-outline text-[11px] py-1 px-2" onClick={() => navigate(`/workdesk?project=${p.id}`)}>💬</button>
                      {user?.role === 'ADMIN' && <button className="btn btn-outline text-[11px] py-1 px-2" onClick={() => openEdit(p)}>Edit</button>}
                    </div>
                  </div>

                  {/* Progress */}
                  <div className="mt-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] text-[#64748b]">Progress</span>
                      <span className="text-[11px] font-bold" style={{ color: progress === 100 ? '#10b981' : progress > 60 ? '#22d3ee' : '#f59e0b' }}>
                        {progress}%
                      </span>
                    </div>
                    <ProgressBar value={progress} />
                  </div>

                  {/* Members */}
                  <div className="flex items-center gap-2 mt-3">
                    <div className="flex -space-x-1.5">
                      {p.members?.slice(0, 6).map((pm: any) => (
                        <div key={pm.id} title={pm.member?.fullName}>
                          <Avatar name={pm.member?.fullName || '?'} size="sm" photo={pm.member?.profilePhoto} />
                        </div>
                      ))}
                    </div>
                    <span className="text-[11px] text-[#64748b]">{p.members?.length || 0} members</span>
                    <span className="text-[11px] text-[#64748b]">·</span>
                    <span className="text-[11px] text-[#64748b]">{p._count?.tasks || 0} tasks</span>
                    {user?.role === 'ADMIN' && (
                      <button className="btn btn-outline text-[10px] py-0.5 px-2 ml-auto" onClick={() => { setAddMemberModal(p.id); setSelectedMemberId('') }}>
                        + Member
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Create/Edit Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editId ? 'Edit Project' : 'New Project'} size="lg">
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-2 gap-x-4">
            <FormField label="Project Name" required>
              <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
            </FormField>
            <FormField label="Client Name" required>
              <input className="form-input" value={form.clientName} onChange={e => setForm(f => ({ ...f, clientName: e.target.value }))} required />
            </FormField>
            <FormField label="Start Date" required>
              <input className="form-input" type="date" value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))} required />
            </FormField>
            <FormField label="End Date" required>
              <input className="form-input" type="date" value={form.endDate} onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))} required />
            </FormField>
            <FormField label="Status">
              <select className="form-select" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                {STATUSES.map(s => <option key={s}>{s}</option>)}
              </select>
            </FormField>
            <FormField label="Project Manager">
              <select className="form-select" value={form.managerId} onChange={e => setForm(f => ({ ...f, managerId: e.target.value }))}>
                <option value="">Select manager</option>
                {members.map((m: any) => <option key={m.id} value={m.id}>{m.fullName}</option>)}
              </select>
            </FormField>
          </div>
          <FormField label="Description">
            <textarea className="form-input" rows={2} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
          </FormField>
          {!editId && (
            <FormField label="Initial Members">
              <select className="form-select" multiple value={form.memberIds}
                onChange={e => setForm(f => ({ ...f, memberIds: Array.from(e.target.selectedOptions, o => o.value) }))}>
                {members.map((m: any) => <option key={m.id} value={m.id}>{m.fullName} — {m.designation}</option>)}
              </select>
              <p className="text-[11px] text-[#64748b] mt-1">Hold Ctrl/Cmd to select multiple</p>
            </FormField>
          )}
          <div className="flex gap-3 mt-2">
            <button type="submit" className="btn btn-primary flex-1 justify-center" disabled={create.isPending || update.isPending}>
              {(create.isPending || update.isPending) ? 'Saving...' : (editId ? 'Update' : 'Create Project')}
            </button>
            <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>Cancel</button>
          </div>
        </form>
      </Modal>

      {/* Add member modal */}
      <Modal isOpen={!!addMemberModal} onClose={() => setAddMemberModal(null)} title="Add Member to Project" size="sm">
        <FormField label="Select Member">
          <select className="form-select" value={selectedMemberId} onChange={e => setSelectedMemberId(e.target.value)}>
            <option value="">Choose member</option>
            {members.map((m: any) => <option key={m.id} value={m.id}>{m.fullName} — {m.designation}</option>)}
          </select>
        </FormField>
        <div className="flex gap-3">
          <button className="btn btn-primary flex-1 justify-center" disabled={!selectedMemberId || addMember.isPending}
            onClick={() => addMember.mutate({ id: addMemberModal!, memberId: selectedMemberId })}>
            {addMember.isPending ? 'Adding...' : 'Add & Notify'}
          </button>
          <button className="btn btn-outline" onClick={() => setAddMemberModal(null)}>Cancel</button>
        </div>
      </Modal>
    </div>
  )
}
