import { useState } from 'react'
import { X, ChevronRight, AlertTriangle, UserCheck, RotateCcw } from 'lucide-react'
import { defects, type Defect } from '@/data/mockData'
import { cn } from '@/utils/cn'

type DefectStatus = Defect['status']
type DefectSeverity = Defect['severity']

const severityBadge: Record<DefectSeverity, string> = {
  critical: 'bg-red-500/20 text-red-400 border border-red-500/30',
  warning: 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30',
  info: 'bg-blue-500/20 text-blue-400 border border-blue-500/30',
}

const severityLabel: Record<DefectSeverity, string> = {
  critical: 'Критический',
  warning: 'Предупреждение',
  info: 'Информация',
}

const statusBadge: Record<DefectStatus, string> = {
  detected: 'bg-red-500/20 text-red-400',
  under_review: 'bg-yellow-500/20 text-yellow-400',
  task_assigned: 'bg-purple-500/20 text-purple-400',
  in_repair: 'bg-orange-500/20 text-orange-400',
  re_inspection: 'bg-cyan-500/20 text-cyan-400',
  resolved: 'bg-green-500/20 text-green-400',
}

const statusLabel: Record<DefectStatus, string> = {
  detected: 'Обнаружено',
  under_review: 'На проверке',
  task_assigned: 'Назначена задача',
  in_repair: 'Устранение',
  re_inspection: 'Повт. обследование',
  resolved: 'Устранено',
}

const statusLabelFull: Record<DefectStatus, string> = {
  detected: 'Обнаружено',
  under_review: 'На проверке',
  task_assigned: 'Назначена задача',
  in_repair: 'Устранение',
  re_inspection: 'Повторное обследование',
  resolved: 'Устранено',
}

const typeLabel: Record<string, string> = {
  physical: 'Физический',
  thermal: 'Тепловой',
  corrosion: 'Коррозия',
}

const statusFlow: DefectStatus[] = ['detected', 'under_review', 'task_assigned', 'in_repair', 're_inspection', 'resolved']

function DefectModal({
  defect,
  onClose,
  onStatusChange,
}: {
  defect: Defect
  onClose: () => void
  onStatusChange: (id: string, status: DefectStatus) => void
}) {
  const currentIdx = statusFlow.indexOf(defect.status)
  const nextStatus = currentIdx < statusFlow.length - 1 ? statusFlow[currentIdx + 1] : null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-700/50 max-h-[90vh] overflow-y-auto"
        style={{ backgroundColor: 'var(--bg-secondary)' }}
      >
        <div className="flex items-start justify-between p-6 border-b border-slate-700/50">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs text-slate-500 font-mono">{defect.id.toUpperCase()}</span>
            </div>
            <h2 className="text-lg font-bold text-slate-100">Дефект на опоре №{defect.tower_number}</h2>
            <div className="text-sm text-slate-400 mt-0.5">{defect.line_name}</div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-200 p-1">
            <X size={22} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Potential defect banner */}
          {defect.isPotential && (
            <div className="flex items-start gap-3 bg-amber-500/10 border border-amber-500/30 rounded-xl p-3">
              <AlertTriangle size={16} className="text-amber-400 mt-0.5 flex-shrink-0" />
              <div>
                <div className="text-xs font-semibold text-amber-400">
                  Потенциальный дефект — требуется проверка специалиста
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  Выявлен системой анализа снимков DJI Matrice 4T. Требует подтверждения сертифицированным специалистом.
                </div>
              </div>
            </div>
          )}

          {/* Badges */}
          <div className="flex flex-wrap gap-2">
            <span className={cn('rounded-full px-3 py-1 text-xs font-medium', severityBadge[defect.severity])}>
              {severityLabel[defect.severity]}
            </span>
            <span className={cn('rounded-full px-3 py-1 text-xs font-medium', statusBadge[defect.status])}>
              {statusLabelFull[defect.status]}
            </span>
            <span className="rounded-full px-3 py-1 text-xs font-medium bg-slate-700 text-slate-300">
              {typeLabel[defect.type]}
            </span>
          </div>

          {/* Description */}
          <div className="bg-slate-800/60 rounded-xl p-4">
            <div className="text-xs text-slate-500 mb-1">Описание</div>
            <div className="text-sm text-slate-200">{defect.description}</div>
          </div>

          {/* RGB + Thermogram side-by-side for thermal defects */}
          {defect.type === 'thermal' && (
            <div>
              <div className="text-xs text-slate-500 mb-2">Визуальное сравнение</div>
              <div className="grid grid-cols-2 gap-3">
                {/* RGB panel */}
                <div className="relative rounded-xl overflow-hidden border border-slate-700/50" style={{ height: 140 }}>
                  <div
                    className="absolute inset-0"
                    style={{ background: 'linear-gradient(135deg, #1a2744 0%, #0f172a 30%, #162032 60%, #1e3a5f 100%)' }}
                  />
                  <svg className="absolute inset-0 w-full h-full opacity-40">
                    <line x1="0" y1="55" x2="100%" y2="62" stroke="#94a3b8" strokeWidth="1.5" />
                    <line x1="0" y1="70" x2="100%" y2="77" stroke="#94a3b8" strokeWidth="1.5" />
                    <line x1="40%" y1="0" x2="40%" y2="100%" stroke="#64748b" strokeWidth="3" />
                    <line x1="20%" y1="22" x2="60%" y2="22" stroke="#64748b" strokeWidth="2" />
                  </svg>
                  <div className="absolute top-2 left-2 bg-black/50 rounded px-1.5 py-0.5 text-xs text-slate-300">RGB</div>
                  <div className="absolute bottom-2 left-2 text-xs text-slate-500">
                    {new Date(defect.detected_at).toLocaleDateString('ru-RU')}
                  </div>
                </div>
                {/* Thermogram panel */}
                <div className="relative rounded-xl overflow-hidden border border-orange-500/30" style={{ height: 140 }}>
                  <div
                    className="absolute inset-0"
                    style={{ background: 'linear-gradient(135deg, #1a0a2e 0%, #0d2b4a 25%, #0a4a2a 50%, #3a4a0a 70%, #4a2a0a 85%, #5a1010 100%)' }}
                  />
                  <div
                    className="absolute inset-0 opacity-70"
                    style={{ background: 'radial-gradient(ellipse at 55% 45%, #ef4444 0%, #f59e0b 25%, #10b981 50%, #3b82f6 75%, #1e1b4b 100%)' }}
                  />
                  <div className="absolute top-2 left-2 bg-black/50 rounded px-1.5 py-0.5 text-xs text-orange-300">ТЕРМОГРАММА</div>
                  <div
                    className="absolute right-3 top-3 bottom-3 w-2.5 rounded overflow-hidden"
                    style={{ background: 'linear-gradient(to bottom, #ef4444, #f59e0b, #10b981, #3b82f6)' }}
                  />
                </div>
              </div>
              <div className="mt-1.5 text-xs text-amber-400/80 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-1.5">
                Температурная аномалия — требуется техническая проверка специалистом
              </div>
            </div>
          )}

          {/* Details grid */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-slate-800/60 rounded-xl p-3">
              <div className="text-xs text-slate-500">Обнаружено</div>
              <div className="text-sm text-slate-200 font-medium mt-0.5">
                {new Date(defect.detected_at).toLocaleDateString('ru-RU')}
              </div>
            </div>
            <div className="bg-slate-800/60 rounded-xl p-3">
              <div className="text-xs text-slate-500">Координаты</div>
              <div className="text-sm text-slate-200 font-medium mt-0.5">
                {defect.lat.toFixed(4)}°N {defect.lng.toFixed(4)}°E
              </div>
            </div>
          </div>

          {/* Task assignee */}
          {defect.task_assignee && (
            <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl p-3 flex items-center gap-3">
              <UserCheck size={16} className="text-purple-400 flex-shrink-0" />
              <div>
                <div className="text-xs text-slate-500">Назначено специалисту</div>
                <div className="text-sm text-slate-200 font-medium mt-0.5">{defect.task_assignee}</div>
              </div>
            </div>
          )}

          {/* Re-inspection date */}
          {defect.re_inspection_date && (
            <div className="bg-cyan-500/10 border border-cyan-500/20 rounded-xl p-3 flex items-center gap-3">
              <RotateCcw size={16} className="text-cyan-400 flex-shrink-0" />
              <div>
                <div className="text-xs text-cyan-400">Дата повторного обследования</div>
                <div className="text-sm text-slate-200 font-medium mt-0.5">{defect.re_inspection_date}</div>
              </div>
            </div>
          )}

          {/* Status workflow — 6 steps in 3×2 grid */}
          <div>
            <div className="text-xs text-slate-500 mb-3">Статус (рабочий процесс)</div>
            <div className="grid grid-cols-3 gap-1.5">
              {statusFlow.map((s, i) => (
                <div
                  key={s}
                  className={cn(
                    'rounded-lg px-2 py-1.5 text-xs font-medium text-center',
                    defect.status === s
                      ? statusBadge[s] + ' ring-1 ring-current'
                      : i < currentIdx
                      ? 'bg-slate-700/30 text-slate-500 opacity-60'
                      : 'bg-slate-700/30 text-slate-600'
                  )}
                >
                  <span className="opacity-60 mr-0.5">{i + 1}.</span> {statusLabel[s]}
                </div>
              ))}
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-3 pt-2">
            {nextStatus && defect.status !== 'resolved' && (
              <button
                onClick={() => onStatusChange(defect.id, nextStatus)}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 py-2 text-sm font-medium transition-colors"
              >
                Перевести: {statusLabelFull[nextStatus]}
              </button>
            )}
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-700 text-slate-400 hover:text-slate-200 text-sm transition-colors"
            >
              Закрыть
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function DefectsPage() {
  const [filterSeverity, setFilterSeverity] = useState<string>('all')
  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [filterLine, setFilterLine] = useState<string>('all')
  const [selected, setSelected] = useState<Defect | null>(null)
  const [defectList, setDefectList] = useState<Defect[]>(defects)

  const handleStatusChange = (id: string, newStatus: DefectStatus) => {
    setDefectList((prev) =>
      prev.map((d) => (d.id === id ? { ...d, status: newStatus } : d))
    )
    if (selected?.id === id) {
      setSelected((prev) => (prev ? { ...prev, status: newStatus } : null))
    }
  }

  const filtered = defectList.filter((d) => {
    if (filterSeverity !== 'all' && d.severity !== filterSeverity) return false
    if (filterStatus !== 'all' && d.status !== filterStatus) return false
    if (filterLine !== 'all' && d.line_name !== filterLine) return false
    return true
  })

  const uniqueLines = [...new Set(defects.map((d) => d.line_name))]

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-100">Дефекты</h1>
        <p className="text-slate-400 mt-1 text-sm">
          Управление и отслеживание дефектов линий электропередачи
        </p>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap gap-3 mb-6">
        <select
          value={filterSeverity}
          onChange={(e) => setFilterSeverity(e.target.value)}
          className="bg-slate-800 border border-slate-700 text-slate-200 text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
        >
          <option value="all">Все критичности</option>
          <option value="critical">Критический</option>
          <option value="warning">Предупреждение</option>
          <option value="info">Информация</option>
        </select>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="bg-slate-800 border border-slate-700 text-slate-200 text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
        >
          <option value="all">Все статусы</option>
          <option value="detected">Обнаружено</option>
          <option value="under_review">На проверке</option>
          <option value="task_assigned">Назначена задача</option>
          <option value="in_repair">Устранение</option>
          <option value="re_inspection">Повторное обследование</option>
          <option value="resolved">Устранено</option>
        </select>

        <select
          value={filterLine}
          onChange={(e) => setFilterLine(e.target.value)}
          className="bg-slate-800 border border-slate-700 text-slate-200 text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
        >
          <option value="all">Все линии</option>
          {uniqueLines.map((l) => (
            <option key={l} value={l}>{l}</option>
          ))}
        </select>

        <div className="ml-auto text-sm text-slate-400 self-center">
          Найдено: {filtered.length}
        </div>
      </div>

      {/* Table */}
      <div className="bg-slate-800 border border-slate-700/50 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-700/50">
                {['ID', 'Опора', 'Линия', 'Тип', 'Критичность', 'Статус', 'Дата', ''].map((h) => (
                  <th
                    key={h}
                    className="text-left px-4 py-3 text-xs text-slate-400 uppercase tracking-wider font-medium"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((defect) => (
                <tr
                  key={defect.id}
                  onClick={() => setSelected(defect)}
                  className="border-b border-slate-700/30 last:border-0 hover:bg-slate-700/20 cursor-pointer transition-colors"
                >
                  <td className="px-4 py-3 text-xs text-slate-500 font-mono">
                    {defect.id.toUpperCase()}
                  </td>
                  <td className="px-4 py-3 text-slate-200">№{defect.tower_number}</td>
                  <td className="px-4 py-3 text-slate-300 max-w-[180px] truncate">
                    {defect.line_name}
                  </td>
                  <td className="px-4 py-3 text-slate-400">
                    <div className="flex items-center gap-1.5">
                      {typeLabel[defect.type]}
                      {defect.isPotential && (
                        <span className="bg-amber-500/20 text-amber-400 text-xs rounded px-1 py-0.5 leading-none">AI</span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', severityBadge[defect.severity])}>
                      {severityLabel[defect.severity]}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', statusBadge[defect.status])}>
                      {statusLabel[defect.status]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-400 text-xs">
                    {new Date(defect.detected_at).toLocaleDateString('ru-RU')}
                  </td>
                  <td className="px-4 py-3">
                    <ChevronRight size={16} className="text-slate-600" />
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                    Дефекты не найдены
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <DefectModal
          defect={selected}
          onClose={() => setSelected(null)}
          onStatusChange={handleStatusChange}
        />
      )}
    </div>
  )
}
