import { useState } from 'react'
import { X, Camera, Thermometer, AlertTriangle, User, Calendar, Plane, Wind, ChevronRight } from 'lucide-react'
import { inspections, defects, type Inspection } from '@/data/mockData'
import { cn } from '@/utils/cn'

const typeBadge: Record<string, string> = {
  rgb: 'bg-blue-500/20 text-blue-400 border border-blue-500/30',
  thermal: 'bg-orange-500/20 text-orange-400 border border-orange-500/30',
  full: 'bg-purple-500/20 text-purple-400 border border-purple-500/30',
  post_weather: 'bg-amber-500/20 text-amber-400 border border-amber-500/30',
}

const typeLabel: Record<string, string> = {
  rgb: 'RGB',
  thermal: 'Тепловой',
  full: 'Полный',
  post_weather: 'После непогоды',
}

const statusBadge: Record<string, string> = {
  completed: 'bg-green-500/20 text-green-400 border border-green-500/30',
  in_progress: 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30',
  planned: 'bg-slate-500/20 text-slate-400 border border-slate-500/30',
}

const statusLabel: Record<string, string> = {
  completed: 'Завершено',
  in_progress: 'В процессе',
  planned: 'Запланировано',
}

const defectSeverityBadge: Record<string, string> = {
  critical: 'bg-red-500/20 text-red-400',
  warning: 'bg-yellow-500/20 text-yellow-400',
  info: 'bg-blue-500/20 text-blue-400',
}

const defectStatusLabel: Record<string, string> = {
  detected: 'Обнаружено',
  under_review: 'На проверке',
  task_assigned: 'Назначена задача',
  in_repair: 'Устранение',
  re_inspection: 'Повт. обследование',
  resolved: 'Устранено',
}

const defectStatusBadge: Record<string, string> = {
  detected: 'bg-red-500/20 text-red-400',
  under_review: 'bg-yellow-500/20 text-yellow-400',
  task_assigned: 'bg-purple-500/20 text-purple-400',
  in_repair: 'bg-orange-500/20 text-orange-400',
  re_inspection: 'bg-cyan-500/20 text-cyan-400',
  resolved: 'bg-green-500/20 text-green-400',
}

function InspectionModal({ inspection, onClose }: { inspection: Inspection; onClose: () => void }) {
  const inspDefects = defects.filter((d) => d.inspection_id === inspection.id)
  const showSideBySide = inspection.type === 'full' || inspection.type === 'post_weather'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-700/50"
        style={{ backgroundColor: 'var(--bg-secondary)' }}
      >
        {/* Header */}
        <div className="flex items-start justify-between p-6 border-b border-slate-700/50">
          <div>
            <h2 className="text-xl font-bold text-slate-100">{inspection.line_name}</h2>
            <div className="flex items-center gap-3 mt-2 flex-wrap">
              <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', typeBadge[inspection.type])}>
                {typeLabel[inspection.type]}
              </span>
              <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', statusBadge[inspection.status])}>
                {statusLabel[inspection.status]}
              </span>
              {inspection.isEmergency && (
                <span className="bg-red-500/20 text-red-400 border border-red-500/30 rounded-full px-2 py-0.5 text-xs font-medium flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse inline-block" />
                  Аварийная
                </span>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 transition-colors p-1"
          >
            <X size={22} />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Info row */}
          <div className="grid grid-cols-3 gap-4">
            {[
              { icon: Calendar, label: 'Дата', value: inspection.date },
              { icon: User, label: 'Пилот', value: inspection.pilot_name },
              { icon: Plane, label: 'Дефектов', value: String(inspection.defects_count) },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="bg-slate-800/60 rounded-xl p-3 flex items-center gap-3">
                <Icon size={16} className="text-slate-400 flex-shrink-0" />
                <div>
                  <div className="text-xs text-slate-500">{label}</div>
                  <div className="text-sm text-slate-200 font-medium">{value}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Weather event info */}
          {inspection.weatherEvent && (
            <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 flex items-center gap-3">
              <Wind size={16} className="text-amber-400 flex-shrink-0" />
              <div>
                <div className="text-xs text-slate-500">Погодное событие</div>
                <div className="text-sm text-amber-300 font-medium">{inspection.weatherEvent}</div>
              </div>
            </div>
          )}

          {/* Post-weather workflow sequence */}
          {inspection.type === 'post_weather' && (
            <div className="bg-slate-800/60 rounded-xl p-4">
              <div className="text-xs text-slate-500 mb-3">Последовательность работ</div>
              <div className="flex items-center gap-1 flex-wrap">
                {['Обнаружено', 'Передано на проверку', 'Устранение', 'Повторное обследование'].map((step, i, arr) => (
                  <div key={step} className="flex items-center gap-1">
                    <span className="text-xs bg-slate-700 text-slate-300 rounded px-2 py-0.5">{step}</span>
                    {i < arr.length - 1 && <ChevronRight size={12} className="text-slate-600" />}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Side-by-side RGB + Thermogram for full/post_weather */}
          {showSideBySide && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Camera size={16} className="text-blue-400" />
                <h3 className="text-slate-200 font-semibold">RGB съёмка / Термограмма</h3>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {/* RGB panel */}
                <div
                  className="relative rounded-xl overflow-hidden border border-slate-700/50"
                  style={{ height: 160 }}
                >
                  <div
                    className="absolute inset-0"
                    style={{ background: 'linear-gradient(135deg, #1a2744 0%, #0f172a 30%, #162032 60%, #1e3a5f 100%)' }}
                  />
                  <svg className="absolute inset-0 w-full h-full opacity-40">
                    <line x1="0" y1="65" x2="100%" y2="75" stroke="#94a3b8" strokeWidth="1.5" />
                    <line x1="0" y1="82" x2="100%" y2="92" stroke="#94a3b8" strokeWidth="1.5" />
                    <line x1="40%" y1="0" x2="40%" y2="100%" stroke="#64748b" strokeWidth="3" />
                    <line x1="20%" y1="28" x2="60%" y2="28" stroke="#64748b" strokeWidth="2" />
                    <line x1="20%" y1="43" x2="60%" y2="43" stroke="#64748b" strokeWidth="2" />
                  </svg>
                  <div className="absolute top-3 left-3 bg-black/40 border border-slate-500 rounded px-2 py-1 text-xs text-slate-300">
                    RGB снимок
                  </div>
                  <div className="absolute top-3 right-3 text-xs text-slate-400 bg-black/40 rounded px-2 py-1">
                    4096×3072
                  </div>
                  <div className="absolute" style={{ top: '28%', left: '34%' }}>
                    <div className="relative">
                      <div className="w-16 h-11 border-2 border-yellow-400 rounded" />
                      <div className="absolute -top-5 left-0 bg-yellow-500/90 text-black text-xs font-semibold rounded px-1.5 py-0.5 whitespace-nowrap">
                        Потенциальный дефект
                      </div>
                    </div>
                  </div>
                  <div className="absolute bottom-2 left-3 text-xs text-slate-400">
                    {inspection.date} · DJI Matrice 4T
                  </div>
                </div>

                {/* Thermogram panel */}
                <div
                  className="relative rounded-xl overflow-hidden border border-orange-500/30"
                  style={{ height: 160 }}
                >
                  <div
                    className="absolute inset-0"
                    style={{ background: 'linear-gradient(135deg, #1a0a2e 0%, #0d2b4a 25%, #0a4a2a 50%, #3a4a0a 70%, #4a2a0a 85%, #5a1010 100%)' }}
                  />
                  <div
                    className="absolute inset-0 opacity-70"
                    style={{ background: 'radial-gradient(ellipse at 55% 45%, #ef4444 0%, #f59e0b 25%, #10b981 50%, #3b82f6 75%, #1e1b4b 100%)' }}
                  />
                  <div className="absolute top-3 left-3 bg-black/50 rounded px-2 py-1 text-xs text-orange-300">
                    ТЕРМОГРАММА
                  </div>
                  <div className="absolute right-3 top-4 bottom-4 w-3 rounded overflow-hidden"
                    style={{ background: 'linear-gradient(to bottom, #ef4444, #f59e0b, #10b981, #3b82f6)' }}
                  />
                  <div
                    className="absolute border-2 border-white rounded"
                    style={{ top: '32%', left: '50%', width: 48, height: 36 }}
                  >
                    <div className="absolute -top-5 left-0 bg-red-500 text-white text-xs font-bold rounded px-1 py-0.5 whitespace-nowrap">
                      Аномалия
                    </div>
                  </div>
                </div>
              </div>
              <div className="mt-2 text-xs text-amber-400/80 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2">
                Температурная аномалия — требуется техническая проверка специалистом
              </div>
            </div>
          )}

          {/* RGB only */}
          {inspection.type === 'rgb' && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Camera size={16} className="text-blue-400" />
                <h3 className="text-slate-200 font-semibold">Медиафайлы (RGB съёмка)</h3>
              </div>
              <div
                className="relative rounded-xl overflow-hidden border border-slate-700/50"
                style={{ height: 200 }}
              >
                <div
                  className="absolute inset-0"
                  style={{ background: 'linear-gradient(135deg, #1a2744 0%, #0f172a 30%, #162032 60%, #1e3a5f 100%)' }}
                />
                <svg className="absolute inset-0 w-full h-full opacity-40">
                  <line x1="0" y1="80" x2="100%" y2="90" stroke="#94a3b8" strokeWidth="1.5" />
                  <line x1="0" y1="100" x2="100%" y2="110" stroke="#94a3b8" strokeWidth="1.5" />
                  <line x1="40%" y1="0" x2="40%" y2="100%" stroke="#64748b" strokeWidth="3" />
                  <line x1="20%" y1="30" x2="60%" y2="30" stroke="#64748b" strokeWidth="2" />
                  <line x1="20%" y1="45" x2="60%" y2="45" stroke="#64748b" strokeWidth="2" />
                </svg>
                <div className="absolute top-4 left-4 bg-black/40 border border-slate-500 rounded px-2 py-1 text-xs text-slate-300">
                  RGB снимок
                </div>
                <div className="absolute top-4 right-4 text-xs text-slate-400 bg-black/40 rounded px-2 py-1">
                  4096×3072
                </div>
                <div className="absolute" style={{ top: '28%', left: '38%' }}>
                  <div className="relative">
                    <div className="w-16 h-12 border-2 border-yellow-400 rounded" />
                    <div className="absolute -top-5 left-0 bg-yellow-500/90 text-black text-xs font-semibold rounded px-1.5 py-0.5 whitespace-nowrap">
                      Потенциальный дефект
                    </div>
                  </div>
                </div>
                <div className="absolute bottom-3 left-4 text-xs text-slate-400">
                  {inspection.date} · DJI Matrice 4T
                </div>
              </div>
            </div>
          )}

          {/* Thermal only */}
          {inspection.type === 'thermal' && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Thermometer size={16} className="text-orange-400" />
                <h3 className="text-slate-200 font-semibold">Тепловизионный анализ</h3>
              </div>
              <div
                className="relative rounded-xl overflow-hidden border border-slate-700/50"
                style={{ height: 200 }}
              >
                <div
                  className="absolute inset-0"
                  style={{ background: 'linear-gradient(135deg, #1a0a2e 0%, #0d2b4a 25%, #0a4a2a 50%, #3a4a0a 70%, #4a2a0a 85%, #5a1010 100%)' }}
                />
                <div
                  className="absolute inset-0 opacity-70"
                  style={{ background: 'radial-gradient(ellipse at 55% 45%, #ef4444 0%, #f59e0b 25%, #10b981 50%, #3b82f6 75%, #1e1b4b 100%)' }}
                />
                <div className="absolute top-4 left-4 bg-black/50 rounded px-2 py-1 text-xs text-slate-300">
                  ТЕПЛОВИЗОР
                </div>
                <div className="absolute right-3 top-4 bottom-4 w-4 rounded overflow-hidden"
                  style={{ background: 'linear-gradient(to bottom, #ef4444, #f59e0b, #10b981, #3b82f6)' }}
                />
                <div
                  className="absolute border-2 border-white rounded"
                  style={{ top: '30%', left: '50%', width: 50, height: 40 }}
                >
                  <div className="absolute -top-5 left-0 bg-red-500 text-white text-xs font-bold rounded px-1 py-0.5 whitespace-nowrap">
                    Аномалия
                  </div>
                </div>
              </div>
              <div className="mt-2 text-xs text-amber-400/80 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2">
                Температурная аномалия — требуется техническая проверка специалистом
              </div>
            </div>
          )}

          {/* Defects found */}
          {inspDefects.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle size={16} className="text-yellow-400" />
                <h3 className="text-slate-200 font-semibold">Выявленные дефекты ({inspDefects.length})</h3>
              </div>
              <div className="space-y-2">
                {inspDefects.map((defect) => (
                  <div
                    key={defect.id}
                    className="flex items-center justify-between bg-slate-800/60 rounded-lg p-3"
                  >
                    <div className="flex-1 min-w-0 mr-3">
                      <div className="text-sm text-slate-200">{defect.description}</div>
                      <div className="text-xs text-slate-500 mt-0.5">Опора №{defect.tower_number}</div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', defectSeverityBadge[defect.severity])}>
                        {defect.severity === 'critical' ? 'Крит.' : defect.severity === 'warning' ? 'Предупр.' : 'Инфо'}
                      </span>
                      <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', defectStatusBadge[defect.status])}>
                        {defectStatusLabel[defect.status]}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {inspDefects.length === 0 && (
            <div className="text-center py-6 text-slate-500">
              Дефекты не обнаружены
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function InspectionsPage() {
  const [selected, setSelected] = useState<Inspection | null>(null)

  const sorted = [...inspections].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  )

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-100">Инспекции</h1>
        <p className="text-slate-400 mt-1 text-sm">
          История обследований линий с помощью дронов DJI Matrice 4T
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {sorted.map((insp) => (
          <button
            key={insp.id}
            onClick={() => setSelected(insp)}
            className="text-left bg-slate-800 border border-slate-700/50 rounded-xl p-5 hover:border-slate-600 transition-all duration-150 hover:bg-slate-800/80"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex gap-2 flex-wrap">
                <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', typeBadge[insp.type])}>
                  {typeLabel[insp.type]}
                </span>
                <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', statusBadge[insp.status])}>
                  {statusLabel[insp.status]}
                </span>
                {insp.isEmergency && (
                  <span className="bg-red-500/20 text-red-400 border border-red-500/30 rounded-full px-2 py-0.5 text-xs font-medium flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse inline-block" />
                    Аварийная
                  </span>
                )}
              </div>
              {insp.defects_count > 0 && (
                <span className="bg-red-500/20 text-red-400 rounded-full px-2 py-0.5 text-xs font-medium">
                  {insp.defects_count} деф.
                </span>
              )}
            </div>

            <div className="text-slate-100 font-semibold text-sm leading-tight mb-3">
              {insp.line_name}
            </div>

            <div className="space-y-1.5 text-xs text-slate-400">
              <div className="flex items-center gap-1.5">
                <Calendar size={12} />
                <span>{insp.date}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <User size={12} />
                <span>{insp.pilot_name}</span>
              </div>
              {insp.weatherEvent && (
                <div className="flex items-center gap-1.5 text-amber-400">
                  <Wind size={12} />
                  <span>{insp.weatherEvent}</span>
                </div>
              )}
            </div>
          </button>
        ))}
      </div>

      {selected && (
        <InspectionModal
          inspection={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  )
}
