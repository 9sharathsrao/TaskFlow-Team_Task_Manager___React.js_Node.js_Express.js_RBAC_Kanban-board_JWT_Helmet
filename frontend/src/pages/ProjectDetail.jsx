import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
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

function TaskModal({ projectId, members, owner, task, onClose, onSaved }) {
  const [form, setForm] = useState({
    title:       task?.title       || '',
    description: task?.description || '',
    status:      task?.status      || 'todo',
    priority:    task?.priority    || 'medium',
    due_date:    task?.due_date    || '',
    assignee_id: task?.assignee_id || '',
  })
  const [error, setError]   = useState('')
  const [loading, setLoading] = useState(false)

  const allMembers = [
    owner,
    ...members.map(m => ({ id: m.user_id, name: m.name, email: m.email }))
  ].filter(Boolean)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const body = { ...form, assignee_id: form.assignee_id || null }
      const saved = task
        ? await api.put(`/tasks/${task.id}`, body)
        : await api.post(`/tasks/project/${projectId}`, body)
      onSaved(saved, !!task)
      onClose()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title">{task ? 'Edit Task' : 'New Task'}</span>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          {error && <div className="error-msg">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Title *</label>
              <input className="form-input" placeholder="What needs to be done?"
                value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-input" placeholder="Optional details..."
                value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-input" value={form.status}
                  onChange={e => setForm({ ...form, status: e.target.value })}>
                  <option value="todo">To Do</option>
                  <option value="in_progress">In Progress</option>
                  <option value="review">Review</option>
                  <option value="done">Done</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-input" value={form.priority}
                  onChange={e => setForm({ ...form, priority: e.target.value })}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input className="form-input" type="date" value={form.due_date}
                  onChange={e => setForm({ ...form, due_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select className="form-input" value={form.assignee_id}
                  onChange={e => setForm({ ...form, assignee_id: e.target.value })}>
                  <option value="">Unassigned</option>
                  {allMembers.map(m => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div style={{ display:'flex', gap:8, justifyContent:'flex-end', marginTop:8 }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? <span className="spinner" /> : (task ? 'Save Changes' : 'Create Task')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

function AddMemberModal({ projectId, onClose, onAdded }) {
  const [email, setEmail]   = useState('')
  const [error, setError]   = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await api.post(`/projects/${projectId}/members`, { email })
      onAdded(res.members)
      onClose()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title">Add Member</span>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          {error && <div className="error-msg">{error}</div>}
          <p style={{ fontSize:13, color:'var(--text-3)', marginBottom:16 }}>
            The user must already have a TaskFlow account.
          </p>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input className="form-input" type="email" placeholder="teammate@example.com"
                value={email} onChange={e => setEmail(e.target.value)} required />
            </div>
            <div style={{ display:'flex', gap:8, justifyContent:'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? <span className="spinner" /> : 'Add Member'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

function EditProjectModal({ project, onClose, onSaved }) {
  const [form, setForm] = useState({
    name:        project.name        || '',
    description: project.description || '',
    status:      project.status      || 'active',
    due_date:    project.due_date    || '',
  })
  const [error, setError]   = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const updated = await api.put(`/projects/${project.id}`, form)
      onSaved(updated)
      onClose()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title">Edit Project</span>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          {error && <div className="error-msg">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Project Name *</label>
              <input className="form-input" value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-input" value={form.description}
                onChange={e => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-input" value={form.status}
                  onChange={e => setForm({ ...form, status: e.target.value })}>
                  <option value="active">Active</option>
                  <option value="on_hold">On Hold</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input className="form-input" type="date" value={form.due_date}
                  onChange={e => setForm({ ...form, due_date: e.target.value })} />
              </div>
            </div>
            <div style={{ display:'flex', gap:8, justifyContent:'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? <span className="spinner" /> : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

const COLUMNS = [
  { key:'todo',        label:'To Do' },
  { key:'in_progress', label:'In Progress' },
  { key:'review',      label:'Review' },
  { key:'done',        label:'Done' },
]

export default function ProjectDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [project, setProject]       = useState(null)
  const [tasks,   setTasks]         = useState([])
  const [members, setMembers]       = useState([])
  const [owner,   setOwner]         = useState(null)
  const [loading, setLoading]       = useState(true)
  const [tab,     setTab]           = useState('board')
  const [taskModal,   setTaskModal]   = useState(null)   // null | 'new' | task object
  const [memberModal, setMemberModal] = useState(false)
  const [editModal,   setEditModal]   = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { loadProject() }, [id])

  async function loadProject() {
    setLoading(true)
    try {
      const data = await api.get(`/projects/${id}`)
      setProject(data)
      setTasks(data.tasks || [])
      setMembers(data.members || [])
      setOwner(data.owner)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const isOwner = user?.id === project?.owner_id || user?.role === 'admin'

  async function handleDeleteTask(taskId) {
    if (!confirm('Delete this task?')) return
    try {
      await api.delete(`/tasks/${taskId}`)
      setTasks(prev => prev.filter(t => t.id !== taskId))
    } catch (err) {
      alert(err.message)
    }
  }

  async function handleDeleteProject() {
    if (!confirm('Delete this project and all its tasks? This cannot be undone.')) return
    try {
      await api.delete(`/projects/${id}`)
      navigate('/projects')
    } catch (err) {
      alert(err.message)
    }
  }

  async function handleRemoveMember(userId) {
    if (!confirm('Remove this member?')) return
    try {
      await api.delete(`/projects/${id}/members/${userId}`)
      setMembers(prev => prev.filter(m => m.user_id !== userId))
    } catch (err) {
      alert(err.message)
    }
  }

  function handleTaskSaved(saved, isEdit) {
    if (isEdit) {
      setTasks(prev => prev.map(t => t.id === saved.id ? saved : t))
    } else {
      setTasks(prev => [saved, ...prev])
    }
  }

  if (loading) return (
    <div style={{ display:'flex', justifyContent:'center', padding:'80px' }}>
      <div className="spinner dark" />
    </div>
  )
  if (error) return (
    <div className="page-body">
      <div className="error-msg">{error}</div>
      <button className="btn btn-secondary" onClick={() => navigate('/projects')}>← Back</button>
    </div>
  )

  const tasksByStatus = COLUMNS.reduce((acc, col) => {
    acc[col.key] = tasks.filter(t => t.status === col.key)
    return acc
  }, {})

  const allMembers = [
    owner,
    ...members.map(m => ({ id: m.user_id, name: m.name, email: m.email }))
  ].filter(Boolean)

  return (
    <>
      {taskModal !== null && (
        <TaskModal
          projectId={id}
          members={members}
          owner={owner}
          task={taskModal === 'new' ? null : taskModal}
          onClose={() => setTaskModal(null)}
          onSaved={handleTaskSaved}
        />
      )}
      {memberModal && (
        <AddMemberModal
          projectId={id}
          onClose={() => setMemberModal(false)}
          onAdded={setMembers}
        />
      )}
      {editModal && (
        <EditProjectModal
          project={project}
          onClose={() => setEditModal(false)}
          onSaved={p => setProject(prev => ({ ...prev, ...p }))}
        />
      )}

      <div className="page-header">
        <div>
          <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:6 }}>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/projects')}
              style={{ padding:'4px 8px', fontSize:12 }}>← Projects</button>
            <span className={`badge badge-${project?.status}`}>{project?.status?.replace('_',' ')}</span>
          </div>
          <h1 className="page-title">{project?.name}</h1>
          {project?.description && (
            <p className="section-sub" style={{ marginTop:4 }}>{project.description}</p>
          )}
        </div>
        <div style={{ display:'flex', gap:8, flexShrink:0 }}>
          {isOwner && (
            <>
              <button className="btn btn-secondary btn-sm" onClick={() => setEditModal(true)}>Edit</button>
              <button className="btn btn-danger btn-sm" onClick={handleDeleteProject}>Delete</button>
            </>
          )}
          <button className="btn btn-primary" onClick={() => setTaskModal('new')}>+ Add Task</button>
        </div>
      </div>

      <div className="page-body">
        {/* Stats row */}
        <div style={{ display:'flex', gap:12, marginBottom:24, flexWrap:'wrap' }}>
          <div className="stat-card" style={{ flex:'1', minWidth:100, padding:'14px 18px' }}>
            <div className="stat-label">Total</div>
            <div className="stat-value" style={{ fontSize:24 }}>{tasks.length}</div>
          </div>
          {COLUMNS.map(col => (
            <div key={col.key} className="stat-card" style={{ flex:'1', minWidth:100, padding:'14px 18px' }}>
              <div className="stat-label">{col.label}</div>
              <div className="stat-value" style={{ fontSize:24 }}>{tasksByStatus[col.key].length}</div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="tabs">
          <button className={`tab-btn ${tab==='board' ? 'active':''}`} onClick={() => setTab('board')}>
            🗂 Board
          </button>
          <button className={`tab-btn ${tab==='list' ? 'active':''}`} onClick={() => setTab('list')}>
            📋 List
          </button>
          <button className={`tab-btn ${tab==='members' ? 'active':''}`} onClick={() => setTab('members')}>
            👥 Members ({allMembers.length})
          </button>
        </div>

        {/* Board View */}
        {tab === 'board' && (
          <div className="kanban">
            {COLUMNS.map(col => (
              <div key={col.key} className="kanban-col">
                <div className="kanban-col-header">
                  <span className="kanban-col-title">{col.label}</span>
                  <span className="kanban-count">{tasksByStatus[col.key].length}</span>
                </div>
                <div className="kanban-cards">
                  {tasksByStatus[col.key].length === 0 && (
                    <div style={{ fontSize:12, color:'var(--text-3)', textAlign:'center', padding:'12px 0' }}>
                      No tasks
                    </div>
                  )}
                  {tasksByStatus[col.key].map(task => (
                    <div key={task.id} className="kanban-card">
                      <div className="kanban-card-title">{task.title}</div>
                      <div className="kanban-card-meta">
                        <Badge value={task.priority} />
                        {dueBadge(task.due_date)}
                      </div>
                      {task.assignee_name && (
                        <div style={{ marginTop:8, fontSize:11, color:'var(--text-3)' }}>
                          👤 {task.assignee_name}
                        </div>
                      )}
                      {isOwner && (
                        <div style={{ display:'flex', gap:6, marginTop:10 }}>
                          <button className="btn btn-ghost btn-sm" style={{ fontSize:11, padding:'3px 8px' }}
                            onClick={() => setTaskModal(task)}>Edit</button>
                          <button className="btn btn-danger btn-sm" style={{ fontSize:11, padding:'3px 8px' }}
                            onClick={() => handleDeleteTask(task.id)}>Delete</button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* List View */}
        {tab === 'list' && (
          tasks.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📋</div>
              <div className="empty-title">No tasks yet</div>
              <p style={{ marginBottom:20 }}>Add your first task to get started</p>
              <button className="btn btn-primary" onClick={() => setTaskModal('new')}>+ Add Task</button>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Status</th>
                    <th>Priority</th>
                    <th>Assignee</th>
                    <th>Due Date</th>
                    {isOwner && <th>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {tasks.map(task => (
                    <tr key={task.id}>
                      <td>
                        <div style={{ fontWeight:500 }}>{task.title}</div>
                        {task.description && (
                          <div style={{ fontSize:12, color:'var(--text-3)', marginTop:2 }}>{task.description}</div>
                        )}
                      </td>
                      <td><Badge value={task.status} /></td>
                      <td><Badge value={task.priority} /></td>
                      <td className="text-muted">{task.assignee_name || '—'}</td>
                      <td>{dueBadge(task.due_date)}</td>
                      {isOwner && (
                        <td>
                          <div style={{ display:'flex', gap:6 }}>
                            <button className="btn btn-ghost btn-sm" onClick={() => setTaskModal(task)}>Edit</button>
                            <button className="btn btn-danger btn-sm" onClick={() => handleDeleteTask(task.id)}>Delete</button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}

        {/* Members Tab */}
        {tab === 'members' && (
          <div>
            {isOwner && (
              <div style={{ marginBottom:16 }}>
                <button className="btn btn-primary" onClick={() => setMemberModal(true)}>
                  + Add Member
                </button>
              </div>
            )}
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    {isOwner && <th>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {/* Owner row */}
                  {owner && (
                    <tr>
                      <td>
                        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                          <div className="avatar" style={{ width:28, height:28, fontSize:11 }}>
                            {owner.name?.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2)}
                          </div>
                          <span style={{ fontWeight:500 }}>{owner.name}</span>
                        </div>
                      </td>
                      <td className="text-muted">{owner.email}</td>
                      <td><span className="badge badge-admin">Owner</span></td>
                      {isOwner && <td>—</td>}
                    </tr>
                  )}
                  {/* Other members */}
                  {members.map(m => (
                    <tr key={m.id}>
                      <td>
                        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                          <div className="avatar" style={{ width:28, height:28, fontSize:11 }}>
                            {m.name?.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2)}
                          </div>
                          <span style={{ fontWeight:500 }}>{m.name}</span>
                        </div>
                      </td>
                      <td className="text-muted">{m.email}</td>
                      <td><span className="badge badge-member">{m.role}</span></td>
                      {isOwner && (
                        <td>
                          <button className="btn btn-danger btn-sm"
                            onClick={() => handleRemoveMember(m.user_id)}>Remove</button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </>
  )
}