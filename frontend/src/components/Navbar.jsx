import { Zap } from 'lucide-react'

export default function Navbar() {
  return (
    <div className="bg-slate-900 border-b border-slate-700 px-8 py-4 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <Zap className="text-yellow-400" />
        <h1 className="text-2xl font-bold">Smart Power Factor</h1>
      </div>

      <div className="text-slate-400 text-sm">
        Monitoramento Inteligente IoT
      </div>
    </div>
  )
}