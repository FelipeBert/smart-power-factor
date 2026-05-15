export default function StatusBadge({ status }) {
  const colors = {
    ok: 'bg-green-500',
    warn: 'bg-yellow-500',
    critico: 'bg-red-500',
  }

  return (
    <div className={`px-3 py-1 rounded-full text-sm font-bold text-black ${colors[status]}`}>
      {status.toUpperCase()}
    </div>
  )
}