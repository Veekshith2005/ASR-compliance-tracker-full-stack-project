import React, { useEffect, useState, useCallback } from 'react'
import { api } from '../api'
import { useAuth } from '../context/AuthContext.jsx'
import CategoryColumn from '../components/CategoryColumn.jsx'
import GateModal from '../components/GateModal.jsx'

const CATEGORIES = ['Braking', 'Sensors', 'Electrical', 'Software', 'Mechanical']

export default function Dashboard() {
  const { user, logout } = useAuth()
  const [gates, setGates] = useState([])
  const [users, setUsers] = useState([])
  const [summary, setSummary] = useState(null)
  const [selectedGate, setSelectedGate] = useState(null)
  const [showNewGate, setShowNewGate] = useState(false)

  const refresh = useCallback(async () => {
    const [g, u, s] = await Promise.all([api.listGates(), api.listUsers(), api.dashboardSummary()])
    setGates(g)
    setUsers(u)
    setSummary(s)
    if (selectedGate) {
      const fresh = g.find((x) => x.id === selectedGate.id)
      if (fresh) setSelectedGate(fresh)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => { refresh() }, [refresh])

  const userMap = Object.fromEntries(users.map((u) => [u.id, u]))
  const overdueGates = gates.filter((g) => g.is_overdue)

  return (
    <div className="min-h-screen bg-asr-bg">
      <header className="border-b border-asr-line px-6 py-4 flex items-center justify-between sticky top-0 bg-asr-bg/95 backdrop-blur z-10">
        <div className="flex items-center gap-3">
          <span className="w-2.5 h-2.5 rounded-full bg-asr-accent"></span>
          <div>
            <h1 className="font-display font-semibold text-asr-text leading-none">ASR Compliance Tracker</h1>
            <p className="text-xs text-asr-sub mt-0.5">Formula Bharat scrutineering readiness</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-xs font-mono text-asr-sub">{user?.name} · {user?.role}</span>
          <button onClick={() => setShowNewGate(true)} className="text-xs bg-asr-brand hover:bg-asr-brand/90 text-white px-3 py-1.5 rounded-lg font-medium">
            + New gate
          </button>
          <button onClick={logout} className="text-xs text-asr-sub hover:text-asr-text">Sign out</button>
        </div>
      </header>

      <main className="p-6 max-w-[1400px] mx-auto">
        {summary && (
          <div className="mb-6 bg-asr-panel border border-asr-line rounded-xl p-5">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-mono uppercase tracking-wide text-asr-sub">Overall readiness</p>
              <p className="font-display font-semibold text-2xl text-asr-text">{summary.overall_readiness_pct}%</p>
            </div>
            <div className="h-2.5 bg-asr-line rounded-full overflow-hidden mb-1">
              <div
                className="h-full bg-asr-accent transition-all"
                style={{ width: `${summary.overall_readiness_pct}%` }}
              />
            </div>
            <p className="text-xs text-asr-sub">{summary.approved_gates} of {summary.total_gates} gates approved</p>
          </div>
        )}

        {overdueGates.length > 0 && (
          <div className="mb-6 bg-asr-danger/10 border border-asr-danger/40 rounded-xl px-4 py-3 flex items-center gap-2">
            <span className="text-asr-danger">⚠</span>
            <p className="text-sm text-asr-danger">
              {overdueGates.length} gate{overdueGates.length > 1 ? 's are' : ' is'} overdue: {overdueGates.map((g) => g.title).join(', ')}
            </p>
          </div>
        )}

        <div className="flex gap-5 overflow-x-auto pb-4">
          {CATEGORIES.map((cat) => (
            <CategoryColumn
              key={cat}
              category={cat}
              gates={gates.filter((g) => g.category === cat)}
              userMap={userMap}
              onSelectGate={setSelectedGate}
            />
          ))}
        </div>
      </main>

      {selectedGate && (
        <GateModal
          gate={selectedGate}
          users={users}
          onClose={() => setSelectedGate(null)}
          onUpdated={refresh}
        />
      )}

      {showNewGate && (
        <NewGateModal
          users={users}
          onClose={() => setShowNewGate(false)}
          onCreated={() => { setShowNewGate(false); refresh() }}
        />
      )}
    </div>
  )
}

function NewGateModal({ users, onClose, onCreated }) {
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState(CATEGORIES[0])
  const [description, setDescription] = useState('')
  const [assignedTo, setAssignedTo] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    try {
      await api.createGate({
        title,
        category,
        description: description || null,
        assigned_to: assignedTo || null,
        due_date: dueDate ? new Date(dueDate).toISOString() : null,
      })
      onCreated()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        className="bg-asr-panel border border-asr-line rounded-xl w-full max-w-md p-5 space-y-4"
      >
        <h2 className="font-display font-semibold text-lg text-asr-text">New compliance gate</h2>

        <div>
          <label className="block text-xs font-mono uppercase tracking-wide text-asr-sub mb-1.5">Title</label>
          <input required value={title} onChange={(e) => setTitle(e.target.value)}
            className="w-full bg-asr-bg border border-asr-line rounded-lg px-3 py-2 text-sm text-asr-text outline-none focus:border-asr-brand" />
        </div>

        <div>
          <label className="block text-xs font-mono uppercase tracking-wide text-asr-sub mb-1.5">Category</label>
          <select value={category} onChange={(e) => setCategory(e.target.value)}
            className="w-full bg-asr-bg border border-asr-line rounded-lg px-3 py-2 text-sm text-asr-text outline-none focus:border-asr-brand">
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-xs font-mono uppercase tracking-wide text-asr-sub mb-1.5">Description</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2}
            className="w-full bg-asr-bg border border-asr-line rounded-lg px-3 py-2 text-sm text-asr-text outline-none focus:border-asr-brand" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-mono uppercase tracking-wide text-asr-sub mb-1.5">Owner</label>
            <select value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)}
              className="w-full bg-asr-bg border border-asr-line rounded-lg px-3 py-2 text-sm text-asr-text outline-none focus:border-asr-brand">
              <option value="">Unassigned</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-mono uppercase tracking-wide text-asr-sub mb-1.5">Due date</label>
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)}
              className="w-full bg-asr-bg border border-asr-line rounded-lg px-3 py-2 text-sm text-asr-text outline-none focus:border-asr-brand" />
          </div>
        </div>

        {error && <p className="text-sm text-asr-danger">{error}</p>}

        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="text-sm text-asr-sub hover:text-asr-text px-3 py-2">Cancel</button>
          <button type="submit" className="text-sm bg-asr-brand hover:bg-asr-brand/90 text-white px-4 py-2 rounded-lg font-medium">Create gate</button>
        </div>
      </form>
    </div>
  )
}
