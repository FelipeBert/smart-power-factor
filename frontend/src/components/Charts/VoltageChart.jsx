import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'

export default function VoltageChart({ data }) {
  return (
    <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700 h-[400px]">
      <h2 className="text-xl font-bold mb-4">Tensão</h2>

      <ResponsiveContainer width="100%" height="90%">
        <LineChart data={data}>
          <XAxis
            dataKey="timestamp"
            tickFormatter={(value) => new Date(value).toLocaleTimeString()}
          />

          <YAxis />
          <Tooltip />

          <Line
            type="monotone"
            dataKey="tensao_v"
            stroke="#3b82f6"
            strokeWidth={3}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}