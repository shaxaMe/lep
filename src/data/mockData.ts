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
  type: 'rgb' | 'thermal' | 'full' | 'post_weather'
  status: 'completed' | 'in_progress' | 'planned'
  defects_count: number
  pilot_name: string
  isEmergency?: boolean
  weatherEvent?: string
}

export interface Defect {
  id: string
  inspection_id: string
  tower_id: string
  tower_number: number
  line_name: string
  type: 'physical' | 'thermal' | 'corrosion'
  severity: 'critical' | 'warning' | 'info'
  status: 'detected' | 'under_review' | 'task_assigned' | 'in_repair' | 're_inspection' | 'resolved'
  description: string
  detected_at: string
  lat: number
  lng: number
  isPotential?: boolean
  task_assignee?: string
  re_inspection_date?: string
}

export interface Stats {
  total_lines: number
  total_towers: number
  total_inspections: number
  active_defects: number
  critical_defects: number
  resolved_this_month: number
  weather_inspections: number
  re_inspection_count: number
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
  // Line 1 — ЛЭП-220kV (G'arbiy yo'nalish)
  { id: 't-1',  line_id: 'line-1', number: 1, latitude: 41.332, longitude: 69.198, status: 'normal' },
  { id: 't-2',  line_id: 'line-1', number: 2, latitude: 41.360, longitude: 69.235, status: 'warning' },
  { id: 't-3',  line_id: 'line-1', number: 3, latitude: 41.381, longitude: 69.268, status: 'normal' },
  { id: 't-4',  line_id: 'line-1', number: 4, latitude: 41.400, longitude: 69.312, status: 'critical' },
  // Line 2 — ЛЭП-110kV (Shimoliy yo'nalish)
  { id: 't-5',  line_id: 'line-2', number: 1, latitude: 41.422, longitude: 69.375, status: 'normal' },
  { id: 't-6',  line_id: 'line-2', number: 2, latitude: 41.408, longitude: 69.432, status: 'warning' },
  { id: 't-7',  line_id: 'line-2', number: 3, latitude: 41.382, longitude: 69.468, status: 'normal' },
  { id: 't-8',  line_id: 'line-2', number: 4, latitude: 41.352, longitude: 69.502, status: 'normal' },
  // Line 3 — ЛЭП-35kV (Janubiy yo'nalish)
  { id: 't-9',  line_id: 'line-3', number: 1, latitude: 41.292, longitude: 69.318, status: 'normal' },
  { id: 't-10', line_id: 'line-3', number: 2, latitude: 41.270, longitude: 69.278, status: 'critical' },
  { id: 't-11', line_id: 'line-3', number: 3, latitude: 41.248, longitude: 69.245, status: 'normal' },
  { id: 't-12', line_id: 'line-3', number: 4, latitude: 41.228, longitude: 69.212, status: 'warning' },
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
  {
    id: 'insp-7',
    line_id: 'line-1',
    line_name: 'ЛЭП-220kV Ташкент-Северная',
    date: '2026-12-08',
    type: 'post_weather',
    status: 'completed',
    defects_count: 2,
    pilot_name: 'Алишер Каримов',
    isEmergency: true,
    weatherEvent: 'Сильный ветер 28 м/с',
  },
  {
    id: 'insp-8',
    line_id: 'line-3',
    line_name: 'ЛЭП-35kV Ташкент-Юг',
    date: '2026-12-10',
    type: 'post_weather',
    status: 'in_progress',
    defects_count: 0,
    pilot_name: 'Санжар Рахимов',
    isEmergency: true,
    weatherEvent: 'Гололёд на проводах',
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
    status: 're_inspection',
    description: 'Деформация несущей конструкции опоры №4, наклон более 5°',
    detected_at: '2026-11-28T09:14:00Z',
    lat: 41.375,
    lng: 69.360,
    isPotential: true,
    re_inspection_date: '2026-12-15',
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
    isPotential: true,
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
    description: 'Потенциальный перегрев соединительной муфты на опоре №2 — требуется техническая проверка',
    detected_at: '2026-11-28T10:45:00Z',
    lat: 41.325,
    lng: 69.280,
    isPotential: true,
  },
  {
    id: 'def-4',
    inspection_id: 'insp-2',
    tower_id: 't-6',
    tower_number: 2,
    line_name: 'ЛЭП-110kV Чирчик-Янгиюль',
    type: 'thermal',
    severity: 'warning',
    status: 'task_assigned',
    description: 'Температурная аномалия изолятора на опоре №2 линии 110kV',
    detected_at: '2026-11-25T14:20:00Z',
    lat: 41.455,
    lng: 69.558,
    isPotential: true,
    task_assignee: 'Мухаммад Ёкубов',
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
    isPotential: true,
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
    isPotential: true,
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
    isPotential: true,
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
  {
    id: 'def-9',
    inspection_id: 'insp-7',
    tower_id: 't-3',
    tower_number: 3,
    line_name: 'ЛЭП-220kV Ташкент-Северная',
    type: 'physical',
    severity: 'critical',
    status: 'under_review',
    description: 'Механическое повреждение гирлянды изоляторов после ветровой нагрузки',
    detected_at: '2026-12-08T07:30:00Z',
    lat: 41.350,
    lng: 69.320,
    isPotential: true,
  },
  {
    id: 'def-10',
    inspection_id: 'insp-7',
    tower_id: 't-4',
    tower_number: 4,
    line_name: 'ЛЭП-220kV Ташкент-Северная',
    type: 'corrosion',
    severity: 'warning',
    status: 'detected',
    description: 'Смещение болтовых зажимов проводов на опоре №4 после ветрового воздействия',
    detected_at: '2026-12-08T08:15:00Z',
    lat: 41.375,
    lng: 69.360,
    isPotential: true,
  },
]

export const stats: Stats = {
  total_lines: 3,
  total_towers: 12,
  total_inspections: 8,
  active_defects: 8,
  critical_defects: 3,
  resolved_this_month: 2,
  weather_inspections: 2,
  re_inspection_count: 1,
}

export const monthlyInspections = [
  { month: 'Июл', count: 3, weather: 0 },
  { month: 'Авг', count: 5, weather: 1 },
  { month: 'Сен', count: 4, weather: 0 },
  { month: 'Окт', count: 6, weather: 1 },
  { month: 'Ноя', count: 7, weather: 0 },
  { month: 'Дек', count: 4, weather: 2 },
]

export const defectsByType = [
  { name: 'Физические', value: 4, color: '#ef4444' },
  { name: 'Тепловые', value: 3, color: '#f59e0b' },
  { name: 'Коррозия', value: 3, color: '#06b6d4' },
]
