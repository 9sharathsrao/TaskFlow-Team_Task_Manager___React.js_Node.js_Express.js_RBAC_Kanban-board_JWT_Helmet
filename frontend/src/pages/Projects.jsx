import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/client'

function Modal({ onClose, onCreated }) {
  const [form, setForm] = useState({ name: '', description: '', due_date: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const proj = await api.post('/projects', form)
      onCreated(proj)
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
          <span className="modal-title">New Project</span>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          {error && <div className="error-msg">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Project Name *</label>
              <input className="form-input" placeholder="e.g. Website Redesign"
                value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-input" placeholder="What is this project about?"
                value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Due Date</label>
              <input className="form-input" type="date"
                value={form.due_date} onChange={e => setForm({ ...form, due_date: e.target.value })} />
            </div>
            <div style={{ display:'flex', gap:8, justifyContent:'flex-end', marginTop:8 }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? <span className="spinner" /> : 'Create Project'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

export default function Projects() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading]   = useState(true)
  const [showModal, setShowModal] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    api.get('/projects').then(setProjects).finally(() => setLoading(false))
  }, [])

  function getProgress(p) {
    if (!p.taskCount) return 0
    return Math.round((p.completedTasks / p.taskCount) * 100)
  }

  function statusColor(s) {
    if (s === 'active') return 'var(--green)'
    if (s === 'on_hold') return 'var(--yellow)'
    return 'var(--text-3)'
  }

  if (loading) return (
    <div style={{ display:'flex', justifyContent:'center', padding:'80px' }}>
      <div className="spinner dark" />
    </div>
  )

  return (
    <>
      {showModal && (
        <Modal onClose={() => setShowModal(false)}
          onCreated={p => setProjects(prev => [{ ...p, taskCount:0, completedTasks:0, memberCount:1 }, ...prev])} />
      )}

      <div className="page-header">
        <div>
          <h1 className="page-title">Projects</h1>
          <p className="section-sub">{projects.length} project{projects.length !== 1 ? 's' : ''}</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          + New Project
        </button>
      </div>

      <div className="page-body">
        {!projects.length ? (
          <div className="empty-state">
            <div className="empty-icon">📁</div>
            <div className="empty-title">No projects yet</div>
            <p style={{ marginBottom:20 }}>Create your first project to get started</p>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New Project</button>
          </div>
        ) : (
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(300px, 1fr))', gap:16 }}>
            {projects.map(p => (
              <div key={p.id} className="card" style={{ cursor:'pointer' }}
                onClick={() => navigate(`/projects/${p.id}`)}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:12 }}>
                  <h3 style={{ fontFamily:'var(--font-display)', fontSize:16, fontWeight:700, flex:1, marginRight:8 }}>
                    {p.name}
                  </h3>
                  <span className={`badge badge-${p.status}`}>{p.status?.replace('_', ' ')}</span>
                </div>

                {p.description && (
                  <p style={{ fontSize:13, color:'var(--text-3)', marginBottom:14, lineHeight:1.5 }}
                    className="truncate">{p.description}</p>
                )}

                <div style={{ marginBottom:14 }}>
                  <div style={{ display:'flex', justifyContent:'space-between', marginBottom:6 }}>
                    <span style={{ fontSize:12, color:'var(--text-3)' }}>Progress</span>
                    <span style={{ fontSize:12, color:'var(--text-2)', fontWeight:600 }}>
                      {p.completedTasks}/{p.taskCount} tasks
                    </span>
                  </div>
                  <div className="progress-wrap">
                    <div className="progress-bar" style={{ width: getProgress(p) + '%' }} />
                  </div>
                </div>

                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                  <span style={{ fontSize:12, color:'var(--text-3)' }}>
                    👥 {p.memberCount} member{p.memberCount !== 1 ? 's' : ''}
                  </span>
                  {p.due_date && (
                    <span style={{ fontSize:12, color:'var(--text-3)' }}>📅 {p.due_date}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  )
}