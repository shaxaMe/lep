import { useState } from 'react'
import { X, ChevronRight } from 'lucide-react'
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
  in_repair: 'bg-orange-500/20 text-orange-400',
  resolved: 'bg-green-500/20 text-green-400',
}

const statusLabel: Record<DefectStatus, string> = {
  detected: 'Выявлено',
  under_review: 'На проверке',
  in_repair: 'В ремонте',
  resolved: 'Устранено',
}

const typeLabel: Record<string, string> = {
  physical: 'Физический',
  thermal: 'Тепловой',
  corrosion: 'Коррозия',
}

const statusFlow: DefectStatus[] = ['detected', 'under_review', 'in_repair', 'resolved']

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
        className="w-full max-w-lg rounded-2xl border border-slate-700/50"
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
          {/* Badges */}
          <div className="flex flex-wrap gap-2">
            <span className={cn('rounded-full px-3 py-1 text-xs font-medium', severityBadge[defect.severity])}>
              {severityLabel[defect.severity]}
            </span>
            <span className={cn('rounded-full px-3 py-1 text-xs font-medium', statusBadge[defect.status])}>
              {statusLabel[defect.status]}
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

          {/* Status workflow */}
          <div>
            <div className="text-xs text-slate-500 mb-3">Статус (рабочий процесс)</div>
            <div className="flex items-center gap-1">
              {statusFlow.map((s, i) => (
                <div key={s} className="flex items-center">
                  <div
                    className={cn(
                      'rounded-lg px-2 py-1 text-xs font-medium',
                      defect.status === s
                        ? statusBadge[s] + ' ring-1 ring-current'
                        : i < currentIdx
                        ? 'bg-slate-700/30 text-slate-500 line-through'
                        : 'bg-slate-700/30 text-slate-600'
                    )}
                  >
                    {statusLabel[s]}
                  </div>
                  {i < statusFlow.length - 1 && (
                    <ChevronRight size={12} className="text-slate-600 mx-0.5 flex-shrink-0" />
                  )}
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
                Перевести в: {statusLabel[nextStatus]}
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
          <option value="detected">Выявлено</option>
          <option value="under_review">На проверке</option>
          <option value="in_repair">В ремонте</option>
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
                  <td className="px-4 py-3 text-slate-300 max-w-[200px] truncate">
                    {defect.line_name}
                  </td>
                  <td className="px-4 py-3 text-slate-400">{typeLabel[defect.type]}</td>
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
