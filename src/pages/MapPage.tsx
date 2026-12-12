import { useEffect, useRef, useState, useCallback } from 'react'
import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { towers, powerLines, defects, type Tower } from '@/data/mockData'
import {
  Play, Square, CheckCircle2, AlertTriangle, Loader2,
  Layers2, Box, Radio, Navigation, Zap, RotateCcw, Satellite,
} from 'lucide-react'
import { cn } from '@/utils/cn'

// ─── Types ───────────────────────────────────────────────────────────────────

type MapView = '2d' | '3d' | 'satellite'
type InspState = 'idle' | 'active' | 'done'

interface DroneMsg {
  id: string
  tower: Tower
  status: 'flying' | 'scanning' | 'defect' | 'ok'
  defectType?: string
  rawType?: 'physical' | 'thermal' | 'corrosion'
  timestamp: string
}

// ─── Constants ────────────────────────────────────────────────────────────────

const DRONE_BASE: [number, number] = [69.340, 41.302]

const DARK_STYLE = 'https://tiles.openfreemap.org/styles/dark'
const SAT_STYLE = {
  version: 8 as const,
  sources: {
    esri: {
      type: 'raster' as const,
      tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
      tileSize: 256,
      maxzoom: 19,
      attribution: '© Esri, Maxar, Earthstar Geographics',
    },
  },
  layers: [{ id: 'esri-satellite', type: 'raster' as const, source: 'esri' }],
}

function setupRouteLayer(map: maplibregl.Map) {
  if (map.getSource('drone-route')) return
  map.addSource('drone-route', {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: [] },
  })
  map.addLayer({ id: 'route-glow', type: 'line', source: 'drone-route',
    paint: { 'line-color': '#06b6d4', 'line-width': 10, 'line-blur': 14, 'line-opacity': 0.2 } })
  map.addLayer({ id: 'route-line', type: 'line', source: 'drone-route',
    paint: { 'line-color': '#22d3ee', 'line-width': 2, 'line-opacity': 0.9, 'line-dasharray': [6, 4] } })
}

function setRouteCoords(map: maplibregl.Map, coords: [number, number][]) {
  const src = map.getSource('drone-route') as maplibregl.GeoJSONSource | undefined
  if (!src) return
  src.setData({
    type: 'Feature',
    geometry: { type: 'LineString', coordinates: coords },
    properties: {},
  } as maplibregl.GeoJSONSourceSpecification['data'])
}

const statusColor: Record<Tower['status'], string> = {
  normal: '#10b981',
  warning: '#f59e0b',
  critical: '#ef4444',
}

const lineColor: Record<string, string> = {
  'line-1': '#3b82f6',
  'line-2': '#a855f7',
  'line-3': '#f59e0b',
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getTowerDefect(tower: Tower): { hasDefect: boolean; type?: string; rawType?: 'physical' | 'thermal' | 'corrosion' } {
  const active = defects.filter(d => d.tower_id === tower.id && d.status !== 'resolved')
  if (active.length > 0) {
    const d = active[0]
    return {
      hasDefect: true,
      rawType: d.type,
      type: d.type === 'thermal' ? 'Темп. аномалия' : d.type === 'corrosion' ? 'Коррозия' : 'Физ. дефект',
    }
  }
  if (tower.status === 'critical') return { hasDefect: true, rawType: 'physical', type: 'Критич. дефект' }
  return { hasDefect: false }
}

function towerLineName(tower: Tower): string {
  return powerLines.find(l => l.id === tower.line_id)?.name ?? ''
}

// ─── Tower Marker ─────────────────────────────────────────────────────────────

const TOWER_SVG = `<svg width="14" height="15" viewBox="0 0 14 15" fill="none" stroke="white" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
  <line x1="7" y1="1" x2="7" y2="13"/>
  <line x1="1.5" y1="3.5" x2="12.5" y2="3.5"/>
  <line x1="3" y1="6.5" x2="11" y2="6.5"/>
  <line x1="7" y1="11.5" x2="3.5" y2="14"/>
  <line x1="7" y1="11.5" x2="10.5" y2="14"/>
  <circle cx="1.5" cy="3.5" r="1" fill="white" stroke="none"/>
  <circle cx="12.5" cy="3.5" r="1" fill="white" stroke="none"/>
  <circle cx="3" cy="6.5" r="0.8" fill="white" stroke="none"/>
  <circle cx="11" cy="6.5" r="0.8" fill="white" stroke="none"/>
</svg>`

function updateTowerEl(el: HTMLDivElement, tower: Tower, selected: boolean, current: boolean) {
  const color = statusColor[tower.status]
  if (!el.dataset.ready) {
    el.dataset.ready = '1'
    el.style.cssText = `
      width:30px; height:30px; border-radius:50%;
      cursor:pointer; display:flex; align-items:center; justify-content:center;
      user-select:none;
      transition:box-shadow 0.25s ease, border-color 0.25s ease, background 0.25s ease;
    `
    el.innerHTML = TOWER_SVG
  }
  el.style.background = current
    ? `radial-gradient(circle, ${color}, ${color}cc)`
    : selected
    ? `radial-gradient(circle, ${color}ee, ${color}99)`
    : `radial-gradient(circle, ${color}cc, ${color}77)`
  el.style.border = current
    ? `2.5px solid #06b6d4`
    : selected
    ? `2.5px solid #3b82f6`
    : `2px solid rgba(255,255,255,0.4)`
  el.style.boxShadow = current
    ? `0 0 0 6px rgba(6,182,212,0.2), 0 0 18px ${color}bb`
    : selected
    ? `0 0 0 5px rgba(59,130,246,0.25), 0 2px 10px rgba(0,0,0,0.5)`
    : `0 2px 6px rgba(0,0,0,0.4), 0 0 8px ${color}44`
  el.style.animation = current ? 'towerPulse 1.2s ease-in-out infinite' : ''
}

// ─── Drone Base Dock ──────────────────────────────────────────────────────────

function createBaseDockEl(): HTMLDivElement {
  const el = document.createElement('div')
  el.title = 'DJI Dock — База дрона (перетащите для смены позиции)'
  el.style.cssText = 'cursor:grab; z-index:50;'
  el.innerHTML = `
    <div style="
      width:46px; height:46px; border-radius:10px;
      background:rgba(10,16,30,0.92);
      border:2px solid #f59e0b;
      box-shadow:0 0 0 4px rgba(245,158,11,0.15), 0 4px 16px rgba(0,0,0,0.6);
      display:flex; flex-direction:column; align-items:center; justify-content:center; gap:2px;
    ">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <!-- DJI Dock: platform base -->
        <rect x="2" y="13" width="20" height="6" rx="1.5"/>
        <!-- Landing legs -->
        <line x1="6" y1="19" x2="5" y2="22"/>
        <line x1="18" y1="19" x2="19" y2="22"/>
        <!-- Helipad H -->
        <line x1="8" y1="10" x2="8" y2="13"/>
        <line x1="16" y1="10" x2="16" y2="13"/>
        <line x1="8" y1="11.5" x2="16" y2="11.5"/>
        <!-- Signal lines -->
        <path d="M11 7 Q12 5 13 7" stroke-width="1.5" fill="none"/>
        <path d="M9.5 5.5 Q12 2 14.5 5.5" stroke-width="1.5" fill="none"/>
      </svg>
      <span style="font-size:7px;color:#f59e0b;font-weight:700;letter-spacing:0.5px;">БАЗА</span>
    </div>
  `
  return el
}

// ─── Inspection Drone ─────────────────────────────────────────────────────────

function createInspDroneEl(): HTMLDivElement {
  const el = document.createElement('div')
  el.style.cssText = 'pointer-events:none; z-index:200;'
  el.innerHTML = `
    <div style="width:48px;height:48px;position:relative;display:flex;align-items:center;justify-content:center;">
      <div style="
        position:absolute;width:48px;height:48px;border-radius:50%;
        background:rgba(6,182,212,0.07);border:1.5px solid rgba(6,182,212,0.3);
        animation:droneRing 1.6s ease-out infinite;
      "></div>
      <div style="
        width:34px;height:34px;border-radius:50%;
        background:linear-gradient(135deg,#0ea5e9,#06b6d4);
        display:flex;align-items:center;justify-content:center;
        box-shadow:0 0 22px rgba(6,182,212,0.75),0 0 6px rgba(0,0,0,0.5);
        position:relative;z-index:1;
      ">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <!-- Quadcopter body -->
          <circle cx="12" cy="12" r="2.5" fill="white" fill-opacity="0.3"/>
          <!-- 4 diagonal arms -->
          <line x1="10.2" y1="10.2" x2="6.5" y2="6.5"/>
          <line x1="13.8" y1="10.2" x2="17.5" y2="6.5"/>
          <line x1="10.2" y1="13.8" x2="6.5" y2="17.5"/>
          <line x1="13.8" y1="13.8" x2="17.5" y2="17.5"/>
          <!-- 4 rotors -->
          <circle cx="5.5" cy="5.5" r="2.5"/>
          <circle cx="18.5" cy="5.5" r="2.5"/>
          <circle cx="5.5" cy="18.5" r="2.5"/>
          <circle cx="18.5" cy="18.5" r="2.5"/>
        </svg>
      </div>
    </div>
  `
  return el
}

function injectStyles() {
  if (document.getElementById('map-anim-styles')) return
  const s = document.createElement('style')
  s.id = 'map-anim-styles'
  s.textContent = `
    @keyframes droneRing {
      0% { transform:scale(0.85); opacity:0.9; }
      100% { transform:scale(2.5); opacity:0; }
    }
    @keyframes towerPulse {
      0%,100% { box-shadow:0 0 0 6px rgba(6,182,212,0.25),0 0 20px currentColor; }
      50% { box-shadow:0 0 0 10px rgba(6,182,212,0.1),0 0 30px currentColor; }
    }
    @keyframes basePulse {
      0%,100% { box-shadow:0 0 0 4px rgba(245,158,11,0.15),0 4px 16px rgba(0,0,0,0.6); }
      50% { box-shadow:0 0 0 8px rgba(245,158,11,0.08),0 4px 20px rgba(245,158,11,0.3); }
    }
  `
  document.head.appendChild(s)
}

// ─── Aerial Photo ─────────────────────────────────────────────────────────────

let _svgId = 0
function DefectSVG({ rawType, color }: { rawType?: 'physical' | 'thermal' | 'corrosion'; color: string }) {
  const id = useRef(`ds${++_svgId}`).current
  if (rawType === 'corrosion') {
    // Close-up of corroded metal joints on tower
    return (
      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 320 110" preserveAspectRatio="xMidYMid slice">
        <rect width="320" height="110" fill="#18181b"/>
        {/* Steel background texture */}
        {[0,1,2,3,4,5,6,7,8,9].map(i => (
          <rect key={i} x={i*36} y="0" width="18" height="110" fill="#1f2937" opacity="0.5"/>
        ))}
        {/* Tower structural members */}
        <rect x="145" y="0" width="30" height="110" fill="#374151" rx="2"/>
        <rect x="50" y="38" width="220" height="14" fill="#374151" rx="2"/>
        <rect x="80" y="62" width="160" height="12" fill="#2d3748" rx="2"/>
        {/* Rust blotches on main vertical */}
        <ellipse cx="155" cy="30" rx="12" ry="8" fill="#b45309" opacity="0.9"/>
        <ellipse cx="162" cy="38" rx="9" ry="6" fill="#92400e" opacity="0.85"/>
        <ellipse cx="150" cy="50" rx="11" ry="7" fill="#d97706" opacity="0.75"/>
        <ellipse cx="165" cy="60" rx="8" ry="5" fill="#b45309" opacity="0.8"/>
        <ellipse cx="152" cy="72" rx="10" ry="6" fill="#78350f" opacity="0.9"/>
        {/* Rust on horizontal member */}
        <ellipse cx="110" cy="44" rx="18" ry="5" fill="#b45309" opacity="0.7"/>
        <ellipse cx="195" cy="46" rx="14" ry="4" fill="#92400e" opacity="0.75"/>
        <ellipse cx="230" cy="43" rx="10" ry="4" fill="#d97706" opacity="0.65"/>
        {/* Rust spots/pitting */}
        {[[100,32],[120,70],[200,32],[240,68],[170,85],[90,52],[260,50]].map(([cx,cy],i) => (
          <circle key={i} cx={cx} cy={cy} r={3+i%3} fill="#92400e" opacity="0.6"/>
        ))}
        {/* Annotation box */}
        <rect x="40" y="20" width="240" height="72" rx="4" fill="#f59e0b" fillOpacity="0.08" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="6,3"/>
        <text x="48" y="16" fill="#f59e0b" fontSize="8" fontFamily="monospace">CORROSION DETECTED</text>
      </svg>
    )
  }
  if (rawType === 'physical') {
    // Overhead view of power line with broken/sagging conductor
    return (
      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 320 110" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id={`${id}gd`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#14291a"/>
            <stop offset="100%" stopColor="#1a2010"/>
          </linearGradient>
        </defs>
        <rect width="320" height="110" fill={`url(#${id}gd)`}/>
        {/* Ground texture */}
        {[[20,80],[60,90],[100,75],[150,88],[200,78],[260,92],[300,82]].map(([x,y],i) => (
          <ellipse key={i} cx={x} cy={y} rx={8+i%5} ry="3" fill="#1f3a22" opacity="0.6"/>
        ))}
        {/* Tower silhouettes at left and right */}
        <rect x="18" y="10" width="8" height="90" fill="#374151" opacity="0.9"/>
        <rect x="4" y="28" width="36" height="6" fill="#374151" opacity="0.9"/>
        <rect x="8" y="38" width="28" height="5" fill="#2d3748" opacity="0.9"/>
        <rect x="294" y="10" width="8" height="90" fill="#374151" opacity="0.9"/>
        <rect x="280" y="28" width="36" height="6" fill="#374151" opacity="0.9"/>
        <rect x="284" y="38" width="28" height="5" fill="#2d3748" opacity="0.9"/>
        {/* Intact wires on top */}
        <path d="M22 31 Q160 29 298 31" stroke={color} strokeWidth="1.5" fill="none" opacity="0.5"/>
        {/* Broken conductor — left intact portion */}
        <path d="M22 43 L130 43" stroke={color} strokeWidth="2" fill="none"/>
        {/* Break gap with jagged ends */}
        <path d="M130 43 L136 39 L140 46 L144 41 L148 43" stroke="#ef4444" strokeWidth="2" fill="none"/>
        {/* Right side drooping/sagging due to break */}
        <path d="M148 43 Q200 70 298 41" stroke={color} strokeWidth="2" fill="none" strokeDasharray="4,2"/>
        {/* Third wire intact */}
        <path d="M22 55 Q160 53 298 55" stroke={color} strokeWidth="1.5" fill="none" opacity="0.5"/>
        {/* Break highlight circle */}
        <circle cx="139" cy="43" r="14" fill="#ef4444" fillOpacity="0.15" stroke="#ef4444" strokeWidth="1.5" strokeDasharray="4,3"/>
        {/* Spark effect */}
        {[[133,38],[137,48],[143,36],[146,45]].map(([x,y],i) => (
          <line key={i} x1={x} y1={y} x2={x+(i%2?2:-2)} y2={y+(i>1?-3:3)} stroke="#fbbf24" strokeWidth="1.5"/>
        ))}
        <text x="8" y="8" fill="#ef4444" fontSize="8" fontFamily="monospace">CONDUCTOR BREAK</text>
      </svg>
    )
  }
  if (rawType === 'thermal') {
    // False-color thermal camera view
    return (
      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 320 110" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id={`${id}hs`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff"/>
            <stop offset="20%" stopColor="#fef08a"/>
            <stop offset="45%" stopColor="#f97316"/>
            <stop offset="70%" stopColor="#dc2626"/>
            <stop offset="100%" stopColor="#7c3aed" stopOpacity="0"/>
          </radialGradient>
          <linearGradient id={`${id}tb`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0f172a"/>
            <stop offset="50%" stopColor="#1e1b4b"/>
            <stop offset="100%" stopColor="#0c1a2e"/>
          </linearGradient>
        </defs>
        <rect width="320" height="110" fill={`url(#${id}tb)`}/>
        {/* Cool background structure — tower in cold blue */}
        <rect x="145" y="0" width="28" height="110" fill="#1d4ed8" opacity="0.3"/>
        <rect x="55" y="35" width="210" height="12" fill="#1d4ed8" opacity="0.3"/>
        <rect x="80" y="58" width="160" height="10" fill="#1e40af" opacity="0.25"/>
        {/* Warm spots on the structure */}
        <ellipse cx="159" cy="41" rx="22" ry="14" fill="#7c3aed" opacity="0.5"/>
        <ellipse cx="159" cy="41" rx="14" ry="9" fill="#dc2626" opacity="0.6"/>
        {/* Main hotspot */}
        <ellipse cx="159" cy="41" rx="28" ry="18" fill={`url(#${id}hs)`} opacity="0.95"/>
        {/* Secondary warm area */}
        <ellipse cx="140" cy="38" rx="8" ry="5" fill="#f97316" opacity="0.4"/>
        <ellipse cx="178" cy="44" rx="6" ry="4" fill="#f59e0b" opacity="0.35"/>
        {/* Temperature color scale on right */}
        <defs>
          <linearGradient id={`${id}sc`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff"/>
            <stop offset="25%" stopColor="#fef08a"/>
            <stop offset="50%" stopColor="#f97316"/>
            <stop offset="75%" stopColor="#dc2626"/>
            <stop offset="100%" stopColor="#1d4ed8"/>
          </linearGradient>
        </defs>
        <rect x="302" y="10" width="10" height="90" fill={`url(#${id}sc)`} rx="2"/>
        <text x="299" y="8" fill="#94a3b8" fontSize="7" fontFamily="monospace">+°C</text>
        <text x="299" y="105" fill="#94a3b8" fontSize="7" fontFamily="monospace">-°C</text>
        {/* Crosshair on hotspot */}
        <line x1="149" y1="41" x2="169" y2="41" stroke="#fbbf24" strokeWidth="0.8" opacity="0.8"/>
        <line x1="159" y1="31" x2="159" y2="51" stroke="#fbbf24" strokeWidth="0.8" opacity="0.8"/>
        <text x="8" y="8" fill="#f97316" fontSize="8" fontFamily="monospace">THERMAL ANOMALY</text>
      </svg>
    )
  }
  // OK / normal — clean aerial view
  return (
    <svg className="absolute inset-0 w-full h-full" viewBox="0 0 320 110" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={`${id}ok`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#14291a"/>
          <stop offset="100%" stopColor="#1a3020"/>
        </linearGradient>
      </defs>
      <rect width="320" height="110" fill={`url(#${id}ok)`}/>
      {[0,1,2,3,4,5,6,7,8,9,10].map(i => (
        <line key={`v${i}`} x1={i*32} y1="0" x2={i*32} y2="110" stroke="#fff" strokeWidth="0.3" opacity="0.07"/>
      ))}
      {[0,1,2,3,4].map(i => (
        <line key={`h${i}`} x1="0" y1={i*28} x2="320" y2={i*28} stroke="#fff" strokeWidth="0.3" opacity="0.07"/>
      ))}
      <line x1="0" y1="40" x2="320" y2="38" stroke={color} strokeWidth="2" opacity="0.85"/>
      <line x1="0" y1="52" x2="320" y2="50" stroke={color} strokeWidth="1.5" opacity="0.7"/>
      <rect x="148" y="6" width="22" height="96" fill="#374151" opacity="0.8" rx="2"/>
      <rect x="60" y="32" width="200" height="11" fill="#475569" opacity="0.8" rx="2"/>
      <rect x="82" y="48" width="156" height="9" fill="#374151" opacity="0.7" rx="2"/>
      <circle cx="148" cy="37" r="2.5" fill={color} opacity="0.9"/>
      <circle cx="170" cy="37" r="2.5" fill={color} opacity="0.9"/>
      <circle cx="82" cy="52" r="2" fill={color} opacity="0.8"/>
      <circle cx="238" cy="52" r="2" fill={color} opacity="0.8"/>
    </svg>
  )
}

// InsPLAD dataset — real UAV inspection photos (locally hosted, 3 cols × 5 rows grid)
// Row 0: wire/conductor close-ups  Row 1: structural brackets/connectors
// Row 2: tower base + components   Row 3: glass insulators + wire bundles
const INSPLAD = '/insp/grid_det.png'

function insLADStyle(col: number, row: number) {
  const x = col === 0 ? 0 : col === 1 ? 50 : 100
  const y = [0, 25, 50, 75, 100][row] ?? 0
  return {
    backgroundImage: `url(${INSPLAD})`,
    backgroundSize: '300% 500%',
    backgroundPosition: `${x}% ${y}%`,
    backgroundRepeat: 'no-repeat' as const,
  }
}

function getInspLADCell(hasDefect: boolean, rawType: 'physical' | 'thermal' | 'corrosion' | undefined, towerNum: number) {
  const col = (towerNum - 1) % 3
  if (!hasDefect)              return { col, row: 0 }  // wire overview — green-boxed normal detections
  if (rawType === 'corrosion') return { col, row: 2 }  // tower base/structural metal — corrosion shots
  if (rawType === 'physical')  return { col, row: 1 }  // bracket/connector damage shots
  if (rawType === 'thermal')   return { col, row: 3 }  // insulator close-ups (thermal anomaly on insulators)
  return { col, row: 2 }
}

function AerialPhoto({ tower, hasDefect, defectType, rawType }: {
  tower: Tower; hasDefect: boolean; defectType?: string; rawType?: 'physical' | 'thermal' | 'corrosion'
}) {
  const color = statusColor[tower.status]
  const [imgFailed, setImgFailed] = useState(false)
  const { col, row } = getInspLADCell(hasDefect, rawType, tower.number)

  return (
    <div className="relative rounded-lg overflow-hidden border border-slate-700/40 mt-2" style={{ height: 110 }}>
      {/* SVG fallback (shown if local image fails) */}
      <DefectSVG rawType={hasDefect ? rawType : undefined} color={color} />

      {/* Real InsPLAD photo — CSS sprite crop from local file */}
      {!imgFailed && (
        <>
          <img src={INSPLAD} alt="" aria-hidden
            className="absolute w-0 h-0 opacity-0 pointer-events-none"
            onError={() => setImgFailed(true)}
          />
          <div className="absolute inset-0" style={{ ...insLADStyle(col, row) }} />
        </>
      )}

      {/* HUD overlay */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Corner brackets */}
        <div className="absolute top-1.5 left-1.5 w-4 h-4 border-t-2 border-l-2 border-cyan-400/70 rounded-tl"/>
        <div className="absolute top-1.5 right-1.5 w-4 h-4 border-t-2 border-r-2 border-cyan-400/70 rounded-tr"/>
        <div className="absolute bottom-1.5 left-1.5 w-4 h-4 border-b-2 border-l-2 border-cyan-400/70 rounded-bl"/>
        <div className="absolute bottom-1.5 right-1.5 w-4 h-4 border-b-2 border-r-2 border-cyan-400/70 rounded-br"/>

        {/* Top-left: tower info */}
        <div className="absolute top-2 left-6 drop-shadow-sm">
          <div className="text-xs font-mono leading-tight text-white/90 font-semibold drop-shadow">OПР-{tower.number}  {towerLineName(tower).split(' ')[0]}</div>
          <div className="text-xs font-mono text-cyan-300/70">ALT 85M · {rawType === 'thermal' ? 'IR THERMAL' : '4K RGB'}</div>
        </div>

        {/* Defect badge */}
        {hasDefect && (
          <div className="absolute top-2 right-6 bg-red-600 text-white text-xs font-bold rounded px-1.5 py-0.5 drop-shadow">
            {defectType ?? 'ДЕФЕКТ'}
          </div>
        )}

        {/* Bottom: metadata */}
        <div className="absolute bottom-2 left-6 right-6 flex justify-between items-end">
          <div className="text-xs font-mono text-cyan-300/80 drop-shadow">DJI Matrice 4T</div>
          <div className={cn('text-xs font-mono drop-shadow', hasDefect ? 'text-red-400' : 'text-green-400')}>
            {hasDefect ? '⚠ DEFECT' : '✓ CLEAR'}
          </div>
        </div>

        {/* Red scan frame for defects */}
        {hasDefect && (
          <div className="absolute inset-0 rounded-lg border-2 border-red-500/40"/>
        )}
      </div>
    </div>
  )
}

// ─── Message Card ─────────────────────────────────────────────────────────────

function MessageCard({ msg }: { msg: DroneMsg }) {
  return (
    <div className={cn(
      'rounded-xl p-3 border transition-all',
      msg.status === 'defect'
        ? 'bg-amber-500/10 border-amber-500/30'
        : msg.status === 'ok'
        ? 'bg-green-500/10 border-green-500/20'
        : 'bg-slate-800/60 border-slate-700/50'
    )}>
      <div className="flex items-start justify-between gap-2 mb-1">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-slate-200">Опора №{msg.tower.number}</div>
          <div className="text-xs text-slate-500 truncate">{towerLineName(msg.tower)}</div>
        </div>
        <div className="shrink-0">
          {msg.status === 'flying' && (
            <span className="flex items-center gap-1 text-xs text-blue-400">
              <Navigation size={11} className="animate-pulse" />В полёте
            </span>
          )}
          {msg.status === 'scanning' && (
            <span className="flex items-center gap-1 text-xs text-cyan-400">
              <Loader2 size={11} className="animate-spin" />Сканирование
            </span>
          )}
          {msg.status === 'defect' && (
            <span className="flex items-center gap-1 text-xs text-amber-400 font-semibold">
              <AlertTriangle size={11} />Дефект
            </span>
          )}
          {msg.status === 'ok' && (
            <span className="flex items-center gap-1 text-xs text-green-400 font-semibold">
              <CheckCircle2 size={11} />Норма
            </span>
          )}
        </div>
      </div>

      {(msg.status === 'defect' || msg.status === 'ok') && (
        <AerialPhoto
          tower={msg.tower}
          hasDefect={msg.status === 'defect'}
          defectType={msg.defectType}
          rawType={msg.rawType}
        />
      )}

      <div className="text-xs text-slate-600 mt-1.5">{msg.timestamp}</div>
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function MapPage() {
  const mapContainer = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const towerMarkersRef = useRef<Map<string, { marker: maplibregl.Marker; el: HTMLDivElement }>>(new Map())
  const droneMarkerRef = useRef<maplibregl.Marker | null>(null)
  const droneElRef = useRef<HTMLDivElement | null>(null)
  const dronePositionRef = useRef<[number, number]>([...DRONE_BASE] as [number, number])
  const droneBaseRef = useRef<[number, number]>([...DRONE_BASE] as [number, number])
  const animRef = useRef<number>(0)
  const inspRef = useRef<{ queue: Tower[]; idx: number; active: boolean }>({ queue: [], idx: 0, active: false })
  const timeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([])

  const routeCoordsRef = useRef<[number, number][]>([])

  const [mapView, setMapView] = useState<MapView>('2d')
  const currentStyleRef = useRef<'dark' | 'satellite'>('dark')
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [inspState, setInspState] = useState<InspState>('idle')
  const [messages, setMessages] = useState<DroneMsg[]>([])
  const [currentIdx, setCurrentIdx] = useState(-1)

  // ─── Fly drone animation ──────────────────────────────────────────────────

  const flyTo = useCallback((lng: number, lat: number, duration: number, onDone: () => void) => {
    cancelAnimationFrame(animRef.current)
    const start: [number, number] = [...dronePositionRef.current] as [number, number]
    const t0 = performance.now()

    function step(now: number) {
      const t = Math.min((now - t0) / duration, 1)
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
      const curLng = start[0] + (lng - start[0]) * e
      const curLat = start[1] + (lat - start[1]) * e
      dronePositionRef.current = [curLng, curLat]
      droneMarkerRef.current?.setLngLat([curLng, curLat])
      if (t < 1) {
        animRef.current = requestAnimationFrame(step)
      } else {
        onDone()
      }
    }
    animRef.current = requestAnimationFrame(step)
  }, [])

  // ─── Inspection step runner ───────────────────────────────────────────────

  const runStep = useCallback(() => {
    const { queue, idx, active } = inspRef.current
    if (!active) return

    if (idx >= queue.length) {
      // Fly back to base
      const [baseLng, baseLat] = droneBaseRef.current
      flyTo(baseLng, baseLat, 4000, () => {
        inspRef.current.active = false
        if (droneElRef.current) droneElRef.current.style.display = 'none'
        routeCoordsRef.current = []
        if (mapRef.current) setRouteCoords(mapRef.current, [])
        setInspState('done')
        setCurrentIdx(-1)
      })
      return
    }

    const tower = queue[idx]
    setCurrentIdx(idx)

    const msgId = `msg-${tower.id}-${Date.now()}`
    const timestamp = new Date().toLocaleTimeString('ru-RU')

    setMessages(prev => [{ id: msgId, tower, status: 'flying', timestamp }, ...prev])

    flyTo(tower.longitude, tower.latitude, 5000, () => {
      mapRef.current?.easeTo({ center: [tower.longitude, tower.latitude], zoom: 13, duration: 1000 })
      setMessages(prev => prev.map(m => m.id === msgId ? { ...m, status: 'scanning' } : m))

      const t1 = setTimeout(() => {
        const defInfo = getTowerDefect(tower)
        setMessages(prev => prev.map(m =>
          m.id === msgId ? { ...m, status: defInfo.hasDefect ? 'defect' : 'ok', defectType: defInfo.type, rawType: defInfo.rawType } : m
        ))
        const t2 = setTimeout(() => {
          inspRef.current.idx = idx + 1
          runStep()
        }, 3000)
        timeoutsRef.current.push(t2)
      }, 3800)
      timeoutsRef.current.push(t1)
    })
  }, [flyTo])

  // ─── Map init ─────────────────────────────────────────────────────────────

  useEffect(() => {
    injectStyles()
    if (!mapContainer.current || mapRef.current) return

    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: 'https://tiles.openfreemap.org/styles/dark',
      center: [69.330, 41.330],
      zoom: 10.8,
      pitch: 0,
      bearing: 0,
    })
    mapRef.current = map
    map.addControl(new maplibregl.NavigationControl(), 'top-right')

    map.on('load', () => {
      setupRouteLayer(map)

      // ── Tower markers ────────────────────────────────────────────────────
      towers.forEach(tower => {
        const el = document.createElement('div')
        updateTowerEl(el, tower, false, false)

        el.addEventListener('click', e => {
          e.stopPropagation()
          if (inspRef.current.active) return
          setSelectedIds(prev => {
            const next = new Set(prev)
            if (next.has(tower.id)) next.delete(tower.id)
            else next.add(tower.id)
            return next
          })
        })

        const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
          .setLngLat([tower.longitude, tower.latitude])
          .addTo(map)

        towerMarkersRef.current.set(tower.id, { marker, el })
      })

      // ── Drone base (draggable) ───────────────────────────────────────────
      const baseEl = createBaseDockEl()
      const baseMk = new maplibregl.Marker({ element: baseEl, anchor: 'center', draggable: true })
        .setLngLat(droneBaseRef.current)
        .addTo(map)

      baseMk.on('drag', () => {
        const { lng, lat } = baseMk.getLngLat()
        droneBaseRef.current = [lng, lat]
      })
      baseMk.on('dragstart', () => { baseEl.style.cursor = 'grabbing' })
      baseMk.on('dragend', () => { baseEl.style.cursor = 'grab' })

      // ── Inspection drone (hidden initially) ──────────────────────────────
      const droneEl = createInspDroneEl()
      droneElRef.current = droneEl
      droneEl.style.display = 'none'
      const droneMk = new maplibregl.Marker({ element: droneEl, anchor: 'center' })
        .setLngLat(droneBaseRef.current)
        .addTo(map)
      droneMarkerRef.current = droneMk
    })

    return () => {
      cancelAnimationFrame(animRef.current)
      timeoutsRef.current.forEach(clearTimeout)
      map.remove()
      mapRef.current = null
    }
  }, [])

  // ─── Sync tower marker styles ─────────────────────────────────────────────

  useEffect(() => {
    const currentTowerId = inspRef.current.active && currentIdx >= 0
      ? inspRef.current.queue[currentIdx]?.id
      : null

    towerMarkersRef.current.forEach(({ el }, towerId) => {
      const tower = towers.find(t => t.id === towerId)!
      updateTowerEl(el, tower, selectedIds.has(towerId), currentTowerId === towerId)
    })
  }, [selectedIds, currentIdx])

  // ─── View toggle (2D / 3D / Satellite) ──────────────────────────────────

  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    const applyPitch = () => {
      setupRouteLayer(map)
      map.easeTo({ pitch: mapView === '3d' ? 50 : 0, bearing: 0, duration: 900 })
    }

    const wantSat = mapView === 'satellite'
    const isSat = currentStyleRef.current === 'satellite'

    const restoreRoute = () => {
      setupRouteLayer(map)
      if (routeCoordsRef.current.length > 0) setRouteCoords(map, routeCoordsRef.current)
    }

    if (wantSat && !isSat) {
      currentStyleRef.current = 'satellite'
      map.setStyle(SAT_STYLE as maplibregl.StyleSpecification)
      map.once('styledata', restoreRoute)
    } else if (!wantSat && isSat) {
      currentStyleRef.current = 'dark'
      map.setStyle(DARK_STYLE)
      map.once('styledata', () => { restoreRoute(); applyPitch() })
    } else {
      if (map.isStyleLoaded()) applyPitch()
      else map.once('styledata', applyPitch)
    }
  }, [mapView])

  // ─── Inspection controls ──────────────────────────────────────────────────

  const startInspection = useCallback(() => {
    if (selectedIds.size === 0 || inspRef.current.active) return
    timeoutsRef.current.forEach(clearTimeout)
    timeoutsRef.current = []

    const queue = towers
      .filter(t => selectedIds.has(t.id))
      .sort((a, b) => a.line_id.localeCompare(b.line_id) || a.number - b.number)

    // Drone starts from base
    const base = droneBaseRef.current
    dronePositionRef.current = [...base] as [number, number]
    droneMarkerRef.current?.setLngLat(base)
    if (droneElRef.current) droneElRef.current.style.display = 'block'

    inspRef.current = { queue, idx: 0, active: true }
    setInspState('active')
    setMessages([])
    setCurrentIdx(-1)

    // Draw planned route: base → towers → base
    const map = mapRef.current
    if (map) {
      const routeCoords: [number, number][] = [
        base,
        ...queue.map(t => [t.longitude, t.latitude] as [number, number]),
        base,
      ]
      routeCoordsRef.current = routeCoords
      setRouteCoords(map, routeCoords)
    }

    const t0 = setTimeout(() => runStep(), 400)
    timeoutsRef.current.push(t0)
  }, [selectedIds, runStep])

  const stopInspection = useCallback(() => {
    inspRef.current.active = false
    cancelAnimationFrame(animRef.current)
    timeoutsRef.current.forEach(clearTimeout)
    timeoutsRef.current = []
    if (droneElRef.current) droneElRef.current.style.display = 'none'
    routeCoordsRef.current = []
    if (mapRef.current) setRouteCoords(mapRef.current, [])
    setInspState('idle')
    setCurrentIdx(-1)
  }, [])

  const resetInspection = useCallback(() => {
    stopInspection()
    setMessages([])
    setSelectedIds(new Set())
  }, [stopInspection])

  // ─── Derived values ───────────────────────────────────────────────────────

  const defectCount = messages.filter(m => m.status === 'defect').length
  const okCount = messages.filter(m => m.status === 'ok').length
  const totalQueue = inspRef.current.queue.length
  const doneCount = messages.filter(m => m.status === 'defect' || m.status === 'ok').length
  const selectedTowers = towers
    .filter(t => selectedIds.has(t.id))
    .sort((a, b) => a.line_id.localeCompare(b.line_id) || a.number - b.number)

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="flex h-full" style={{ height: 'calc(100vh - 0px)' }}>
      {/* ── Left Panel ───────────────────────────────────────────────────────── */}
      <div
        className="w-80 shrink-0 border-r border-slate-700/50 flex flex-col overflow-hidden"
        style={{ backgroundColor: 'var(--bg-secondary)' }}
      >
        {/* Header */}
        <div className="p-4 border-b border-slate-700/40 flex items-center justify-between">
          <div>
            <div className="text-slate-100 font-semibold text-sm">Инспекция ЛЭП</div>
            <div className="text-xs text-slate-500 mt-0.5">DJI Matrice 4T</div>
          </div>
          <div className="flex items-center bg-slate-900/70 rounded-lg p-0.5 border border-slate-700/50">
            {(['2d', '3d', 'satellite'] as MapView[]).map(v => (
              <button
                key={v}
                onClick={() => setMapView(v)}
                className={cn(
                  'flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-all',
                  mapView === v ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
                )}
              >
                {v === '2d' && <><Layers2 size={10} />2D</>}
                {v === '3d' && <><Box size={10} />3D</>}
                {v === 'satellite' && <><Satellite size={10} />Спут</>}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">

          {/* ── IDLE ─────────────────────────────────────────────────────── */}
          {inspState === 'idle' && (
            <>
              <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-3">
                <div className="text-xs font-semibold text-blue-400 mb-1">Выберите опоры для инспекции</div>
                <div className="text-xs text-slate-400">Нажмите на опоры на карте, затем нажмите «Начать»</div>
              </div>

              {/* Base hint */}
              <div className="flex items-center gap-2 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2">
                <div className="w-2 h-2 rounded-sm bg-amber-400 shrink-0"/>
                <div className="text-xs text-amber-300">База дрона — перетащите на карте</div>
              </div>

              {selectedTowers.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-xs font-semibold text-slate-300">
                      Выбрано опор: {selectedTowers.length}
                    </div>
                    <button
                      onClick={() => setSelectedIds(new Set())}
                      className="text-xs text-slate-500 hover:text-slate-300"
                    >Сбросить</button>
                  </div>
                  <div className="space-y-1.5 max-h-44 overflow-y-auto">
                    {selectedTowers.map(t => (
                      <div
                        key={t.id}
                        className="flex items-center justify-between bg-slate-800/60 rounded-lg px-3 py-2"
                      >
                        <div className="flex items-center gap-2">
                          <div
                            className="w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold text-white"
                            style={{ background: statusColor[t.status] }}
                          >
                            {t.number}
                          </div>
                          <div>
                            <div className="text-xs text-slate-200">Опора №{t.number}</div>
                            <div className="text-xs text-slate-500 truncate max-w-35">{towerLineName(t)}</div>
                          </div>
                        </div>
                        <button
                          onClick={() => setSelectedIds(prev => { const n = new Set(prev); n.delete(t.id); return n })}
                          className="text-slate-600 hover:text-slate-400 text-xs"
                        >✕</button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button
                onClick={startInspection}
                disabled={selectedIds.size === 0}
                className={cn(
                  'w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm transition-all',
                  selectedIds.size > 0
                    ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/20'
                    : 'bg-slate-800 text-slate-600 cursor-not-allowed border border-slate-700'
                )}
              >
                <Play size={16} />
                Начать инспекцию
                {selectedIds.size > 0 && (
                  <span className="bg-white/20 rounded-full px-1.5 py-0.5 text-xs">{selectedIds.size}</span>
                )}
              </button>

              <div className="flex gap-2">
                <button
                  onClick={() => setSelectedIds(new Set(towers.map(t => t.id)))}
                  className="flex-1 text-xs py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-400 hover:text-slate-200 hover:border-slate-600 transition-all"
                >
                  Все опоры ({towers.length})
                </button>
                <button
                  onClick={() => setSelectedIds(new Set(towers.filter(t => t.status !== 'normal').map(t => t.id)))}
                  className="flex-1 text-xs py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-400 hover:text-slate-200 hover:border-slate-600 transition-all"
                >
                  Неисправные
                </button>
              </div>

              <div>
                <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Линии электропередачи</div>
                <div className="space-y-2">
                  {powerLines.map(line => {
                    const lt = towers.filter(t => t.line_id === line.id)
                    const col = lineColor[line.id] ?? '#3b82f6'
                    return (
                      <div key={line.id} className="bg-slate-800/60 rounded-lg p-2.5 flex items-center gap-2.5">
                        <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: col, boxShadow: `0 0 6px ${col}` }} />
                        <div className="min-w-0">
                          <div className="text-xs text-slate-300 font-medium truncate">{line.name}</div>
                          <div className="text-xs text-slate-500">{lt.length} опор · {line.voltage}kV · {line.length_km} км</div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </>
          )}

          {/* ── ACTIVE ───────────────────────────────────────────────────── */}
          {inspState === 'active' && (
            <>
              <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 text-xs text-cyan-400 font-semibold">
                    <Radio size={12} className="animate-pulse" />Дрон в полёте
                  </div>
                  <div className="text-xs text-slate-400">{doneCount}/{totalQueue} опор</div>
                </div>
                <div className="w-full bg-slate-700/50 rounded-full h-1.5">
                  <div
                    className="h-1.5 rounded-full bg-cyan-500 transition-all duration-500"
                    style={{ width: totalQueue > 0 ? `${(doneCount / totalQueue) * 100}%` : '0%' }}
                  />
                </div>
                <div className="flex items-center gap-4 mt-2 text-xs">
                  <span className="text-amber-400 flex items-center gap-1">
                    <AlertTriangle size={10} />{defectCount} дефектов
                  </span>
                  <span className="text-green-400 flex items-center gap-1">
                    <CheckCircle2 size={10} />{okCount} норма
                  </span>
                </div>
              </div>

              <button
                onClick={stopInspection}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-semibold text-sm bg-red-500/15 border border-red-500/30 text-red-400 hover:bg-red-500/25 transition-all"
              >
                <Square size={14} />Остановить инспекцию
              </button>

              <div>
                <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Репортаж дрона</div>
                <div className="space-y-3">
                  {messages.map(msg => <MessageCard key={msg.id} msg={msg} />)}
                </div>
              </div>
            </>
          )}

          {/* ── DONE ─────────────────────────────────────────────────────── */}
          {inspState === 'done' && (
            <>
              <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-100 mb-3">
                  <Zap size={16} className="text-blue-400" />Инспекция завершена
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-slate-900/60 rounded-lg p-2.5 text-center">
                    <div className="text-xl font-bold text-slate-100">{totalQueue}</div>
                    <div className="text-xs text-slate-500">опор проверено</div>
                  </div>
                  <div className={cn('rounded-lg p-2.5 text-center', defectCount > 0 ? 'bg-amber-500/10' : 'bg-green-500/10')}>
                    <div className={cn('text-xl font-bold', defectCount > 0 ? 'text-amber-400' : 'text-green-400')}>
                      {defectCount}
                    </div>
                    <div className="text-xs text-slate-500">дефектов выявлено</div>
                  </div>
                </div>
              </div>

              <button
                onClick={resetInspection}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-semibold text-sm bg-blue-600 hover:bg-blue-500 text-white transition-all"
              >
                <RotateCcw size={14} />Новая инспекция
              </button>

              <div>
                <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Результаты</div>
                <div className="space-y-3">
                  {messages.filter(m => m.status === 'defect' || m.status === 'ok').map(msg => (
                    <MessageCard key={msg.id} msg={msg} />
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ── Map ──────────────────────────────────────────────────────────────── */}
      <div ref={mapContainer} className="flex-1" />
    </div>
  )
}
