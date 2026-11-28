import React from 'react'
import { parseServerDate } from '../api'

const STATUS_DOT = {
  'Not Started': 'bg-asr-sub',
  'In Progress': 'bg-asr-brand',
  'Under Review': 'bg-asr-warn',
  'Approved': 'bg-asr-accent',
}

export default function GateCard({ gate, ownerName, onClick }) {
  const dueLabel = gate.due_date
    ? parseServerDate(gate.due_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
    : null

  return (
    <button
      onClick={onClick}
      className={`w-full text-left bg-asr-panel border rounded-lg p-3.5 hover:border-asr-brand/60 transition group ${
        gate.is_overdue ? 'border-asr-danger/60' : 'border-asr-line'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-asr-text leading-snug group-hover:text-white">{gate.title}</p>
        <span className={`shrink-0 mt-1 w-2 h-2 rounded-full ${STATUS_DOT[gate.status]}`} />
      </div>

      <div className="mt-3 flex items-center justify-between text-xs font-mono text-asr-sub">
        <span>{ownerName || 'Unassigned'}</span>
        {dueLabel && (
          <span className={gate.is_overdue ? 'text-asr-danger' : ''}>
            {gate.is_overdue ? 'OVERDUE · ' : 'due '}{dueLabel}
          </span>
        )}
      </div>

      {gate.evidence?.length > 0 && (
        <div className="mt-2 text-xs text-asr-sub flex items-center gap-1">
          <span>📎</span>
          <span>{gate.evidence.length} evidence file{gate.evidence.length > 1 ? 's' : ''}</span>
        </div>
      )}
    </button>
  )
}
