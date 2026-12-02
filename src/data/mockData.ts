export interface PowerLine {
  id: string
  name: string
  voltage: number
  length_km: number
  towers_count: number
  status: 'active' | 'maintenance' | 'inactive'
}

export interface Tower {
  id: string
  line_id: string
  number: number
  latitude: number
  longitude: number
  status: 'normal' | 'warning' | 'critical'
}

export interface Inspection {
  id: string
  line_id: string
  line_name: string
  date: string
  type: 'rgb' | 'thermal' | 'full'
  status: 'completed' | 'in_progress' | 'planned'
  defects_count: number
  pilot_name: string
}

export interface Defect {
  id: string
  inspection_id: string
  tower_id: string
  tower_number: number
  line_name: string
  type: 'physical' | 'thermal' | 'corrosion'
  severity: 'critical' | 'warning' | 'info'
  status: 'detected' | 'under_review' | 'in_repair' | 'resolved'
  description: string
  detected_at: string
  lat: number
  lng: number
}

export interface Stats {
  total_lines: number
  total_towers: number
  total_inspections: number
  active_defects: number
  critical_defects: number
  resolved_this_month: number
}

export const powerLines: PowerLine[] = [
  {
    id: 'line-1',
    name: 'ЛЭП-220kV Ташкент-Северная',
    voltage: 220,
    length_km: 87.4,
    towers_count: 4,
    status: 'active',
  },
  {
    id: 'line-2',
    name: 'ЛЭП-110kV Чирчик-Янгиюль',
    voltage: 110,
    length_km: 54.2,
    towers_count: 4,
    status: 'maintenance',
  },
  {
    id: 'line-3',
    name: 'ЛЭП-35kV Ташкент-Юг',
    voltage: 35,
    length_km: 32.1,
    towers_count: 4,
    status: 'active',
  },
]

export const towers: Tower[] = [
  // Line 1
  { id: 't-1', line_id: 'line-1', number: 1, latitude: 41.299, longitude: 69.240, status: 'normal' },
  { id: 't-2', line_id: 'line-1', number: 2, latitude: 41.325, longitude: 69.280, status: 'warning' },
  { id: 't-3', line_id: 'line-1', number: 3, latitude: 41.350, longitude: 69.320, status: 'normal' },
  { id: 't-4', line_id: 'line-1', number: 4, latitude: 41.375, longitude: 69.360, status: 'critical' },
  // Line 2
  { id: 't-5', line_id: 'line-2', number: 1, latitude: 41.470, longitude: 69.590, status: 'normal' },
  { id: 't-6', line_id: 'line-2', number: 2, latitude: 41.455, longitude: 69.558, status: 'warning' },
  { id: 't-7', line_id: 'line-2', number: 3, latitude: 41.440, longitude: 69.526, status: 'normal' },
  { id: 't-8', line_id: 'line-2', number: 4, latitude: 41.425, longitude: 69.494, status: 'normal' },
  // Line 3
  { id: 't-9',  line_id: 'line-3', number: 1, latitude: 41.280, longitude: 69.200, status: 'normal' },
  { id: 't-10', line_id: 'line-3', number: 2, latitude: 41.265, longitude: 69.215, status: 'critical' },
  { id: 't-11', line_id: 'line-3', number: 3, latitude: 41.250, longitude: 69.230, status: 'normal' },
  { id: 't-12', line_id: 'line-3', number: 4, latitude: 41.235, longitude: 69.245, status: 'warning' },
]

export const inspections: Inspection[] = [
  {
    id: 'insp-1',
    line_id: 'line-1',
    line_name: 'ЛЭП-220kV Ташкент-Северная',
    date: '2026-11-28',
    type: 'full',
    status: 'completed',
    defects_count: 3,
    pilot_name: 'Алишер Каримов',
  },
  {
    id: 'insp-2',
    line_id: 'line-2',
    line_name: 'ЛЭП-110kV Чирчик-Янгиюль',
    date: '2026-11-25',
    type: 'thermal',
    status: 'completed',
    defects_count: 1,
    pilot_name: 'Бобур Юсупов',
  },
  {
    id: 'insp-3',
    line_id: 'line-3',
    line_name: 'ЛЭП-35kV Ташкент-Юг',
    date: '2026-11-30',
    type: 'rgb',
    status: 'in_progress',
    defects_count: 2,
    pilot_name: 'Санжар Рахимов',
  },
  {
    id: 'insp-4',
    line_id: 'line-1',
    line_name: 'ЛЭП-220kV Ташкент-Северная',
    date: '2026-10-15',
    type: 'rgb',
    status: 'completed',
    defects_count: 0,
    pilot_name: 'Алишер Каримов',
  },
  {
    id: 'insp-5',
    line_id: 'line-2',
    line_name: 'ЛЭП-110kV Чирчик-Янгиюль',
    date: '2026-12-05',
    type: 'full',
    status: 'planned',
    defects_count: 0,
    pilot_name: 'Бобур Юсупов',
  },
  {
    id: 'insp-6',
    line_id: 'line-3',
    line_name: 'ЛЭП-35kV Ташкент-Юг',
    date: '2026-10-02',
    type: 'thermal',
    status: 'completed',
    defects_count: 1,
    pilot_name: 'Дониёр Мирзаев',
  },
]

export const defects: Defect[] = [
  {
    id: 'def-1',
    inspection_id: 'insp-1',
    tower_id: 't-4',
    tower_number: 4,
    line_name: 'ЛЭП-220kV Ташкент-Северная',
    type: 'physical',
    severity: 'critical',
    status: 'in_repair',
    description: 'Деформация несущей конструкции опоры №4, наклон более 5°',
    detected_at: '2026-11-28T09:14:00Z',
    lat: 41.375,
    lng: 69.360,
  },
  {
    id: 'def-2',
    inspection_id: 'insp-1',
    tower_id: 't-2',
    tower_number: 2,
    line_name: 'ЛЭП-220kV Ташкент-Северная',
    type: 'corrosion',
    severity: 'warning',
    status: 'under_review',
    description: 'Коррозия металлических элементов опоры №2, площадь поражения ~15%',
    detected_at: '2026-11-28T10:32:00Z',
    lat: 41.325,
    lng: 69.280,
  },
  {
    id: 'def-3',
    inspection_id: 'insp-1',
    tower_id: 't-2',
    tower_number: 2,
    line_name: 'ЛЭП-220kV Ташкент-Северная',
    type: 'thermal',
    severity: 'warning',
    status: 'detected',
    description: 'Перегрев соединительной муфты на опоре №2, температура +12°C выше нормы',
    detected_at: '2026-11-28T10:45:00Z',
    lat: 41.325,
    lng: 69.280,
  },
  {
    id: 'def-4',
    inspection_id: 'insp-2',
    tower_id: 't-6',
    tower_number: 2,
    line_name: 'ЛЭП-110kV Чирчик-Янгиюль',
    type: 'thermal',
    severity: 'warning',
    status: 'under_review',
    description: 'Аномальный нагрев изолятора на опоре №2 линии 110kV',
    detected_at: '2026-11-25T14:20:00Z',
    lat: 41.455,
    lng: 69.558,
  },
  {
    id: 'def-5',
    inspection_id: 'insp-3',
    tower_id: 't-10',
    tower_number: 2,
    line_name: 'ЛЭП-35kV Ташкент-Юг',
    type: 'physical',
    severity: 'critical',
    status: 'detected',
    description: 'Обрыв заземляющего проводника на опоре №2, требуется немедленный ремонт',
    detected_at: '2026-11-30T11:05:00Z',
    lat: 41.265,
    lng: 69.215,
  },
  {
    id: 'def-6',
    inspection_id: 'insp-3',
    tower_id: 't-12',
    tower_number: 4,
    line_name: 'ЛЭП-35kV Ташкент-Юг',
    type: 'corrosion',
    severity: 'info',
    status: 'detected',
    description: 'Незначительная коррозия болтовых соединений опоры №4',
    detected_at: '2026-11-30T12:18:00Z',
    lat: 41.235,
    lng: 69.245,
  },
  {
    id: 'def-7',
    inspection_id: 'insp-6',
    tower_id: 't-9',
    tower_number: 1,
    line_name: 'ЛЭП-35kV Ташкент-Юг',
    type: 'thermal',
    severity: 'info',
    status: 'resolved',
    description: 'Незначительный нагрев контактного соединения на опоре №1',
    detected_at: '2026-10-02T09:30:00Z',
    lat: 41.280,
    lng: 69.200,
  },
  {
    id: 'def-8',
    inspection_id: 'insp-4',
    tower_id: 't-1',
    tower_number: 1,
    line_name: 'ЛЭП-220kV Ташкент-Северная',
    type: 'physical',
    severity: 'info',
    status: 'resolved',
    description: 'Загрязнение изоляторов опоры №1, требуется очистка',
    detected_at: '2026-10-15T08:45:00Z',
    lat: 41.299,
    lng: 69.240,
  },
]

export const stats: Stats = {
  total_lines: 3,
  total_towers: 12,
  total_inspections: 6,
  active_defects: 6,
  critical_defects: 2,
  resolved_this_month: 2,
}

export const monthlyInspections = [
  { month: 'Июл', count: 3 },
  { month: 'Авг', count: 5 },
  { month: 'Сен', count: 4 },
  { month: 'Окт', count: 6 },
  { month: 'Ноя', count: 7 },
  { month: 'Дек', count: 2 },
]

export const defectsByType = [
  { name: 'Физические', value: 3, color: '#ef4444' },
  { name: 'Тепловые', value: 3, color: '#f59e0b' },
  { name: 'Коррозия', value: 2, color: '#06b6d4' },
]
