import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { demosAPI, leadsAPI, membersAPI } from '../utils/api'
import { Badge, Modal, FormField, EmptyState, PageHeader, TableSkeleton } from '../components/shared/ui'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

const STATUSES = ['SCHEDULED', 'DONE', 'CANCELLED', 'RESCHEDULED']

const emptyForm = {
  leadId: '', clientName: '', title: '', description: '',
  demoDate: '', demoTime: '10:00', mode: 'ONLINE',
  meetingLink: '', assignedToId: '', notes: '', status: 'SCHEDULED',
}

export default function DemosPage() {
  const qc = useQueryClient()
  const [filterStatus, setFilterStatus] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)

  const { data: demos = [], isLoading } = useQuery({
    queryKey: ['demos', filterStatus],
    queryFn: () => demosAPI.list({ status: filterStatus }).then(r => r.data),
  })

  const { data: leads = [] } = useQuery({
    queryKey: ['leads-simple'],
    queryFn: () => leadsAPI.list({ limit: 100 }).then(r => r.data.leads),
  })

  const { data: members = [] } = useQuery({
    queryKey: ['members-list'],
    queryFn: () => membersAPI.list({ status: 'ACTIVE' }).then(r => r.data),
  })

  const create = useMutation({
    mutationFn: (d: any) => demosAPI.create(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['demos'] }); setModalOpen(false); toast.success('Demo scheduled!') },
    onError: (e: any) => toast.error(e.response?.data?.error || 'Error'),
  })

  const update = useMutation({
    mutationFn: ({ id, d }: any) => demosAPI.update(id, d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['demos'] }); setModalOpen(false); toast.success('Demo updated') },
    onError: (e: any) => toast.error(e.response?.data?.error || 'Error'),
  })

  const openEdit = (demo: any) => {
    setEditId(demo.id)
    const d = new Date(demo.demoDate)
    setForm({
      leadId: demo.leadId || '', clientName: demo.clientName, title: demo.title,
      description: demo.description || '', demoDate: d.toISOString().split('T')[0],
      demoTime: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`,
      mode: demo.mode, meetingLink: demo.meetingLink || '',
      assignedToId: demo.assignedToId || '', notes: demo.notes || '', status: demo.status,
    })
    setModalOpen(true)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const demoDate = new Date(`${form.demoDate}T${form.demoTime}:00`).toISOString()
    const payload = { ...form, demoDate, assignedToId: form.assignedToId || null, leadId: form.leadId || null }
    if (editId) update.mutate({ id: editId, d: payload })
    else create.mutate(payload)
  }

  const statusIcons: Record<string, string> = {
    SCHEDULED: '🟡', DONE: '🟢', CANCELLED: '🔴', RESCHEDULED: '🟣'
  }

  const counts = STATUSES.reduce((acc: any, s) => {
    acc[s] = demos.filter((d: any) => d.status === s).length; return acc
  }, {})

  return (
    <div>
      <PageHeader
        title="DEMO Management"
        subtitle="BDE & BA — Schedule and track client demonstrations"
        accent="cyan"
        actions={<button className="btn btn-primary" onClick={() => { setEditId(null); setForm(emptyForm); setModalOpen(true) }}>+ Schedule Demo</button>}
      />

      {/* Status summary */}
      <div className="grid grid-cols-4 gap-3 mb-6">
        {STATUSES.map(s => (
          <div key={s} className={`stat-card cursor-pointer ${filterStatus === s ? 'gradient-border' : ''}`}
            onClick={() => setFilterStatus(filterStatus === s ? '' : s)}>
            <div className="text-lg mb-1">{statusIcons[s]}</div>
            <div className="text-2xl font-bold text-white">{counts[s]}</div>
            <div className="text-[11px] text-[#64748b] mt-1">{s.charAt(0) + s.slice(1).toLowerCase()}</div>
          </div>
        ))}
      </div>

      {/* Filter bar */}
      <div className="flex items-center gap-2 mb-4">
        <select className="form-select w-48" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="">All Demos</option>
          {STATUSES.map(s => <option key={s}>{s}</option>)}
        </select>
        {filterStatus && <button className="btn btn-outline text-xs" onClick={() => setFilterStatus('')}>Clear</button>}
      </div>

      {/* Table */}
      {isLoading ? <TableSkeleton rows={4} cols={6} /> : (
        <div className="card overflow-hidden">
          {demos.length === 0 ? (
            <EmptyState icon="📅" title="No demos found" description="Schedule your first client demo"
              action={<button className="btn btn-primary" onClick={() => { setEditId(null); setForm(emptyForm); setModalOpen(true) }}>+ Schedule Demo</button>} />
          ) : (
            <table className="data-table">
              <thead>
                <tr><th>Client</th><th>Demo Title</th><th>Date & Time</th><th>Mode</th><th>Assigned</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {demos.map((d: any) => (
                  <tr key={d.id}>
                    <td className="font-semibold text-white text-xs">{d.clientName}</td>
                    <td>
                      <div className="text-xs text-white">{d.title}</div>
                      {d.description && <div className="text-[11px] text-[#64748b] truncate max-w-[200px]">{d.description}</div>}
                    </td>
                    <td>
                      <div className="text-xs text-white">{format(new Date(d.demoDate), 'dd MMM yyyy')}</div>
                      <div className="text-[11px] text-[#64748b]">{format(new Date(d.demoDate), 'hh:mm a')}</div>
                    </td>
                    <td>
                      <span className="text-xs" style={{ color: d.mode === 'ONLINE' ? '#22d3ee' : '#8b5cf6' }}>
                        {d.mode === 'ONLINE' ? '🌐' : '🏢'} {d.mode}
                      </span>
                    </td>
                    <td className="text-xs">{d.assignedTo?.fullName || '—'}</td>
                    <td><Badge label={d.status} /></td>
                    <td>
                      <div className="flex gap-1.5 flex-wrap">
                        {d.meetingLink && (
                          <a href={d.meetingLink} target="_blank" rel="noreferrer" className="btn btn-outline text-[11px] py-1 px-2 text-[#22d3ee]">
                            Join
                          </a>
                        )}
                        <button className="btn btn-outline text-[11px] py-1 px-2" onClick={() => openEdit(d)}>Edit</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editId ? 'Edit Demo' : 'Schedule New Demo'} size="lg">
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-2 gap-x-4">
            <FormField label="Client Name" required>
              <input className="form-input" value={form.clientName} onChange={e => setForm(f => ({ ...f, clientName: e.target.value }))} placeholder="Client name" required />
            </FormField>
            <FormField label="Link to Lead">
              <select className="form-select" value={form.leadId} onChange={e => setForm(f => ({ ...f, leadId: e.target.value }))}>
                <option value="">No lead link</option>
                {leads.map((l: any) => <option key={l.id} value={l.id}>{l.leadName} — {l.company}</option>)}
              </select>
            </FormField>
            <FormField label="Demo Title" required>
              <input className="form-input" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. IMS Full Demo" required />
            </FormField>
            <FormField label="Assigned To">
              <select className="form-select" value={form.assignedToId} onChange={e => setForm(f => ({ ...f, assignedToId: e.target.value }))}>
                <option value="">Unassigned</option>
                {members.map((m: any) => <option key={m.id} value={m.id}>{m.fullName}</option>)}
              </select>
            </FormField>
            <FormField label="Date" required>
              <input className="form-input" type="date" value={form.demoDate} onChange={e => setForm(f => ({ ...f, demoDate: e.target.value }))} required />
            </FormField>
            <FormField label="Time" required>
              <input className="form-input" type="time" value={form.demoTime} onChange={e => setForm(f => ({ ...f, demoTime: e.target.value }))} required />
            </FormField>
            <FormField label="Mode">
              <select className="form-select" value={form.mode} onChange={e => setForm(f => ({ ...f, mode: e.target.value }))}>
                <option value="ONLINE">Online</option>
                <option value="OFFLINE">Offline</option>
              </select>
            </FormField>
            {editId && (
              <FormField label="Status">
                <select className="form-select" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                  {STATUSES.map(s => <option key={s}>{s}</option>)}
                </select>
              </FormField>
            )}
          </div>
          {form.mode === 'ONLINE' && (
            <FormField label="Meeting Link">
              <input className="form-input" value={form.meetingLink} onChange={e => setForm(f => ({ ...f, meetingLink: e.target.value }))} placeholder="https://meet.google.com/..." />
            </FormField>
          )}
          <FormField label="Description">
            <input className="form-input" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Short description" />
          </FormField>
          <FormField label="Notes">
            <textarea className="form-input" rows={2} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Prep notes..." />
          </FormField>
          <div className="flex gap-3 mt-2">
            <button type="submit" className="btn btn-primary flex-1 justify-center" disabled={create.isPending || update.isPending}>
              {(create.isPending || update.isPending) ? 'Saving...' : (editId ? 'Update Demo' : 'Schedule Demo')}
            </button>
            <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>Cancel</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
