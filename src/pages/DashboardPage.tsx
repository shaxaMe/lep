import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts'
import {
  Activity,
  AlertTriangle,
  CheckCircle,
  Layers,
  TowerControl,
  ClipboardList,
  CloudLightning,
  RotateCcw,
  Plane,
  Brain,
  UserCheck,
  Wrench,
  CheckCircle2,
  ChevronRight,
} from 'lucide-react'
import { stats, monthlyInspections, defectsByType, inspections, defects } from '@/data/mockData'
import { cn } from '@/utils/cn'

const severityBadge: Record<string, string> = {
  critical: 'bg-red-500/20 text-red-400 border border-red-500/30',
  warning: 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30',
  info: 'bg-blue-500/20 text-blue-400 border border-blue-500/30',
}

const severityLabel: Record<string, string> = {
  critical: 'Критический',
  warning: 'Предупреждение',
  info: 'Информация',
}

const statusBadge: Record<string, string> = {
  completed: 'bg-green-500/20 text-green-400',
  in_progress: 'bg-yellow-500/20 text-yellow-400',
  planned: 'bg-blue-500/20 text-blue-400',
}

const statusLabel: Record<string, string> = {
  completed: 'Завершено',
  in_progress: 'В процессе',
  planned: 'Запланировано',
}

const typeLabel: Record<string, string> = {
  rgb: 'RGB',
  thermal: 'Тепловой',
  full: 'Полный',
  post_weather: 'После непогоды',
}

const statCards = [
  {
    label: 'Линий электропередачи',
    value: stats.total_lines,
    icon: Layers,
    color: 'text-blue-400',
    bg: 'bg-blue-500/10',
  },
  {
    label: 'Всего опор',
    value: stats.total_towers,
    icon: TowerControl,
    color: 'text-cyan-400',
    bg: 'bg-cyan-500/10',
  },
  {
    label: 'Всего инспекций',
    value: stats.total_inspections,
    icon: ClipboardList,
    color: 'text-purple-400',
    bg: 'bg-purple-500/10',
  },
  {
    label: 'Активных дефектов',
    value: stats.active_defects,
    icon: Activity,
    color: 'text-yellow-400',
    bg: 'bg-yellow-500/10',
  },
  {
    label: 'Критических дефектов',
    value: stats.critical_defects,
    icon: AlertTriangle,
    color: 'text-red-400',
    bg: 'bg-red-500/10',
  },
  {
    label: 'Устранено в этом месяце',
    value: stats.resolved_this_month,
    icon: CheckCircle,
    color: 'text-green-400',
    bg: 'bg-green-500/10',
  },
  {
    label: 'Аварийных инспекций',
    value: stats.weather_inspections,
    icon: CloudLightning,
    color: 'text-amber-400',
    bg: 'bg-amber-500/10',
  },
  {
    label: 'Повторных обследований',
    value: stats.re_inspection_count,
    icon: RotateCcw,
    color: 'text-sky-400',
    bg: 'bg-sky-500/10',
  },
]

const cycleSteps = [
  { label: 'Обследование', icon: Plane, color: 'text-blue-400' },
  { label: 'Анализ ИИ', icon: Brain, color: 'text-purple-400' },
  { label: 'Верификация', icon: UserCheck, color: 'text-cyan-400' },
  { label: 'Устранение', icon: Wrench, color: 'text-orange-400' },
  { label: 'Контроль', icon: CheckCircle2, color: 'text-green-400' },
]

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm space-y-1">
        <p className="text-slate-400">{label}</p>
        {payload[0]?.value > 0 && (
          <p className="text-blue-400 font-semibold">{payload[0].value} плановых</p>
        )}
        {payload[1]?.value > 0 && (
          <p className="text-amber-400 font-semibold">{payload[1].value} аварийных</p>
        )}
      </div>
    )
  }
  return null
}

export default function DashboardPage() {
  const recentInspections = [...inspections]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 4)

  const recentDefects = [...defects]
    .filter(d => d.status !== 'resolved')
    .sort((a, b) => new Date(b.detected_at).getTime() - new Date(a.detected_at).getTime())
    .slice(0, 4)

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-100">
          Интеллектуальный мониторинг ЛЭП
        </h1>
        <p className="text-slate-400 mt-1 text-sm">
          Единый реестр обследований ЛЭП · 12 дронов DJI Matrice 4T · Ташкентский регион
        </p>
      </div>

      {/* Cycle strip */}
      <div className="flex items-center gap-2 bg-slate-800/60 border border-slate-700/40 rounded-xl px-5 py-3 overflow-x-auto">
        <div className="text-xs text-slate-500 uppercase tracking-wider flex-shrink-0 mr-1">Цикл работы:</div>
        {cycleSteps.map(({ label, icon: Icon, color }, i) => (
          <div key={label} className="flex items-center gap-1.5 flex-shrink-0">
            <div className="flex items-center gap-1.5">
              <Icon size={14} className={color} />
              <span className="text-xs text-slate-300 font-medium">{label}</span>
            </div>
            {i < cycleSteps.length - 1 && (
              <ChevronRight size={14} className="text-slate-600 ml-1" />
            )}
          </div>
        ))}
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon
          return (
            <div
              key={card.label}
              className="bg-slate-800 border border-slate-700/50 rounded-xl p-4 flex flex-col gap-3"
            >
              <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center', card.bg)}>
                <Icon size={20} className={card.color} />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-100">{card.value}</div>
                <div className="text-xs text-slate-400 mt-0.5 leading-tight">{card.label}</div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bar chart */}
        <div className="bg-slate-800 border border-slate-700/50 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-slate-100 font-semibold">Инспекции по месяцам</h2>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-slate-400">
                <span className="w-2.5 h-2.5 rounded-sm bg-blue-500 inline-block" />
                Плановые
              </span>
              <span className="flex items-center gap-1.5 text-slate-400">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-500 inline-block" />
                Аварийные
              </span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={monthlyInspections} barSize={22} barGap={2}>
              <XAxis dataKey="month" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
              <Bar dataKey="count" name="Плановые" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              <Bar dataKey="weather" name="Аварийные" fill="#f59e0b" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Pie chart */}
        <div className="bg-slate-800 border border-slate-700/50 rounded-xl p-5">
          <h2 className="text-slate-100 font-semibold mb-4">Дефекты по типам</h2>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie
                data={defectsByType}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={90}
                paddingAngle={4}
                dataKey="value"
              >
                {defectsByType.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Legend
                formatter={(value) => <span style={{ color: '#94a3b8', fontSize: 12 }}>{value}</span>}
              />
              <Tooltip
                formatter={(value: any) => [value, 'дефектов']}
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: 8 }}
                labelStyle={{ color: '#94a3b8' }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent inspections */}
        <div className="bg-slate-800 border border-slate-700/50 rounded-xl p-5">
          <h2 className="text-slate-100 font-semibold mb-4">Последние инспекции</h2>
          <div className="space-y-3">
            {recentInspections.map((insp) => (
              <div
                key={insp.id}
                className="flex items-center justify-between py-2 border-b border-slate-700/40 last:border-0"
              >
                <div>
                  <div className="text-sm text-slate-200 font-medium">{insp.line_name}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{insp.date} · {insp.pilot_name}</div>
                </div>
                <div className="flex items-center gap-2">
                  {insp.isEmergency && (
                    <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />
                  )}
                  <span className="rounded-full px-2 py-0.5 text-xs font-medium bg-slate-700 text-slate-300">
                    {typeLabel[insp.type]}
                  </span>
                  <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', statusBadge[insp.status])}>
                    {statusLabel[insp.status]}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent defects */}
        <div className="bg-slate-800 border border-slate-700/50 rounded-xl p-5">
          <h2 className="text-slate-100 font-semibold mb-4">Активные дефекты</h2>
          <div className="space-y-3">
            {recentDefects.map((def) => (
              <div
                key={def.id}
                className="flex items-start justify-between py-2 border-b border-slate-700/40 last:border-0"
              >
                <div className="flex-1 min-w-0 mr-3">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    {def.isPotential && (
                      <span className="bg-amber-500/20 text-amber-400 text-xs rounded px-1 py-0.5 leading-none flex-shrink-0">AI</span>
                    )}
                    <div className="text-sm text-slate-200 font-medium truncate">{def.description}</div>
                  </div>
                  <div className="text-xs text-slate-500">
                    Опора №{def.tower_number} · {def.line_name}
                  </div>
                </div>
                <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium flex-shrink-0', severityBadge[def.severity])}>
                  {severityLabel[def.severity]}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
