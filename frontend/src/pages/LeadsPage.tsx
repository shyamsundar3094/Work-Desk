import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { leadsAPI, membersAPI } from '../utils/api'
import { Badge, Modal, StatsCard, FormField, EmptyState, PageHeader, TableSkeleton } from '../components/shared/ui'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

const SOURCES = ['LINKEDIN', 'REFERRAL', 'COLD_CALL', 'WEBSITE', 'OTHER']
const CATEGORIES = ['HOT', 'WARM', 'COLD']
const STATUSES = ['NEW', 'CONTACTED', 'INTERESTED', 'NEGOTIATION', 'CONVERTED', 'LOST']

const emptyForm = {
  leadName: '', company: '', email: '', phone: '',
  source: 'LINKEDIN', category: 'HOT', status: 'NEW',
  assignedToId: '', notes: '', followupDate: '',
}

export default function LeadsPage() {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [filterCat, setFilterCat] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [editId, setEditId] = useState<string | null>(null)
  const [followupModal, setFollowupModal] = useState<string | null>(null)
  const [followupNote, setFollowupNote] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['leads', search, filterCat, filterStatus],
    queryFn: () => leadsAPI.list({ search, category: filterCat, status: filterStatus }).then(r => r.data),
  })
  const leads = data?.leads || []
  const total = data?.total || 0

  const { data: members = [] } = useQuery({
    queryKey: ['members-list'],
    queryFn: () => membersAPI.list({ status: 'ACTIVE' }).then(r => r.data),
  })

  const { data: detail } = useQuery({
    queryKey: ['lead-detail', detailId],
    queryFn: () => leadsAPI.get(detailId!).then(r => r.data),
    enabled: !!detailId,
  })

  const create = useMutation({
    mutationFn: (d: any) => leadsAPI.create(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['leads'] }); setModalOpen(false); toast.success('Lead added') },
    onError: (e: any) => toast.error(e.response?.data?.error || 'Error'),
  })

  const update = useMutation({
    mutationFn: ({ id, d }: any) => leadsAPI.update(id, d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['leads'] }); setModalOpen(false); toast.success('Lead updated') },
    onError: (e: any) => toast.error(e.response?.data?.error || 'Error'),
  })

  const addFollowup = useMutation({
    mutationFn: ({ id, note }: any) => leadsAPI.addFollowup(id, { note }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['lead-detail', followupModal] }); setFollowupModal(null); setFollowupNote(''); toast.success('Follow-up logged') },
  })

  const stats = {
    total,
    hot: leads.filter((l: any) => l.category === 'HOT').length,
    followup: leads.filter((l: any) => l.followupDate && !['CONVERTED', 'LOST'].includes(l.status)).length,
    converted: leads.filter((l: any) => l.status === 'CONVERTED').length,
  }

  const openEdit = (lead: any) => {
    setEditId(lead.id)
    setForm({
      leadName: lead.leadName, company: lead.company, email: lead.email,
      phone: lead.phone || '', source: lead.source, category: lead.category,
      status: lead.status, assignedToId: lead.assignedToId || '',
      notes: lead.notes || '',
      followupDate: lead.followupDate ? lead.followupDate.split('T')[0] : '',
    })
    setModalOpen(true)
  }

  const openAdd = () => { setEditId(null); setForm(emptyForm); setModalOpen(true) }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const payload = { ...form, assignedToId: form.assignedToId || null, followupDate: form.followupDate || null }
    if (editId) update.mutate({ id: editId, d: payload })
    else create.mutate(payload)
  }

  return (
    <div>
      <PageHeader
        title="Lead Management"
        subtitle="BDE & BA — Track, manage, and convert your leads"
        accent="cyan"
        actions={<button className="btn btn-primary" onClick={openAdd}>+ Add Lead</button>}
      />

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3 mb-6">
        <StatsCard label="Total Leads" value={stats.total} color="#22d3ee" percentage={100} icon="🎯" />
        <StatsCard label="Hot Leads" value={stats.hot} color="#ef4444"
          percentage={stats.total ? Math.round(stats.hot / stats.total * 100) : 0} icon="🔥" />
        <StatsCard label="Follow-ups Due" value={stats.followup} color="#f59e0b"
          percentage={stats.total ? Math.round(stats.followup / stats.total * 100) : 0} icon="📆" />
        <StatsCard label="Converted" value={stats.converted} color="#10b981"
          percentage={stats.total ? Math.round(stats.converted / stats.total * 100) : 0} icon="✅" />
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <input className="form-input max-w-[260px]" placeholder="🔍 Search leads..."
          value={search} onChange={e => setSearch(e.target.value)} />
        <select className="form-select w-44" value={filterCat} onChange={e => setFilterCat(e.target.value)}>
          <option value="">All Categories</option>
          {CATEGORIES.map(c => <option key={c}>{c}</option>)}
        </select>
        <select className="form-select w-44" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="">All Statuses</option>
          {STATUSES.map(s => <option key={s}>{s}</option>)}
        </select>
        <button className="btn btn-outline text-xs" onClick={() => { setSearch(''); setFilterCat(''); setFilterStatus('') }}>
          Clear
        </button>
      </div>

      {/* Table */}
      {isLoading ? <TableSkeleton rows={6} cols={7} /> : (
        <div className="card overflow-hidden">
          {leads.length === 0 ? (
            <EmptyState icon="🎯" title="No leads found" description="Add your first lead to get started"
              action={<button className="btn btn-primary" onClick={openAdd}>+ Add Lead</button>} />
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Lead Name</th><th>Company</th><th>Source</th>
                  <th>Category</th><th>Status</th><th>Assigned To</th>
                  <th>Follow-up</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((l: any) => (
                  <tr key={l.id}>
                    <td>
                      <div className="font-semibold text-white text-xs">{l.leadName}</div>
                      <div className="text-[11px] text-[#64748b]">{l.email}</div>
                    </td>
                    <td className="text-xs">{l.company}</td>
                    <td className="text-xs text-[#a0aec0]">{l.source?.replace('_', ' ')}</td>
                    <td><Badge label={l.category} /></td>
                    <td><Badge label={l.status} /></td>
                    <td className="text-xs">{l.assignedTo?.fullName || '—'}</td>
                    <td className="text-xs" style={{ color: l.followupDate ? '#f59e0b' : '#64748b' }}>
                      {l.followupDate ? format(new Date(l.followupDate), 'dd MMM yyyy') : '—'}
                    </td>
                    <td>
                      <div className="flex gap-1.5">
                        <button className="btn btn-outline text-[11px] py-1 px-2" onClick={() => setDetailId(l.id)}>View</button>
                        <button className="btn btn-outline text-[11px] py-1 px-2" onClick={() => openEdit(l)}>Edit</button>
                        <button className="btn btn-outline text-[11px] py-1 px-2" onClick={() => setFollowupModal(l.id)}>📝</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editId ? 'Edit Lead' : 'Add New Lead'} size="lg">
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-2 gap-x-4">
            <FormField label="Lead Name" required>
              <input className="form-input" value={form.leadName} onChange={e => setForm(f => ({ ...f, leadName: e.target.value }))} placeholder="Full name" required />
            </FormField>
            <FormField label="Company" required>
              <input className="form-input" value={form.company} onChange={e => setForm(f => ({ ...f, company: e.target.value }))} placeholder="Company name" required />
            </FormField>
            <FormField label="Email">
              <input className="form-input" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="email@example.com" />
            </FormField>
            <FormField label="Phone">
              <input className="form-input" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="Mobile number" />
            </FormField>
            <FormField label="Lead Source" required>
              <select className="form-select" value={form.source} onChange={e => setForm(f => ({ ...f, source: e.target.value }))}>
                {SOURCES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </FormField>
            <FormField label="Category" required>
              <select className="form-select" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </FormField>
            <FormField label="Status">
              <select className="form-select" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                {STATUSES.map(s => <option key={s}>{s}</option>)}
              </select>
            </FormField>
            <FormField label="Assigned To">
              <select className="form-select" value={form.assignedToId} onChange={e => setForm(f => ({ ...f, assignedToId: e.target.value }))}>
                <option value="">Unassigned</option>
                {members.map((m: any) => <option key={m.id} value={m.id}>{m.fullName}</option>)}
              </select>
            </FormField>
            <FormField label="Follow-up Date">
              <input className="form-input" type="date" value={form.followupDate} onChange={e => setForm(f => ({ ...f, followupDate: e.target.value }))} />
            </FormField>
          </div>
          <FormField label="Notes">
            <textarea className="form-input" rows={3} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Additional notes..." />
          </FormField>
          <div className="flex gap-3 mt-2">
            <button type="submit" className="btn btn-primary flex-1 justify-center" disabled={create.isPending || update.isPending}>
              {(create.isPending || update.isPending) ? 'Saving...' : (editId ? 'Update Lead' : 'Save Lead')}
            </button>
            <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>Cancel</button>
          </div>
        </form>
      </Modal>

      {/* Detail Modal */}
      <Modal isOpen={!!detailId} onClose={() => setDetailId(null)} title={detail?.leadName || 'Lead Detail'} size="lg">
        {detail && (
          <>
            <div className="grid grid-cols-2 gap-3 mb-4">
              {[
                ['Company', detail.company], ['Source', detail.source?.replace('_', ' ')],
                ['Email', detail.email], ['Phone', detail.phone || '—'],
                ['Assigned To', detail.assignedTo?.fullName || '—'],
                ['Follow-up', detail.followupDate ? format(new Date(detail.followupDate), 'dd MMM yyyy') : '—'],
              ].map(([k, v]) => (
                <div key={k} className="bg-[#252d40] rounded-lg p-3">
                  <p className="text-[10px] text-[#64748b] uppercase tracking-wide mb-1">{k}</p>
                  <p className="text-xs text-white">{v}</p>
                </div>
              ))}
              <div className="bg-[#252d40] rounded-lg p-3">
                <p className="text-[10px] text-[#64748b] uppercase tracking-wide mb-1">Category</p>
                <Badge label={detail.category} />
              </div>
              <div className="bg-[#252d40] rounded-lg p-3">
                <p className="text-[10px] text-[#64748b] uppercase tracking-wide mb-1">Status</p>
                <Badge label={detail.status} />
              </div>
            </div>
            {detail.notes && (
              <div className="bg-[#252d40] rounded-lg p-3 mb-4">
                <p className="text-[10px] text-[#64748b] uppercase tracking-wide mb-1">Notes</p>
                <p className="text-xs text-[#a0aec0]">{detail.notes}</p>
              </div>
            )}
            <div className="mb-2">
              <p className="text-[11px] text-[#64748b] uppercase tracking-wide mb-2">Follow-up History ({detail.followupLogs?.length || 0})</p>
              {detail.followupLogs?.length > 0 ? detail.followupLogs.map((log: any) => (
                <div key={log.id} className="bg-[#252d40] rounded-lg p-3 mb-2">
                  <p className="text-xs text-[#a0aec0]">{log.note}</p>
                  <p className="text-[10px] text-[#64748b] mt-1">{log.loggedBy} · {format(new Date(log.loggedAt), 'dd MMM yyyy HH:mm')}</p>
                </div>
              )) : <p className="text-xs text-[#64748b]">No follow-ups logged yet.</p>}
            </div>
            <div className="flex gap-3 mt-4">
              <button className="btn btn-outline flex-1 justify-center" onClick={() => { setDetailId(null); openEdit(detail) }}>Edit Lead</button>
              <button className="btn btn-outline flex-1 justify-center" onClick={() => { setDetailId(null); setFollowupModal(detail.id) }}>Log Follow-up</button>
            </div>
          </>
        )}
      </Modal>

      {/* Followup Modal */}
      <Modal isOpen={!!followupModal} onClose={() => setFollowupModal(null)} title="Log Follow-up" size="sm">
        <FormField label="Note" required>
          <textarea className="form-input" rows={4} value={followupNote} onChange={e => setFollowupNote(e.target.value)} placeholder="What happened in this follow-up?" />
        </FormField>
        <div className="flex gap-3">
          <button className="btn btn-primary flex-1 justify-center" disabled={addFollowup.isPending}
            onClick={() => addFollowup.mutate({ id: followupModal!, note: followupNote })}>
            {addFollowup.isPending ? 'Saving...' : 'Log Follow-up'}
          </button>
          <button className="btn btn-outline" onClick={() => setFollowupModal(null)}>Cancel</button>
        </div>
      </Modal>
    </div>
  )
}
