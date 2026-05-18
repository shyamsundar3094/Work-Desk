import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { membersAPI } from '../utils/api'
import { Avatar, Modal, FormField, EmptyState, PageHeader, Badge, ConfirmDialog } from '../components/shared/ui'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

const COLORS = ['#22d3ee', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899', '#3b82f6']
const getColor = (name: string) => COLORS[name.charCodeAt(0) % COLORS.length]

export default function MembersPage() {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [deactivateId, setDeactivateId] = useState<string | null>(null)
  const [form, setForm] = useState({ fullName: '', email: '', dateOfBirth: '', phone: '', designation: '' })
  const [createdCreds, setCreatedCreds] = useState<{ username: string; password: string } | null>(null)

  const { data: members = [], isLoading } = useQuery({
    queryKey: ['members', search, filterStatus],
    queryFn: () => membersAPI.list({ search, status: filterStatus }).then(r => r.data),
  })

  const { data: detail } = useQuery({
    queryKey: ['member-detail', detailId],
    queryFn: () => membersAPI.get(detailId!).then(r => r.data),
    enabled: !!detailId,
  })

  const create = useMutation({
    mutationFn: (fd: FormData) => membersAPI.create(fd),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['members'] })
      setModalOpen(false)
      setCreatedCreds(res.data.credentials)
      toast.success('Member created!')
    },
    onError: (e: any) => toast.error(e.response?.data?.error || 'Error'),
  })

  const deactivate = useMutation({
    mutationFn: (id: string) => membersAPI.deactivate(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['members'] }); setDeactivateId(null); toast.success('Member deactivated') },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const fd = new FormData()
    Object.entries(form).forEach(([k, v]) => v && fd.append(k, v))
    create.mutate(fd)
  }

  return (
    <div>
      <PageHeader
        title="Members"
        subtitle="Project Coordinator — Manage team members and access"
        accent="violet"
        actions={<button className="btn btn-primary" onClick={() => { setForm({ fullName: '', email: '', dateOfBirth: '', phone: '', designation: '' }); setModalOpen(true) }}>+ Add Member</button>}
      />

      {/* Toolbar */}
      <div className="flex gap-2 mb-5">
        <input className="form-input max-w-[260px]" placeholder="🔍 Search members..."
          value={search} onChange={e => setSearch(e.target.value)} />
        <select className="form-select w-40" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="">All Status</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-3 gap-3">
          {[1,2,3,4,5,6].map(i => <div key={i} className="card h-36 skeleton" />)}
        </div>
      ) : members.length === 0 ? (
        <EmptyState icon="👥" title="No members found" description="Add team members to get started"
          action={<button className="btn btn-primary" onClick={() => setModalOpen(true)}>+ Add Member</button>} />
      ) : (
        <div className="grid grid-cols-3 gap-3">
          {members.map((m: any) => (
            <div
              key={m.id}
              className="card p-4 text-center cursor-pointer hover:border-[#354060] hover:-translate-y-0.5 transition-all duration-200"
              onClick={() => setDetailId(m.id)}
            >
              <Avatar name={m.fullName} size="lg" photo={m.profilePhoto} />
              <div className="mt-2.5 font-bold text-sm text-white">{m.fullName}</div>
              <div className="text-[11px] text-[#64748b] mt-0.5">{m.designation || 'Team Member'}</div>
              <div className="mt-2 flex items-center justify-center gap-2">
                <Badge label={m.status} variant={m.status === 'ACTIVE' ? 'interested' : 'lost'} />
                <span className="text-[10px] text-[#64748b]">{m._count?.projectMemberships} projects</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Add New Member" size="md">
        <form onSubmit={handleSubmit}>
          <FormField label="Full Name" required>
            <input className="form-input" value={form.fullName} onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))} placeholder="Full name" required />
          </FormField>
          <FormField label="Email (will be username)" required>
            <input className="form-input" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="member@company.in" required />
          </FormField>
          <FormField label="Date of Birth (will be password: dd-mm-yy)" required>
            <input className="form-input" type="date" value={form.dateOfBirth} onChange={e => setForm(f => ({ ...f, dateOfBirth: e.target.value }))} required />
          </FormField>
          <div className="grid grid-cols-2 gap-x-4">
            <FormField label="Phone">
              <input className="form-input" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="Mobile" />
            </FormField>
            <FormField label="Designation">
              <input className="form-input" value={form.designation} onChange={e => setForm(f => ({ ...f, designation: e.target.value }))} placeholder="e.g. Developer" />
            </FormField>
          </div>
          <div className="bg-cyan-900/20 border border-cyan-800/30 rounded-lg p-3 mb-4">
            <p className="text-[12px] text-[#22d3ee]">🔑 Login: Email as username · DOB in dd-mm-yy as password</p>
          </div>
          <div className="flex gap-3">
            <button type="submit" className="btn btn-primary flex-1 justify-center" disabled={create.isPending}>
              {create.isPending ? 'Creating...' : 'Create Member'}
            </button>
            <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>Cancel</button>
          </div>
        </form>
      </Modal>

      {/* Credentials Modal */}
      <Modal isOpen={!!createdCreds} onClose={() => setCreatedCreds(null)} title="Member Created ✅" size="sm">
        <p className="text-sm text-[#a0aec0] mb-4">Share these credentials securely with the member:</p>
        <div className="space-y-3 mb-5">
          {[['Username (Email)', createdCreds?.username], ['Password (DOB)', createdCreds?.password]].map(([k, v]) => (
            <div key={k} className="bg-[#252d40] rounded-lg p-3 flex items-center justify-between">
              <div>
                <p className="text-[10px] text-[#64748b] uppercase tracking-wide">{k}</p>
                <p className="text-sm font-mono text-white mt-0.5">{v}</p>
              </div>
              <button className="btn btn-outline text-[11px] py-1 px-2" onClick={() => { navigator.clipboard.writeText(v || ''); toast.success('Copied!') }}>Copy</button>
            </div>
          ))}
        </div>
        <button className="btn btn-primary w-full justify-center" onClick={() => setCreatedCreds(null)}>Done</button>
      </Modal>

      {/* Detail Modal */}
      <Modal isOpen={!!detailId} onClose={() => setDetailId(null)} title={detail?.fullName || 'Member'} size="md">
        {detail && (
          <>
            <div className="flex flex-col items-center mb-5">
              <Avatar name={detail.fullName} size="lg" photo={detail.profilePhoto} />
              <div className="font-bold text-base text-white mt-2">{detail.fullName}</div>
              <div className="text-sm text-[#64748b]">{detail.designation}</div>
              <Badge label={detail.status} variant={detail.status === 'ACTIVE' ? 'interested' : 'lost'} className="mt-2" />
            </div>
            <div className="grid grid-cols-2 gap-3 mb-4">
              {[
                ['Email', detail.email], ['Phone', detail.phone || '—'],
                ['Projects', detail._count?.projectMemberships], ['Tasks', detail._count?.assignedTasks],
                ['Joined', format(new Date(detail.createdAt), 'dd MMM yyyy')],
              ].map(([k, v]) => (
                <div key={k} className="bg-[#252d40] rounded-lg p-3">
                  <p className="text-[10px] text-[#64748b] uppercase tracking-wide mb-1">{k}</p>
                  <p className="text-sm text-white font-semibold">{v}</p>
                </div>
              ))}
            </div>
            {detail.projectMemberships?.length > 0 && (
              <div className="mb-4">
                <p className="text-[11px] text-[#64748b] uppercase tracking-wide mb-2">Projects</p>
                <div className="space-y-1.5">
                  {detail.projectMemberships.map((pm: any) => (
                    <div key={pm.id} className="flex items-center justify-between bg-[#252d40] rounded-lg px-3 py-2">
                      <span className="text-xs text-white">{pm.project.name}</span>
                      <Badge label={pm.project.status} />
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="flex gap-3">
              {detail.status === 'ACTIVE' && (
                <button className="btn btn-danger flex-1 justify-center" onClick={() => { setDetailId(null); setDeactivateId(detail.id) }}>
                  Deactivate
                </button>
              )}
              <button className="btn btn-outline flex-1 justify-center" onClick={() => setDetailId(null)}>Close</button>
            </div>
          </>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={!!deactivateId}
        onClose={() => setDeactivateId(null)}
        onConfirm={() => deactivate.mutate(deactivateId!)}
        title="Deactivate Member"
        message="This will revoke the member's login access. Are you sure?"
        danger
      />
    </div>
  )
}
