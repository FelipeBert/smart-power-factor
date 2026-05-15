import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts'

export default function FPChart({ data }) {
  return (
    <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700 h-[400px]">
      <h2 className="text-xl font-bold mb-4">Fator de Potência</h2>

      <ResponsiveContainer width="100%" height="90%">
        <LineChart data={data}>
          <XAxis
            dataKey="timestamp"
            tickFormatter={(value) => new Date(value).toLocaleTimeString()}
          />

          <YAxis domain={[0, 1]} />

          <Tooltip />

          <ReferenceLine y={0.92} stroke="red" />

          <Line
            type="monotone"
            dataKey="fator_potencia"
            stroke="#22c55e"
            strokeWidth={3}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}