import React from 'react'
import GateCard from './GateCard.jsx'

export default function CategoryColumn({ category, gates, userMap, onSelectGate }) {
  const total = gates.length
  const approved = gates.filter((g) => g.status === 'Approved').length
  const pct = total ? Math.round((approved / total) * 100) : 0

  return (
    <div className="flex-1 min-w-[240px]">
      <div className="mb-3">
        <div className="flex items-center justify-between mb-1.5">
          <h3 className="font-display font-semibold text-sm text-asr-text">{category}</h3>
          <span className="font-mono text-xs text-asr-sub">{approved}/{total}</span>
        </div>
        <div className="h-1.5 bg-asr-line rounded-full overflow-hidden">
          <div
            className="h-full bg-asr-accent transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <div className="space-y-2.5">
        {gates.map((gate) => (
          <GateCard
            key={gate.id}
            gate={gate}
            ownerName={userMap[gate.assigned_to]?.name}
            onClick={() => onSelectGate(gate)}
          />
        ))}
        {total === 0 && (
          <p className="text-xs text-asr-sub italic px-1">No gates in this category yet.</p>
        )}
      </div>
    </div>
  )
}
