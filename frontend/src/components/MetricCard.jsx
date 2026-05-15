import StatusBadge from './StatusBadge'

export default function MetricCard({ title, value, unit, status }) {
  return (
    <div className="bg-slate-800 rounded-2xl p-6 shadow-lg border border-slate-700">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-slate-400 text-sm">{title}</h3>
        {status && <StatusBadge status={status} />}
      </div>

      <div className="flex items-end gap-2">
        <span className="text-4xl font-bold">{value}</span>
        <span className="text-slate-400 mb-1">{unit}</span>
      </div>
    </div>
  )
}