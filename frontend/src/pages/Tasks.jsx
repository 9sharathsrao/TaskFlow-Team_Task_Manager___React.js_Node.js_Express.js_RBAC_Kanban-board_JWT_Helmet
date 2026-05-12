import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'

function Badge({ value }) {
  return <span className={`badge badge-${value}`}>{value?.replace('_', ' ')}</span>
}

function dueBadge(due) {
  if (!due) return <span className="due-normal">—</span>
  const today = new Date().toISOString().slice(0, 10)
  const diff = (new Date(due) - new Date(today)) / 86400000
  if (diff < 0)  return <span className="due-overdue">⚠ Overdue</span>
  if (diff <= 3) return <span className="due-soon">⏰ {due}</span>
  return <span className="due-normal">📅 {due}</span>
}

export default function Tasks() {
  const [tasks,   setTasks]   = useState([])
  const [loading, setLoading] = useState(true)
  const [filter,  setFilter]  = useState('all')
  const { user } = useAuth()
  const navigate  = useNavigate()

  useEffect(() => {
    api.get('/tasks').then(setTasks).finally(() => setLoading(false))
  }, [])

  async function handleStatusChange(taskId, status) {
    try {
      const updated = await api.put(`/tasks/${taskId}`, { status })
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, ...updated } : t))
    } catch (err) {
      alert(err.message)
    }
  }

  const filtered = filter === 'all' ? tasks : tasks.filter(t => t.status === filter)

  if (loading) return (
    <div style={{ display:'flex', justifyContent:'center', padding:'80px' }}>
      <div className="spinner dark" />
    </div>
  )

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Tasks</h1>
          <p className="section-sub">
            {user?.role === 'admin' ? 'All tasks across all projects' : 'Tasks assigned to you'}
          </p>
        </div>
      </div>

      <div className="page-body">
        {/* Filter tabs */}
        <div className="tabs">
          {[
            { key:'all',         label:`All (${tasks.length})` },
            { key:'todo',        label:`To Do (${tasks.filter(t=>t.status==='todo').length})` },
            { key:'in_progress', label:`In Progress (${tasks.filter(t=>t.status==='in_progress').length})` },
            { key:'review',      label:`Review (${tasks.filter(t=>t.status==='review').length})` },
            { key:'done',        label:`Done (${tasks.filter(t=>t.status==='done').length})` },
          ].map(f => (
            <button key={f.key} className={`tab-btn ${filter===f.key?'active':''}`}
              onClick={() => setFilter(f.key)}>{f.label}</button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">✅</div>
            <div className="empty-title">No tasks here</div>
            <p>Tasks assigned to you will appear here</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Project</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Due Date</th>
                  <th>Quick Update</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(task => (
                  <tr key={task.id}>
                    <td>
                      <div style={{ fontWeight:500 }}>{task.title}</div>
                      {task.description && (
                        <div style={{ fontSize:12, color:'var(--text-3)', marginTop:2 }}>{task.description}</div>
                      )}
                    </td>
                    <td>
                      {task.project_name ? (
                        <button className="btn btn-ghost btn-sm" style={{ padding:'2px 6px', fontSize:12 }}
                          onClick={() => navigate(`/projects/${task.project_id}`)}>
                          {task.project_name}
                        </button>
                      ) : '—'}
                    </td>
                    <td><Badge value={task.priority} /></td>
                    <td><Badge value={task.status} /></td>
                    <td>{dueBadge(task.due_date)}</td>
                    <td>
                      <select className="form-input" style={{ padding:'5px 8px', fontSize:12, width:'auto' }}
                        value={task.status}
                        onChange={e => handleStatusChange(task.id, e.target.value)}>
                        <option value="todo">To Do</option>
                        <option value="in_progress">In Progress</option>
                        <option value="review">Review</option>
                        <option value="done">Done</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}