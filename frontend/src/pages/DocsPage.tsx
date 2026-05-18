import React, { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { docsAPI, leadsAPI } from '../utils/api'
import { Badge, Modal, FormField, EmptyState, PageHeader } from '../components/shared/ui'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

const STATUSES = ['DRAFT', 'SENT', 'APPROVED', 'REJECTED']

export default function DocsPage() {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [uploadDocId, setUploadDocId] = useState<string | null>(null)
  const [uploadLabel, setUploadLabel] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const [form, setForm] = useState({ title: '', leadId: '', clientName: '', gdocLink: '', status: 'DRAFT' })

  const { data: docs = [], isLoading } = useQuery({
    queryKey: ['docs', search, filterStatus],
    queryFn: () => docsAPI.list({ search, status: filterStatus }).then(r => r.data),
  })

  const { data: leads = [] } = useQuery({
    queryKey: ['leads-simple'],
    queryFn: () => leadsAPI.list({ limit: 100 }).then(r => r.data.leads),
  })

  const create = useMutation({
    mutationFn: (d: any) => docsAPI.create(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['docs'] }); setModalOpen(false); toast.success('Entry created') },
    onError: (e: any) => toast.error(e.response?.data?.error || 'Error'),
  })

  const update = useMutation({
    mutationFn: ({ id, d }: any) => docsAPI.update(id, d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['docs'] }); toast.success('Updated') },
  })

  const uploadFile = useMutation({
    mutationFn: ({ id, fd }: any) => docsAPI.uploadFile(id, fd),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['docs'] }); setUploadDocId(null); setUploadLabel(''); toast.success('File uploaded') },
    onError: (e: any) => toast.error(e.response?.data?.error || 'Upload failed'),
  })

  const deleteFile = useMutation({
    mutationFn: ({ docId, fileId }: any) => docsAPI.deleteFile(docId, fileId),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['docs'] }); toast.success('File removed') },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const payload = { ...form, leadId: form.leadId || null }
    if (editId) update.mutate({ id: editId, d: payload })
    else create.mutate(payload)
  }

  const handleFileUpload = (docId: string) => {
    const file = fileRef.current?.files?.[0]
    if (!file) return toast.error('Select a file')
    const fd = new FormData()
    fd.append('file', file)
    fd.append('label', uploadLabel || file.name)
    uploadFile.mutate({ id: docId, fd })
  }

  const fileIcon = (type: string) => {
    if (type.includes('pdf')) return '📕'
    if (type.includes('word') || type.includes('doc')) return '📘'
    if (type.includes('excel') || type.includes('sheet')) return '📗'
    if (type.startsWith('image')) return '🖼️'
    return '📄'
  }

  return (
    <div>
      <PageHeader
        title="Quotation & Documentation"
        subtitle="BDE & BA — Manage quotes, documents, and Google Docs links"
        accent="cyan"
        actions={<button className="btn btn-primary" onClick={() => { setEditId(null); setForm({ title: '', leadId: '', clientName: '', gdocLink: '', status: 'DRAFT' }); setModalOpen(true) }}>+ New Entry</button>}
      />

      {/* Toolbar */}
      <div className="flex flex-wrap gap-2 mb-4">
        <input className="form-input max-w-[260px]" placeholder="🔍 Search by heading or client..."
          value={search} onChange={e => setSearch(e.target.value)} />
        <select className="form-select w-44" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="">All Statuses</option>
          {STATUSES.map(s => <option key={s}>{s}</option>)}
        </select>
      </div>

      {/* Entries */}
      {isLoading ? (
        <div className="space-y-3">{[1, 2, 3].map(i => <div key={i} className="card p-4 h-24 skeleton" />)}</div>
      ) : docs.length === 0 ? (
        <EmptyState icon="📄" title="No documentation entries" description="Create your first quotation or document entry"
          action={<button className="btn btn-primary" onClick={() => setModalOpen(true)}>+ New Entry</button>} />
      ) : (
        <div className="space-y-3">
          {docs.map((doc: any) => (
            <div key={doc.id} className="card overflow-hidden">
              {/* Header */}
              <div className="flex items-center gap-3 px-5 py-4 border-b border-[#2a3347]">
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-sm text-white">{doc.title}</div>
                  <div className="text-[11px] text-[#a0aec0] mt-0.5">
                    Client: {doc.clientName} &nbsp;·&nbsp; {format(new Date(doc.createdAt), 'dd MMM yyyy')}
                  </div>
                </div>
                <Badge label={doc.status} />
                <select
                  className="form-select text-[11px] py-1 px-2 w-auto"
                  value={doc.status}
                  onChange={e => update.mutate({ id: doc.id, d: { status: e.target.value } })}
                >
                  {STATUSES.map(s => <option key={s}>{s}</option>)}
                </select>
              </div>

              {/* Files & Links */}
              <div className="px-5 py-3 flex flex-wrap items-center gap-2">
                {doc.gdocLink && (
                  <a href={doc.gdocLink} target="_blank" rel="noreferrer"
                    className="btn btn-outline text-[11px] py-1 px-2.5 text-[#22d3ee]">
                    📎 Google Doc
                  </a>
                )}
                {doc.uploads?.map((u: any) => (
                  <div key={u.id} className="flex items-center gap-1.5 bg-[#252d40] border border-[#2a3347] rounded-lg px-2.5 py-1.5">
                    <span className="text-xs">{fileIcon(u.fileType)}</span>
                    <a href={u.fileUrl} target="_blank" rel="noreferrer" className="text-[11px] text-[#a0aec0] hover:text-[#22d3ee]">
                      {u.label}
                    </a>
                    <button className="text-[#64748b] hover:text-red-400 ml-1 text-xs"
                      onClick={() => deleteFile.mutate({ docId: doc.id, fileId: u.id })}>×</button>
                  </div>
                ))}
                <button
                  className="btn btn-outline text-[11px] py-1 px-2 ml-auto"
                  onClick={() => setUploadDocId(doc.id)}
                >
                  + Upload File
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editId ? 'Edit Entry' : 'New Documentation Entry'} size="md">
        <form onSubmit={handleSubmit}>
          <FormField label="Entry Title / Heading" required>
            <input className="form-input" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. TechNova IMS Proposal" required />
          </FormField>
          <FormField label="Client Name" required>
            <input className="form-input" value={form.clientName} onChange={e => setForm(f => ({ ...f, clientName: e.target.value }))} placeholder="Client name" required />
          </FormField>
          <FormField label="Link to Lead">
            <select className="form-select" value={form.leadId} onChange={e => setForm(f => ({ ...f, leadId: e.target.value }))}>
              <option value="">No lead link</option>
              {leads.map((l: any) => <option key={l.id} value={l.id}>{l.leadName} — {l.company}</option>)}
            </select>
          </FormField>
          <FormField label="Google Docs Link">
            <input className="form-input" value={form.gdocLink} onChange={e => setForm(f => ({ ...f, gdocLink: e.target.value }))} placeholder="https://docs.google.com/..." />
          </FormField>
          <FormField label="Status">
            <select className="form-select" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
              {STATUSES.map(s => <option key={s}>{s}</option>)}
            </select>
          </FormField>
          <div className="flex gap-3">
            <button type="submit" className="btn btn-primary flex-1 justify-center" disabled={create.isPending}>
              {create.isPending ? 'Creating...' : 'Create Entry'}
            </button>
            <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>Cancel</button>
          </div>
        </form>
      </Modal>

      {/* Upload Modal */}
      <Modal isOpen={!!uploadDocId} onClose={() => setUploadDocId(null)} title="Upload Document" size="sm">
        <FormField label="File Label">
          <input className="form-input" value={uploadLabel} onChange={e => setUploadLabel(e.target.value)} placeholder="e.g. Initial Quote, Revised v2..." />
        </FormField>
        <FormField label="Choose File">
          <input ref={fileRef} type="file" className="form-input cursor-pointer"
            accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg" />
        </FormField>
        <p className="text-[11px] text-[#64748b] mb-4">Allowed: PDF, DOCX, XLSX, images. Max 20MB.</p>
        <div className="flex gap-3">
          <button className="btn btn-primary flex-1 justify-center" disabled={uploadFile.isPending}
            onClick={() => handleFileUpload(uploadDocId!)}>
            {uploadFile.isPending ? 'Uploading...' : 'Upload'}
          </button>
          <button className="btn btn-outline" onClick={() => setUploadDocId(null)}>Cancel</button>
        </div>
      </Modal>
    </div>
  )
}
