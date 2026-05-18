import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { reportsAPI } from '../utils/api'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts'
import { PageHeader, StatsCard, ProgressBar, Avatar } from '../components/shared/ui'
import toast from 'react-hot-toast'

const COLORS = ['#22d3ee', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#3b82f6']

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-[#1e2535] border border-[#2a3347] rounded-lg px-3 py-2 text-xs">
      <p className="text-[#64748b] mb-1">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} style={{ color: p.color }}>{p.name}: {p.value}</p>
      ))}
    </div>
  )
}

export default function ReportsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['reports'],
    queryFn: () => reportsAPI.get().then(r => r.data),
  })

  if (isLoading) {
    return (
      <div>
        <PageHeader title="Reports & Analytics" subtitle="Project Coordinator — Overview and insights" accent="violet" />
        <div className="grid grid-cols-4 gap-3 mb-6">{[1,2,3,4].map(i => <div key={i} className="stat-card h-24 skeleton" />)}</div>
        <div className="grid grid-cols-2 gap-4">{[1,2].map(i => <div key={i} className="card h-64 skeleton" />)}</div>
      </div>
    )
  }

  const { projectsByStatus = [], tasksByStatus = [], memberWorkload = [], leadsOverview = [], projects = [] } = data || {}

  const statusColorMap: Record<string, string> = {
    ONGOING: '#22d3ee', COMPLETED: '#10b981', SCHEDULED: '#8b5cf6', HANDED_OVER: '#f59e0b',
  }

  const taskStatusMap: Record<string, string> = {
    TODO: '#64748b', IN_PROGRESS: '#22d3ee', IN_REVIEW: '#f59e0b', DONE: '#10b981',
  }

  const leadStatusMap: Record<string, string> = {
    NEW: '#22d3ee', CONTACTED: '#8b5cf6', INTERESTED: '#10b981', NEGOTIATION: '#f59e0b', CONVERTED: '#34d399', LOST: '#ef4444',
  }

  const projectPieData = projectsByStatus.map((p: any) => ({
    name: p.status, value: p._count.id, color: statusColorMap[p.status] || '#64748b',
  }))

  const taskBarData = tasksByStatus.map((t: any) => ({
    name: t.status.replace('_', ' '), value: t._count.id, fill: taskStatusMap[t.status] || '#64748b',
  }))

  const leadPieData = leadsOverview.map((l: any) => ({
    name: l.status, value: l._count.id, color: leadStatusMap[l.status] || '#64748b',
  }))

  const totalProjects = projectsByStatus.reduce((s: number, p: any) => s + p._count.id, 0)
  const ongoingCount = projectsByStatus.find((p: any) => p.status === 'ONGOING')?._count.id || 0
  const completedCount = projectsByStatus.find((p: any) => p.status === 'COMPLETED')?._count.id || 0
  const totalTasks = tasksByStatus.reduce((s: number, t: any) => s + t._count.id, 0)
  const doneTasks = tasksByStatus.find((t: any) => t.status === 'DONE')?._count.id || 0

  return (
    <div>
      <PageHeader
        title="Reports & Analytics"
        subtitle="Project Coordinator — Overview and insights"
        accent="violet"
        actions={
          <button className="btn btn-outline text-xs" onClick={() => toast('Export PDF — coming soon', { icon: '📄' })}>
            ⬇ Export PDF
          </button>
        }
      />

      {/* Stats row */}
      <div className="grid grid-cols-4 gap-3 mb-6">
        <StatsCard label="Total Projects" value={totalProjects} color="#22d3ee" icon="📁" />
        <StatsCard label="Ongoing" value={ongoingCount} color="#f59e0b" percentage={totalProjects ? Math.round(ongoingCount / totalProjects * 100) : 0} />
        <StatsCard label="Completed" value={completedCount} color="#10b981" percentage={totalProjects ? Math.round(completedCount / totalProjects * 100) : 0} />
        <StatsCard label="Task Completion" value={totalTasks ? `${Math.round(doneTasks / totalTasks * 100)}%` : '0%'} color="#8b5cf6"
          percentage={totalTasks ? Math.round(doneTasks / totalTasks * 100) : 0} />
      </div>

      {/* Charts row 1 */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        {/* Project status pie */}
        <div className="card p-5">
          <h3 className="text-sm font-bold text-white mb-4">Project Status Breakdown</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={projectPieData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value">
                {projectPieData.map((entry: any, i: number) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend formatter={(v) => <span className="text-[11px] text-[#a0aec0]">{v}</span>} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Task status bar */}
        <div className="card p-5">
          <h3 className="text-sm font-bold text-white mb-4">Task Distribution</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={taskBarData} barCategoryGap="30%">
              <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {taskBarData.map((entry: any, i: number) => <Cell key={i} fill={entry.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Charts row 2 */}
      <div className="grid grid-cols-3 gap-4 mb-4">
        {/* Project progress */}
        <div className="card p-5 col-span-2">
          <h3 className="text-sm font-bold text-white mb-4">Project Progress</h3>
          <div className="space-y-3">
            {projects.map((p: any) => (
              <div key={p.id}>
                <div className="flex items-center justify-between mb-1">
                  <div className="min-w-0 flex-1 mr-3">
                    <div className="text-xs font-semibold text-white truncate">{p.name}</div>
                    <div className="text-[10px] text-[#64748b]">{p.clientName}</div>
                  </div>
                  <span className="text-xs font-bold flex-shrink-0"
                    style={{ color: p.progress === 100 ? '#10b981' : p.progress > 60 ? '#22d3ee' : '#f59e0b' }}>
                    {p.progress}%
                  </span>
                </div>
                <ProgressBar value={p.progress} />
              </div>
            ))}
            {projects.length === 0 && <p className="text-xs text-[#64748b]">No projects yet.</p>}
          </div>
        </div>

        {/* Member workload */}
        <div className="card p-5">
          <h3 className="text-sm font-bold text-white mb-4">Member Workload</h3>
          <div className="space-y-3">
            {memberWorkload.map((m: any) => (
              <div key={m.id} className="flex items-center gap-2.5">
                <Avatar name={m.fullName} size="sm" />
                <div className="flex-1 min-w-0">
                  <div className="text-xs text-white truncate">{m.fullName}</div>
                  <div className="text-[10px] text-[#64748b]">{m._count.projectMemberships} projects</div>
                </div>
                <div className="text-xs font-bold text-[#22d3ee]">{m._count.assignedTasks}</div>
              </div>
            ))}
            {memberWorkload.length === 0 && <p className="text-xs text-[#64748b]">No members.</p>}
          </div>
        </div>
      </div>

      {/* Lead overview */}
      <div className="grid grid-cols-2 gap-4">
        <div className="card p-5">
          <h3 className="text-sm font-bold text-white mb-4">Lead Status Overview</h3>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={leadPieData} cx="50%" cy="50%" outerRadius={70} dataKey="value" paddingAngle={2}>
                {leadPieData.map((entry: any, i: number) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend formatter={(v) => <span className="text-[11px] text-[#a0aec0]">{v}</span>} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-5">
          <h3 className="text-sm font-bold text-white mb-4">Lead Summary</h3>
          <div className="space-y-2">
            {leadsOverview.map((l: any) => (
              <div key={l.status} className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: leadStatusMap[l.status] || '#64748b' }} />
                <span className="text-xs text-[#a0aec0] flex-1">{l.status}</span>
                <span className="text-xs font-bold text-white">{l._count.id}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
