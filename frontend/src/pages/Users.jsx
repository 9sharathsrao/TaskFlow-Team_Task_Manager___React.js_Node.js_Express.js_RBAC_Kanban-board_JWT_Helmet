import { useState, useEffect } from 'react'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'

export default function Users() {
  const [users, setUsers]   = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError]   = useState('')
  const { user } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (user?.role !== 'admin') { navigate('/dashboard'); return }
    api.get('/users').then(setUsers).catch(e => setError(e.message)).finally(() => setLoading(false))
  }, [])

  function initials(name='') {
    return name.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2)
  }

  if (loading) return (
    <div style={{ display:'flex', justifyContent:'center', padding:'80px' }}>
      <div className="spinner dark" />
    </div>
  )

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Users</h1>
          <p className="section-sub">{users.length} registered user{users.length !== 1 ? 's':''}</p>
        </div>
      </div>

      <div className="page-body">
        {error && <div className="error-msg">{error}</div>}

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>User</th>
                <th>Email</th>
                <th>Role</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id}>
                  <td>
                    <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                      <div className="avatar" style={{ width:32, height:32, fontSize:12,
                        background: u.role==='admin' ? 'var(--purple)' : 'var(--accent)' }}>
                        {initials(u.name)}
                      </div>
                      <span style={{ fontWeight:500 }}>{u.name}</span>
                      {u.id === user?.id && (
                        <span style={{ fontSize:11, color:'var(--text-3)' }}>(you)</span>
                      )}
                    </div>
                  </td>
                  <td className="text-muted">{u.email}</td>
                  <td>
                    <span className={`badge badge-${u.role}`}>{u.role}</span>
                  </td>
                  <td className="text-muted" style={{ fontSize:12 }}>
                    {new Date(u.created_at).toLocaleDateString('en-US', {
                      year:'numeric', month:'short', day:'numeric'
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}