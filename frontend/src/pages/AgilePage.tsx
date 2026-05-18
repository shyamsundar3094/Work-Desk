import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { tasksAPI, projectsAPI, membersAPI } from '../utils/api'
import { Badge, Modal, FormField, Avatar, PageHeader, EmptyState } from '../components/shared/ui'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

const COLS = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'] as const
const COL_LABELS: Record<string, string> = { TODO: 'To Do', IN_PROGRESS: 'In Progress', IN_REVIEW: 'In Review', DONE: 'Done' }
const COL_COLORS: Record<string, string> = { TODO: '#64748b', IN_PROGRESS: '#22d3ee', IN_REVIEW: '#f59e0b', DONE: '#10b981' }
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']

const emptyTask = { title: '', description: '', assigneeId: '', sprint: 'Sprint 1', priority: 'MEDIUM', status: 'TODO', dueDate: '' }

export default function AgilePage() {
  const [sp] = useSearchParams()
  const qc = useQueryClient()
  const [selectedProject, setSelectedProject] = useState(sp.get('project') || '')
  const [filterMember, setFilterMember] = useState('')
  const [filterPriority, setFilterPriority] = useState('')
  const [taskModal, setTaskModal] = useState(false)
  const [editTask, setEditTask] = useState<any>(null)
  const [detailTask, setDetailTask] = useState<any>(null)
  const [form, setForm] = useState(emptyTask)
  const [comment, setComment] = useState('')

  const { data: projects = [] } = useQuery({
    queryKey: ['projects'],
    queryFn: () => projectsAPI.list().then(r => r.data),
  })

  const { data: members = [] } = useQuery({
    queryKey: ['members-list'],
    queryFn: () => membersAPI.list({ status: 'ACTIVE' }).then(r => r.data),
  })

  const projId = selectedProject || projects[0]?.id

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ['tasks', projId, filterMember, filterPriority],
    queryFn: () => tasksAPI.list(projId, { assigneeId: filterMember, priority: filterPriority }).then(r => r.data),
    enabled: !!projId,
  })

  const { data: comments = [] } = useQuery({
    queryKey: ['task-comments', detailTask?.id],
    queryFn: () => tasksAPI.comments(projId, detailTask.id).then(r => r.data),
    enabled: !!detailTask,
  })

  const createTask = useMutation({
    mutationFn: (d: any) => tasksAPI.create(projId, d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['tasks'] }); setTaskModal(false); toast.success('Task created & member notified') },
    onError: (e: any) => toast.error(e.response?.data?.error || 'Error'),
  })

  const updateTask = useMutation({
    mutationFn: ({ id, d }: any) => tasksAPI.update(projId, id, d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['tasks'] }); setTaskModal(false); toast.success('Task updated') },
  })

  const deleteTask = useMutation({
    mutationFn: (id: string) => tasksAPI.delete(projId, id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['tasks'] }); setDetailTask(null); toast.success('Task deleted') },
  })

  const moveTask = useMutation({
    mutationFn: ({ id, status }: any) => tasksAPI.update(projId, id, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }),
  })

  const addComment = useMutation({
    mutationFn: (text: string) => tasksAPI.addComment(projId, detailTask.id, text),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['task-comments', detailTask?.id] }); setComment('') },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const payload = { ...form, assigneeId: form.assigneeId || null, dueDate: form.dueDate || null }
    if (editTask) updateTask.mutate({ id: editTask.id, d: payload })
    else createTask.mutate(payload)
  }

  const openEdit = (task: any) => {
    setEditTask(task)
    setForm({
      title: task.title, description: task.description || '', assigneeId: task.assigneeId || '',
      sprint: task.sprint || 'Sprint 1', priority: task.priority, status: task.status,
      dueDate: task.dueDate ? task.dueDate.split('T')[0] : '',
    })
    setTaskModal(true)
  }

  const currentProject = projects.find((p: any) => p.id === projId)

  return (
    <div>
      <PageHeader
        title="Agile Task Board"
        subtitle={`Project Coordinator — ${currentProject?.name || 'Select a project'}`}
        accent="violet"
        actions={
          <button className="btn btn-primary" onClick={() => { setEditTask(null); setForm(emptyTask); setTaskModal(true) }}>
            + Add Task
          </button>
        }
      />

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-5">
        <select className="form-select w-52" value={selectedProject} onChange={e => setSelectedProject(e.target.value)}>
          {projects.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className="form-select w-44" value={filterMember} onChange={e => setFilterMember(e.target.value)}>
          <option value="">All Members</option>
          {members.map((m: any) => <option key={m.id} value={m.id}>{m.fullName}</option>)}
        </select>
        <select className="form-select w-40" value={filterPriority} onChange={e => setFilterPriority(e.target.value)}>
          <option value="">All Priorities</option>
          {PRIORITIES.map(p => <option key={p}>{p}</option>)}
        </select>
      </div>

      {/* Kanban */}
      {!projId ? (
        <EmptyState icon="⚡" title="Select a project" description="Choose a project to view its task board" />
      ) : isLoading ? (
        <div className="grid grid-cols-4 gap-3">
          {COLS.map(c => <div key={c} className="card h-96 skeleton" />)}
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-3">
          {COLS.map(col => {
            const colTasks = tasks.filter((t: any) => t.status === col)
            return (
              <div key={col} className="bg-[#1e2535] border border-[#2a3347] rounded-xl p-3 min-h-[400px]">
                {/* Column header */}
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-2 h-2 rounded-full" style={{ background: COL_COLORS[col] }} />
                  <span className="text-[11px] font-bold text-[#a0aec0] uppercase tracking-wide flex-1">{COL_LABELS[col]}</span>
                  <span className="bg-[#252d40] text-[#64748b] text-[10px] font-bold rounded-full px-2 py-0.5">{colTasks.length}</span>
                </div>

                {/* Tasks */}
                <div className="space-y-2">
                  {colTasks.map((t: any) => (
                    <div key={t.id} className="k-card" onClick={() => setDetailTask(t)}>
                      <div className="text-xs font-semibold text-white mb-1.5 leading-snug">{t.title}</div>
                      <div className="text-[10px] text-[#64748b]">
                        {t.sprint} {t.dueDate ? `· Due ${format(new Date(t.dueDate), 'dd MMM')}` : ''}
                      </div>
                      <div className="flex items-center justify-between mt-2">
                        <Badge label={t.priority} />
                        {t.assignee && <Avatar name={t.assignee.fullName} size="sm" photo={t.assignee.profilePhoto} />}
                      </div>
                      {t._count?.comments > 0 && (
                        <div className="text-[10px] text-[#64748b] mt-1.5">💬 {t._count.comments} comments</div>
                      )}
                    </div>
                  ))}
                  <button
                    className="w-full text-[11px] text-[#64748b] hover:text-[#a0aec0] py-2 border border-dashed border-[#2a3347] hover:border-[#354060] rounded-lg transition-colors"
                    onClick={() => { setEditTask(null); setForm({ ...emptyTask, status: col }); setTaskModal(true) }}
                  >
                    + Add task
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Task Form Modal */}
      <Modal isOpen={taskModal} onClose={() => setTaskModal(false)} title={editTask ? 'Edit Task' : 'Add New Task'} size="lg">
        <form onSubmit={handleSubmit}>
          <FormField label="Task Title" required>
            <input className="form-input" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Task title" required />
          </FormField>
          <FormField label="Description">
            <textarea className="form-input" rows={2} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Describe the task..." />
          </FormField>
          <div className="grid grid-cols-2 gap-x-4">
            <FormField label="Assign To">
              <select className="form-select" value={form.assigneeId} onChange={e => setForm(f => ({ ...f, assigneeId: e.target.value }))}>
                <option value="">Unassigned</option>
                {members.map((m: any) => <option key={m.id} value={m.id}>{m.fullName}</option>)}
              </select>
            </FormField>
            <FormField label="Sprint">
              <input className="form-input" value={form.sprint} onChange={e => setForm(f => ({ ...f, sprint: e.target.value }))} placeholder="Sprint 1" />
            </FormField>
            <FormField label="Priority">
              <select className="form-select" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
                {PRIORITIES.map(p => <option key={p}>{p}</option>)}
              </select>
            </FormField>
            <FormField label="Status">
              <select className="form-select" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                {COLS.map(c => <option key={c} value={c}>{COL_LABELS[c]}</option>)}
              </select>
            </FormField>
            <FormField label="Due Date">
              <input className="form-input" type="date" value={form.dueDate} onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))} />
            </FormField>
          </div>
          <div className="flex gap-3 mt-2">
            <button type="submit" className="btn btn-primary flex-1 justify-center" disabled={createTask.isPending || updateTask.isPending}>
              {(createTask.isPending || updateTask.isPending) ? 'Saving...' : (editTask ? 'Update Task' : 'Create Task')}
            </button>
            <button type="button" className="btn btn-outline" onClick={() => setTaskModal(false)}>Cancel</button>
          </div>
        </form>
      </Modal>

      {/* Task Detail Modal */}
      <Modal isOpen={!!detailTask} onClose={() => setDetailTask(null)} title={detailTask?.title || ''} size="lg">
        {detailTask && (
          <>
            <div className="grid grid-cols-2 gap-3 mb-4">
              {[
                ['Sprint', detailTask.sprint || '—'],
                ['Due Date', detailTask.dueDate ? format(new Date(detailTask.dueDate), 'dd MMM yyyy') : '—'],
                ['Assigned To', detailTask.assignee?.fullName || 'Unassigned'],
              ].map(([k, v]) => (
                <div key={k} className="bg-[#252d40] rounded-lg p-3">
                  <p className="text-[10px] text-[#64748b] uppercase tracking-wide mb-1">{k}</p>
                  <p className="text-xs text-white">{v}</p>
                </div>
              ))}
              <div className="bg-[#252d40] rounded-lg p-3">
                <p className="text-[10px] text-[#64748b] uppercase tracking-wide mb-1">Priority</p>
                <Badge label={detailTask.priority} />
              </div>
              <div className="bg-[#252d40] rounded-lg p-3">
                <p className="text-[10px] text-[#64748b] uppercase tracking-wide mb-1">Status</p>
                <Badge label={detailTask.status} />
              </div>
            </div>

            {detailTask.description && (
              <div className="bg-[#252d40] rounded-lg p-3 mb-4">
                <p className="text-[10px] text-[#64748b] uppercase tracking-wide mb-1">Description</p>
                <p className="text-xs text-[#a0aec0]">{detailTask.description}</p>
              </div>
            )}

            {/* Move task */}
            <div className="mb-4">
              <p className="text-[11px] text-[#64748b] uppercase tracking-wide mb-2">Move to</p>
              <div className="flex gap-2 flex-wrap">
                {COLS.filter(c => c !== detailTask.status).map(c => (
                  <button key={c} className="btn btn-outline text-[11px] py-1 px-2"
                    onClick={() => { moveTask.mutate({ id: detailTask.id, status: c }); setDetailTask({ ...detailTask, status: c }) }}>
                    → {COL_LABELS[c]}
                  </button>
                ))}
              </div>
            </div>

            {/* Comments */}
            <div>
              <p className="text-[11px] text-[#64748b] uppercase tracking-wide mb-2">Comments ({comments.length})</p>
              <div className="space-y-2 mb-3 max-h-48 overflow-y-auto">
                {comments.map((c: any) => (
                  <div key={c.id} className="bg-[#252d40] rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-1.5">
                      <Avatar name={c.author.fullName} size="sm" />
                      <span className="text-[11px] font-semibold text-white">{c.author.fullName}</span>
                      <span className="text-[10px] text-[#64748b]">{format(new Date(c.createdAt), 'dd MMM HH:mm')}</span>
                    </div>
                    <p className="text-xs text-[#a0aec0]">{c.text}</p>
                  </div>
                ))}
                {comments.length === 0 && <p className="text-xs text-[#64748b]">No comments yet.</p>}
              </div>
              <div className="flex gap-2">
                <input className="form-input flex-1 text-xs" placeholder="Add a comment..." value={comment} onChange={e => setComment(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && comment && addComment.mutate(comment)} />
                <button className="btn btn-primary text-xs py-1.5 px-3" disabled={!comment || addComment.isPending}
                  onClick={() => addComment.mutate(comment)}>Post</button>
              </div>
            </div>

            <div className="flex gap-3 mt-4 pt-4 border-t border-[#2a3347]">
              <button className="btn btn-outline flex-1 justify-center" onClick={() => { setDetailTask(null); openEdit(detailTask) }}>Edit Task</button>
              <button className="btn btn-danger text-xs py-1.5 px-3" onClick={() => deleteTask.mutate(detailTask.id)}>Delete</button>
            </div>
          </>
        )}
      </Modal>
    </div>
  )
}
