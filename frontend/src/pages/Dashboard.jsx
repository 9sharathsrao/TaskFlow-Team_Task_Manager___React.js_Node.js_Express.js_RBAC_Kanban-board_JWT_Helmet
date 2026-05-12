import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'

function dueBadge(due) {
  if (!due) return null
  const today = new Date().toISOString().slice(0, 10)
  const diff = (new Date(due) - new Date(today)) / 86400000
  if (diff < 0)  return <span className="due-overdue">⚠ Overdue</span>
  if (diff <= 3) return <span className="due-soon">⏰ Due soon</span>
  return <span className="due-normal">📅 {due}</span>
}

function Badge({ type, value }) {
  return <span className={`badge badge-${value}`}>{value?.replace('_', ' ')}</span>
}

export default function Dashboard() {
  const [stats, setStats]   = useState(null)
  const [loading, setLoading] = useState(true)
  const { user } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    api.get('/users/dashboard')
      .then(setStats)
      .finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <div style={{ display:'flex', justifyContent:'center', padding:'80px' }}>
      <div className="spinner dark" />
    </div>
  )

  const s = stats || {}

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="section-sub">Welcome back, {user?.name} 👋</p>
        </div>
      </div>

      <div className="page-body">
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Total Projects</div>
            <div className="stat-value">{s.totalProjects ?? 0}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total Tasks</div>
            <div className="stat-value">{s.totalTasks ?? 0}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">My Tasks</div>
            <div className="stat-value">{s.myTasks ?? 0}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Overdue</div>
            <div className="stat-value" style={{ color: s.overdueTasks > 0 ? 'var(--red)' : 'inherit' }}>
              {s.overdueTasks ?? 0}
            </div>
          </div>
        </div>

        {/* Status breakdown */}
        <div className="card mb-6">
          <div style={{ marginBottom:16 }}>
            <div className="section-title">Task Status Breakdown</div>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12 }}>
            {[
              { key:'todo',        label:'To Do',      color:'var(--text-3)' },
              { key:'in_progress', label:'In Progress', color:'var(--blue)' },
              { key:'review',      label:'In Review',   color:'var(--yellow)' },
              { key:'done',        label:'Done',        color:'var(--green)' },
            ].map(({ key, label, color }) => (
              <div key={key} style={{ textAlign:'center', padding:'16px', background:'var(--bg-3)', borderRadius:'var(--radius)' }}>
                <div style={{ fontFamily:'var(--font-display)', fontSize:28, fontWeight:700, color }}>
                  {s.tasksByStatus?.[key] ?? 0}
                </div>
                <div style={{ fontSize:12, color:'var(--text-3)', marginTop:4 }}>{label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Tasks */}
        <div className="card">
          <div style={{ marginBottom:16, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
            <div className="section-title">Recent Tasks</div>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/tasks')}>View all →</button>
          </div>

          {!s.recentTasks?.length ? (
            <div className="empty-state" style={{ padding:'30px 0' }}>
              <div className="empty-icon">📋</div>
              <div className="empty-title">No tasks yet</div>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Task</th>
                    <th>Project</th>
                    <th>Status</th>
                    <th>Priority</th>
                    <th>Due</th>
                    <th>Assignee</th>
                  </tr>
                </thead>
                <tbody>
                  {s.recentTasks.map(t => (
                    <tr key={t.id} style={{ cursor:'pointer' }} onClick={() => navigate(`/projects/${t.project_id}`)}>
                      <td style={{ fontWeight:500 }}>{t.title}</td>
                      <td className="text-muted">{t.project_name || '—'}</td>
                      <td><Badge value={t.status} /></td>
                      <td><Badge value={t.priority} /></td>
                      <td>{dueBadge(t.due_date)}</td>
                      <td className="text-muted">{t.assignee_name || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  )
}