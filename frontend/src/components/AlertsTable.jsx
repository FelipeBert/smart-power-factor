export default function AlertsTable({ alerts }) {
  return (
    <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700">
      <h2 className="text-xl font-bold mb-4">Alertas</h2>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="text-left text-slate-400 border-b border-slate-700">
              <th className="pb-3">Severidade</th>
              <th className="pb-3">Mensagem</th>
              <th className="pb-3">Timestamp</th>
            </tr>
          </thead>

          <tbody>
            {alerts.map((alert) => (
              <tr key={alert.id} className="border-b border-slate-700">
                <td className="py-3">
                  <span className={`px-3 py-1 rounded-full text-black font-bold ${
                    alert.severidade === 'critico'
                      ? 'bg-red-500'
                      : 'bg-yellow-500'
                  }`}>
                    {alert.severidade}
                  </span>
                </td>

                <td className="py-3">{alert.mensagem}</td>

                <td className="py-3 text-slate-400">
                  {new Date(alert.timestamp).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}