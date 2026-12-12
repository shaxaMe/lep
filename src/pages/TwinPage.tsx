import { Suspense, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import PowerLineScene, { type PhaseInfo } from '@/three/PowerLineScene'

function LoadingFallback() {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-[#050a14]">
      <div className="text-center">
        <div className="w-10 h-10 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <div className="text-slate-400 text-sm">Загрузка 3D сцены...</div>
      </div>
    </div>
  )
}

export default function TwinPage() {
  const [phaseInfo, setPhaseInfo] = useState<PhaseInfo | null>(null)
  const isScan = phaseInfo?.phase === 'scan' || phaseInfo?.phase === 'alert'

  return (
    <div className="relative" style={{ height: 'calc(100vh - 0px)', backgroundColor: '#050a14' }}>
      {/* Canvas */}
      <Canvas
        camera={{ position: [18, 10, 18], fov: 55, near: 0.1, far: 300 }}
        gl={{ antialias: true, alpha: false, toneMapping: 3, toneMappingExposure: 1.4 }}
        style={{ background: 'linear-gradient(180deg, #0a1428 0%, #0d1f0d 100%)' }}
        shadows
      >
        <Suspense fallback={null}>
          <PowerLineScene onPhaseChange={setPhaseInfo} />
        </Suspense>
      </Canvas>

      <Suspense fallback={<LoadingFallback />}>
        <div />
      </Suspense>

      {/* Top-right: Legend */}
      <div className="absolute top-4 right-4 bg-slate-900/80 backdrop-blur-sm border border-slate-700/50 rounded-xl p-4 min-w-[160px]">
        <div className="text-xs text-slate-400 uppercase tracking-wider mb-3">Статус опор</div>
        <div className="space-y-2">
          {[
            { color: '#10b981', label: 'Норма' },
            { color: '#f59e0b', label: 'Предупреждение' },
            { color: '#ef4444', label: 'Критично' },
          ].map(({ color, label }) => (
            <div key={label} className="flex items-center gap-2">
              <div
                className="w-3 h-3 rounded-full"
                style={{ background: color, boxShadow: `0 0 6px ${color}` }}
              />
              <span className="text-xs text-slate-300">{label}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 pt-3 border-t border-slate-700/50 space-y-1.5">
          <div className="flex items-center gap-2">
            <div className="w-3 h-1 rounded" style={{ background: '#60a5fa' }} />
            <span className="text-xs text-slate-400">Провод под напряжением</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-cyan-500/50 border border-cyan-500" />
            <span className="text-xs text-slate-400">Дрон-инспектор</span>
          </div>
        </div>
      </div>

      {/* Bottom-left: Drone telemetry */}
      <div className="absolute bottom-4 left-4 bg-slate-900/80 backdrop-blur-sm border border-slate-700/50 rounded-xl p-4 min-w-[200px]">
        <div className="text-xs text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          Телеметрия дрона
        </div>
        <div className="space-y-2">
          {[
            { label: 'Высота', value: '85 м', color: 'text-cyan-400' },
            { label: 'Скорость', value: '8 м/с', color: 'text-blue-400' },
            { label: 'Батарея', value: '76%', color: 'text-green-400' },
            { label: 'Дальность', value: '1.2 км', color: 'text-slate-300' },
            { label: 'Сигнал', value: '-62 dBm', color: 'text-slate-300' },
          ].map(({ label, value, color }) => (
            <div key={label} className="flex justify-between items-center">
              <span className="text-xs text-slate-500">{label}</span>
              <span className={`text-xs font-mono font-semibold ${color}`}>{value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom-right: Mission info */}
      <div className="absolute bottom-4 right-4 bg-slate-900/80 backdrop-blur-sm border border-slate-700/50 rounded-xl p-4 min-w-[200px]">
        <div className="text-xs text-slate-400 uppercase tracking-wider mb-3">Текущая миссия</div>
        <div className="space-y-2">
          <div>
            <div className="text-xs text-slate-500 mb-0.5">Линия</div>
            <div className="text-sm text-slate-200 font-medium">ЛЭП-220kV Ташкент-Северная</div>
          </div>
          <div>
            <div className="text-xs text-slate-500 mb-1">Прогресс</div>
            <div className="flex items-center gap-2">
              <div className="flex-1 bg-slate-700 rounded-full h-1.5">
                <div
                  className="bg-blue-500 rounded-full h-1.5 transition-all"
                  style={{ width: '62%' }}
                />
              </div>
              <span className="text-xs text-blue-400 font-semibold">62%</span>
            </div>
          </div>
          <div className="flex justify-between">
            <div>
              <div className="text-xs text-slate-500">Опор проверено</div>
              <div className="text-sm text-slate-200 font-medium">3 / 4</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Дефектов</div>
              <div className="text-sm text-red-400 font-medium">1 крит.</div>
            </div>
          </div>
        </div>
      </div>

      {/* Top-left: Title */}
      <div className="absolute top-4 left-4 bg-slate-900/80 backdrop-blur-sm border border-slate-700/50 rounded-xl px-4 py-2.5">
        <div className="text-sm font-semibold text-slate-100">Цифровой двойник ЛЭП</div>
        <div className="text-xs text-slate-400 mt-0.5">DJI Matrice 4T · RGB + Тепловизор</div>
      </div>

      {/* Scan alert overlay */}
      {isScan && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
          <div
            className="rounded-2xl px-8 py-5 text-center border-2"
            style={{
              background: 'rgba(0,0,0,0.75)',
              borderColor: phaseInfo?.phase === 'alert' ? '#ef4444' : '#00ffcc',
              boxShadow: `0 0 40px ${phaseInfo?.phase === 'alert' ? '#ef444488' : '#00ffcc66'}`,
            }}
          >
            <div
              className="text-2xl font-bold tracking-widest mb-1"
              style={{ color: phaseInfo?.phase === 'alert' ? '#ef4444' : '#00ffcc' }}
            >
              {phaseInfo?.phase === 'alert' ? '⚠ ДЕФЕКТ ОБНАРУЖЕН' : '◎ СКАНИРОВАНИЕ'}
            </div>
            <div className="text-sm text-slate-300">
              {phaseInfo?.phase === 'alert'
                ? 'Обрыв провода · Немедленный ремонт'
                : `Анализ обрыва: ${Math.round((phaseInfo?.scanProgress ?? 0) * 100)}%`}
            </div>
            {phaseInfo?.phase === 'scan' && (
              <div className="mt-2 w-48 h-1.5 bg-slate-700 rounded-full mx-auto">
                <div
                  className="h-1.5 rounded-full transition-all duration-200"
                  style={{
                    width: `${Math.round((phaseInfo?.scanProgress ?? 0) * 100)}%`,
                    background: '#00ffcc',
                    boxShadow: '0 0 8px #00ffcc',
                  }}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Controls hint */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-slate-900/60 backdrop-blur-sm border border-slate-700/30 rounded-lg px-3 py-1.5">
        <div className="text-xs text-slate-500">
          ЛКМ — вращение · Колесо — масштаб · ПКМ — перемещение
        </div>
      </div>
    </div>
  )
}
