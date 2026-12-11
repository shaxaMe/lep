import { useEffect, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import { setWorkerUrl } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
// @ts-ignore
import MaplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'

setWorkerUrl(MaplibreWorkerUrl)
import { towers, powerLines } from '@/data/mockData'
import { cn } from '@/utils/cn'

const statusColor: Record<string, string> = {
  normal: '#10b981',
  warning: '#f59e0b',
  critical: '#ef4444',
}

const lineStatusBadge: Record<string, string> = {
  active: 'bg-green-500/20 text-green-400',
  maintenance: 'bg-yellow-500/20 text-yellow-400',
  inactive: 'bg-slate-500/20 text-slate-400',
}

const lineStatusLabel: Record<string, string> = {
  active: 'Активна',
  maintenance: 'Обслуживание',
  inactive: 'Неактивна',
}

// Drone SVG icon
function createDroneEl(color: string): HTMLDivElement {
  const el = document.createElement('div')
  el.style.cssText = `
    width: 36px;
    height: 36px;
    position: relative;
    pointer-events: none;
  `
  el.innerHTML = `
    <div style="
      position:absolute;inset:0;display:flex;align-items:center;justify-content:center;
      animation: droneHover 2s ease-in-out infinite;
    ">
      <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
        <!-- Rotors -->
        <ellipse cx="8" cy="8" rx="6" ry="2.5" fill="${color}" opacity="0.6"
          style="animation: rotorSpin 0.1s linear infinite;transform-origin:8px 8px"/>
        <ellipse cx="28" cy="8" rx="6" ry="2.5" fill="${color}" opacity="0.6"
          style="animation: rotorSpin 0.1s linear infinite reverse;transform-origin:28px 8px"/>
        <ellipse cx="8" cy="28" rx="6" ry="2.5" fill="${color}" opacity="0.6"
          style="animation: rotorSpin 0.1s linear infinite reverse;transform-origin:8px 28px"/>
        <ellipse cx="28" cy="28" rx="6" ry="2.5" fill="${color}" opacity="0.6"
          style="animation: rotorSpin 0.1s linear infinite;transform-origin:28px 28px"/>
        <!-- Arms -->
        <line x1="8" y1="8" x2="18" y2="18" stroke="#94a3b8" stroke-width="1.5"/>
        <line x1="28" y1="8" x2="18" y2="18" stroke="#94a3b8" stroke-width="1.5"/>
        <line x1="8" y1="28" x2="18" y2="18" stroke="#94a3b8" stroke-width="1.5"/>
        <line x1="28" y1="28" x2="18" y2="18" stroke="#94a3b8" stroke-width="1.5"/>
        <!-- Body -->
        <rect x="13" y="13" width="10" height="10" rx="2" fill="#1e293b" stroke="${color}" stroke-width="1.5"/>
        <!-- Camera -->
        <circle cx="18" cy="18" r="2.5" fill="${color}" opacity="0.9"/>
        <!-- LED lights -->
        <circle cx="8" cy="8" r="2" fill="#22c55e"/>
        <circle cx="28" cy="8" r="2" fill="#ef4444"/>
        <circle cx="8" cy="28" r="1.5" fill="white" opacity="0.8"/>
        <circle cx="28" cy="28" r="1.5" fill="white" opacity="0.8"/>
      </svg>
    </div>
    <div style="
      position:absolute;bottom:-18px;left:50%;transform:translateX(-50%);
      background:${color}22;border:1px solid ${color}66;
      border-radius:4px;padding:1px 5px;white-space:nowrap;
      font-size:9px;font-family:monospace;color:${color};
    ">DJI M4T</div>
  `
  return el
}

// Inject drone animation keyframes once
function injectDroneStyles() {
  if (document.getElementById('drone-styles')) return
  const style = document.createElement('style')
  style.id = 'drone-styles'
  style.textContent = `
    @keyframes droneHover {
      0%, 100% { transform: translateY(0px) rotate(0deg); }
      25% { transform: translateY(-3px) rotate(1deg); }
      75% { transform: translateY(2px) rotate(-1deg); }
    }
    @keyframes rotorSpin {
      from { transform: rotateZ(0deg); }
      to { transform: rotateZ(360deg); }
    }
  `
  document.head.appendChild(style)
}

export default function MapPage() {
  const mapContainer = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const markersRef = useRef<maplibregl.Marker[]>([])
  const droneMarkersRef = useRef<maplibregl.Marker[]>([])
  const animFrameRef = useRef<number>(0)
  const [selectedLine, setSelectedLine] = useState<string | null>(null)

  useEffect(() => {
    injectDroneStyles()

    if (!mapContainer.current || mapRef.current) return

    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: 'https://tiles.openfreemap.org/styles/dark',
      center: [69.28, 41.33],
      zoom: 10,
    })

    mapRef.current = map
    map.addControl(new maplibregl.NavigationControl(), 'top-right')

    map.on('load', () => {
      // Group towers by line
      const lineGroups: Record<string, typeof towers> = {}
      towers.forEach((t) => {
        if (!lineGroups[t.line_id]) lineGroups[t.line_id] = []
        lineGroups[t.line_id].push(t)
      })

      // Draw power lines + animated dash
      Object.entries(lineGroups).forEach(([lineId, lineTowers]) => {
        const sorted = [...lineTowers].sort((a, b) => a.number - b.number)
        const coords = sorted.map((t) => [t.longitude, t.latitude] as [number, number])

        map.addSource(`line-${lineId}`, {
          type: 'geojson',
          data: {
            type: 'Feature',
            geometry: { type: 'LineString', coordinates: coords },
            properties: {},
          },
        })

        // Outer glow
        map.addLayer({
          id: `line-glow2-${lineId}`,
          type: 'line',
          source: `line-${lineId}`,
          paint: {
            'line-color': '#3b82f6',
            'line-width': 16,
            'line-blur': 12,
            'line-opacity': 0.25,
          },
        })

        // Inner glow
        map.addLayer({
          id: `line-glow-${lineId}`,
          type: 'line',
          source: `line-${lineId}`,
          paint: {
            'line-color': '#60a5fa',
            'line-width': 6,
            'line-blur': 4,
            'line-opacity': 0.5,
          },
        })

        // Main line
        map.addLayer({
          id: `line-main-${lineId}`,
          type: 'line',
          source: `line-${lineId}`,
          paint: {
            'line-color': '#93c5fd',
            'line-width': 2,
            'line-opacity': 1,
          },
        })

        // Animated dashed overlay
        map.addLayer({
          id: `line-dash-${lineId}`,
          type: 'line',
          source: `line-${lineId}`,
          paint: {
            'line-color': '#ffffff',
            'line-width': 1.5,
            'line-opacity': 0.6,
            'line-dasharray': [3, 6],
          },
        })
      })

      // Tower markers
      towers.forEach((tower) => {
        const el = document.createElement('div')
        el.style.cssText = `
          width: 16px;
          height: 16px;
          border-radius: 50%;
          background: ${statusColor[tower.status]};
          border: 2.5px solid rgba(255,255,255,0.5);
          cursor: pointer;
          box-shadow: 0 0 12px ${statusColor[tower.status]}cc, 0 0 4px ${statusColor[tower.status]};
          transition: transform 0.15s;
        `
        el.addEventListener('mouseenter', () => { el.style.transform = 'scale(1.5)' })
        el.addEventListener('mouseleave', () => { el.style.transform = 'scale(1)' })

        const line = powerLines.find((l) => l.id === tower.line_id)
        const popup = new maplibregl.Popup({
          closeButton: true,
          closeOnClick: false,
          maxWidth: '260px',
        }).setHTML(`
          <div style="background:#1e293b;border:1px solid #334155;border-radius:10px;padding:12px;color:#f1f5f9;font-family:system-ui">
            <div style="font-weight:600;font-size:14px;margin-bottom:4px">⚡ Опора №${tower.number}</div>
            <div style="font-size:12px;color:#94a3b8;margin-bottom:8px">${line?.name ?? ''} · ${line?.voltage ?? ''}</div>
            <div style="display:flex;align-items:center;gap:6px">
              <div style="width:8px;height:8px;border-radius:50%;background:${statusColor[tower.status]};box-shadow:0 0 6px ${statusColor[tower.status]}"></div>
              <span style="font-size:12px;font-weight:600;color:${statusColor[tower.status]}">
                ${{ normal: 'Норма', warning: 'Предупреждение', critical: 'Критично' }[tower.status]}
              </span>
            </div>
            <div style="font-size:11px;color:#64748b;margin-top:6px">
              📍 ${tower.latitude.toFixed(5)}°N, ${tower.longitude.toFixed(5)}°E
            </div>
          </div>
        `)

        const marker = new maplibregl.Marker({ element: el })
          .setLngLat([tower.longitude, tower.latitude])
          .setPopup(popup)
          .addTo(map)

        markersRef.current.push(marker)
      })

      // --- Drone animation per line ---
      const droneColors = ['#06b6d4', '#a855f7', '#f59e0b']

      Object.entries(lineGroups).forEach(([_lineId, lineTowers], lineIdx) => {
        const sorted = [...lineTowers].sort((a, b) => a.number - b.number)
        const path = sorted.map((t) => [t.longitude, t.latitude])
        if (path.length < 2) return

        const color = droneColors[lineIdx % droneColors.length]
        const droneEl = createDroneEl(color)
        const droneMarker = new maplibregl.Marker({ element: droneEl, anchor: 'center' })
          .setLngLat([path[0][0], path[0][1]])
          .addTo(map)

        droneMarkersRef.current.push(droneMarker)

        // Store path + timing on element
        ;(droneEl as any)._path = path
        ;(droneEl as any)._offset = lineIdx * 0.33
        ;(droneEl as any)._marker = droneMarker
      })

      // Animation loop for drones
      const startTime = performance.now()
      const speed = 0.000035 // degrees/ms ≈ ~3m/s at this scale

      function animateDrones() {
        const elapsed = (performance.now() - startTime) * speed

        droneMarkersRef.current.forEach((marker) => {
          const el = marker.getElement()
          const path: number[][] = (el as any)._path
          const offset: number = (el as any)._offset ?? 0
          if (!path || path.length < 2) return

          // Total path length
          let totalLen = 0
          const segLens: number[] = []
          for (let s = 0; s < path.length - 1; s++) {
            const dx = path[s + 1][0] - path[s][0]
            const dy = path[s + 1][1] - path[s][1]
            const len = Math.sqrt(dx * dx + dy * dy)
            segLens.push(len)
            totalLen += len
          }

          const t = ((elapsed + offset) % 1) * totalLen
          let acc = 0
          let lng = path[0][0]
          let lat = path[0][1]
          for (let s = 0; s < path.length - 1; s++) {
            if (t <= acc + segLens[s]) {
              const lt = (t - acc) / segLens[s]
              lng = path[s][0] + (path[s + 1][0] - path[s][0]) * lt
              lat = path[s][1] + (path[s + 1][1] - path[s][1]) * lt
              break
            }
            acc += segLens[s]
          }

          marker.setLngLat([lng, lat])
        })

        animFrameRef.current = requestAnimationFrame(animateDrones)
      }

      animateDrones()

      // Animate dash offset
      let dashOffset = 0
      function animateDash() {
        dashOffset = (dashOffset + 1) % 100
        Object.keys(lineGroups).forEach((lineId) => {
          if (!map.getLayer(`line-dash-${lineId}`)) return
          map.setPaintProperty(`line-dash-${lineId}`, 'line-dasharray', [
            3, 6,
          ])
        })
      }
      setInterval(animateDash, 100)
    })

    return () => {
      cancelAnimationFrame(animFrameRef.current)
      markersRef.current = []
      droneMarkersRef.current = []
      map.remove()
      mapRef.current = null
    }
  }, [])

  const flyToLine = (lineId: string) => {
    setSelectedLine(lineId)
    const lineTowers = towers.filter((t) => t.line_id === lineId)
    if (!lineTowers.length || !mapRef.current) return

    const lats = lineTowers.map((t) => t.latitude)
    const lngs = lineTowers.map((t) => t.longitude)
    const bounds = new maplibregl.LngLatBounds(
      [Math.min(...lngs) - 0.05, Math.min(...lats) - 0.05],
      [Math.max(...lngs) + 0.05, Math.max(...lats) + 0.05]
    )
    mapRef.current.fitBounds(bounds, { padding: 60, duration: 1200 })
  }

  return (
    <div className="flex h-full" style={{ height: 'calc(100vh - 0px)' }}>
      {/* Left panel */}
      <div
        className="w-72 flex-shrink-0 border-r border-slate-700/50 p-4 overflow-y-auto"
        style={{ backgroundColor: 'var(--bg-secondary)' }}
      >
        <h2 className="text-slate-100 font-semibold mb-1">Линии электропередачи</h2>
        <p className="text-xs text-slate-500 mb-4">Нажмите для перехода к линии</p>
        <div className="space-y-3">
          {powerLines.map((line) => {
            const lineTowers = towers.filter((t) => t.line_id === line.id)
            const critCount = lineTowers.filter((t) => t.status === 'critical').length
            const warnCount = lineTowers.filter((t) => t.status === 'warning').length

            return (
              <button
                key={line.id}
                onClick={() => flyToLine(line.id)}
                className={cn(
                  'w-full text-left p-3 rounded-xl border transition-all duration-200',
                  selectedLine === line.id
                    ? 'bg-blue-600/20 border-blue-500/60 shadow-lg shadow-blue-500/10'
                    : 'bg-slate-800/60 border-slate-700/50 hover:border-slate-600 hover:bg-slate-800'
                )}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="text-sm font-medium text-slate-100 leading-tight pr-2">
                    {line.name}
                  </div>
                  <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium flex-shrink-0', lineStatusBadge[line.status])}>
                    {lineStatusLabel[line.status]}
                  </span>
                </div>
                <div className="text-xs text-slate-400">
                  <div>{line.length_km} км · {line.towers_count} опор · {line.voltage}</div>
                  <div className="flex gap-3 mt-1.5">
                    {critCount > 0 && (
                      <span className="text-red-400 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-400 inline-block" />
                        {critCount} крит.
                      </span>
                    )}
                    {warnCount > 0 && (
                      <span className="text-yellow-400 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 inline-block" />
                        {warnCount} пред.
                      </span>
                    )}
                    {critCount === 0 && warnCount === 0 && (
                      <span className="text-green-400 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-green-400 inline-block" />
                        Все в норме
                      </span>
                    )}
                  </div>
                </div>
              </button>
            )
          })}
        </div>

        {/* Legend */}
        <div className="mt-5 pt-4 border-t border-slate-700/50">
          <div className="text-xs text-slate-500 uppercase tracking-wider mb-3">Статус опор</div>
          <div className="space-y-2">
            {[
              { color: '#10b981', label: 'Норма' },
              { color: '#f59e0b', label: 'Предупреждение' },
              { color: '#ef4444', label: 'Критично' },
            ].map(({ color, label }) => (
              <div key={label} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ background: color, boxShadow: `0 0 6px ${color}` }} />
                <span className="text-xs text-slate-400">{label}</span>
              </div>
            ))}
          </div>

          <div className="mt-3 pt-3 border-t border-slate-700/50">
            <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Дроны-инспекторы</div>
            {[
              { color: '#06b6d4', label: 'ЛЭП-220kV' },
              { color: '#a855f7', label: 'ЛЭП-110kV' },
              { color: '#f59e0b', label: 'ЛЭП-35kV' },
            ].map(({ color, label }) => (
              <div key={label} className="flex items-center gap-2 mb-1.5">
                <div className="text-sm" style={{ color }}>⬡</div>
                <span className="text-xs text-slate-400">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Map */}
      <div ref={mapContainer} className="flex-1" />
    </div>
  )
}
