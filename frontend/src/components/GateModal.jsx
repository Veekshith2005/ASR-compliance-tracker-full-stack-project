import React, { useEffect, useState } from 'react'
import { api, parseServerDate } from '../api'
import { useAuth } from '../context/AuthContext.jsx'

const STATUSES = ['Not Started', 'In Progress', 'Under Review', 'Approved']

export default function GateModal({ gate, users, onClose, onUpdated }) {
  const { isLead, user } = useAuth()
  const [current, setCurrent] = useState(gate)
  const [log, setLog] = useState([])
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    setCurrent(gate)
    api.auditLog(gate.id).then(setLog).catch(() => {})
  }, [gate])

  async function handleStatusChange(newStatus) {
    setError('')
    try {
      if (newStatus === 'Approved') {
        const updated = await api.approveGate(current.id)
        setCurrent(updated)
      } else {
        const updated = await api.updateGate(current.id, { status: newStatus })
        setCurrent(updated)
      }
      const freshLog = await api.auditLog(current.id)
      setLog(freshLog)
      onUpdated()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleAssign(userId) {
    const updated = await api.updateGate(current.id, { assigned_to: userId || null })
    setCurrent(updated)
    onUpdated()
  }

  async function handleUpload(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setError('')
    try {
      await api.uploadEvidence(current.id, file)
      const updated = await api.updateGate(current.id, {}) // no-op patch to refresh evidence via list re-fetch instead
      // simplest: re-fetch gate list is handled by parent via onUpdated; refresh local evidence list manually
      const freshLog = await api.auditLog(current.id)
      setLog(freshLog)
      onUpdated(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div
        className="bg-asr-panel border border-asr-line rounded-xl w-full max-w-lg max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 border-b border-asr-line flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-mono uppercase tracking-wide text-asr-sub mb-1">{current.category}</p>
            <h2 className="font-display font-semibold text-lg text-asr-text">{current.title}</h2>
          </div>
          <button onClick={onClose} className="text-asr-sub hover:text-asr-text text-xl leading-none">×</button>
        </div>

        <div className="p-5 space-y-5">
          {current.description && (
            <p className="text-sm text-asr-sub leading-relaxed">{current.description}</p>
          )}

          {error && <p className="text-sm text-asr-danger">{error}</p>}

          <div>
            <label className="block text-xs font-mono uppercase tracking-wide text-asr-sub mb-2">Status</label>
            <div className="flex flex-wrap gap-2">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  onClick={() => handleStatusChange(s)}
                  disabled={s === 'Approved' && !isLead}
                  title={s === 'Approved' && !isLead ? 'Only the ASR lead can approve' : ''}
                  className={`text-xs px-3 py-1.5 rounded-full border transition ${
                    current.status === s
                      ? 'bg-asr-brand border-asr-brand text-white'
                      : 'border-asr-line text-asr-sub hover:text-asr-text hover:border-asr-sub disabled:opacity-40 disabled:cursor-not-allowed'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
            {current.status === 'Approved' && (
              <p className="text-xs text-asr-accent mt-2 font-mono">
                ✓ Approved{current.approved_at ? ` on ${parseServerDate(current.approved_at).toLocaleString()}` : ''}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-wide text-asr-sub mb-2">Owner</label>
            <select
              value={current.assigned_to || ''}
              onChange={(e) => handleAssign(e.target.value)}
              className="w-full bg-asr-bg border border-asr-line rounded-lg px-3 py-2 text-sm text-asr-text outline-none focus:border-asr-brand"
            >
              <option value="">Unassigned</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>{u.name} ({u.subsystem || 'no subsystem'})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-wide text-asr-sub mb-2">Evidence</label>
            <div className="space-y-1.5 mb-2">
              {current.evidence?.length === 0 && (
                <p className="text-xs text-asr-sub italic">No evidence uploaded yet.</p>
              )}
              {current.evidence?.map((ev) => (
                <a
                  key={ev.id}
                  href={ev.file_url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 text-sm text-asr-brand hover:underline"
                >
                  📎 {ev.original_filename}
                </a>
              ))}
            </div>
            <label className="inline-block text-xs bg-asr-bg border border-asr-line hover:border-asr-brand rounded-lg px-3 py-2 cursor-pointer text-asr-sub hover:text-asr-text transition">
              {uploading ? 'Uploading…' : '+ Upload photo / doc'}
              <input type="file" className="hidden" onChange={handleUpload} disabled={uploading} />
            </label>
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-wide text-asr-sub mb-2">Audit trail</label>
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {log.length === 0 && <p className="text-xs text-asr-sub italic">No activity yet.</p>}
              {log.map((entry) => (
                <div key={entry.id} className="text-xs font-mono flex items-start gap-2">
                  <span className="text-asr-sub shrink-0">{parseServerDate(entry.timestamp).toLocaleString()}</span>
                  <span className="text-asr-text">{entry.action}{entry.detail ? `: ${entry.detail}` : ''}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
