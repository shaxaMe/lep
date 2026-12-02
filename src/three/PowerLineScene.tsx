import { useRef, useMemo, useEffect, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { OrbitControls, Stars, Line } from '@react-three/drei'
import * as THREE from 'three'

// ─── Layout constants ──────────────────────────────────────────────────────────
const ROAD_Z = 0          // road center Z
const TOWER_Z = 6         // towers sit beside road
const TOWER_XS = [-22, -11, 0, 11, 22] as const
const BROKEN_WIRE_AFTER = 2  // break between tower index 2 → 3

// Called from TwinPage to get live phase info
export type PhaseInfo = {
  phase: 'takeoff' | 'fly' | 'inspect' | 'approach' | 'scan' | 'alert'
  towerIdx: number | null
  scanProgress: number  // 0–1
}

export type PhaseCallback = (info: PhaseInfo) => void

// ─── Tower colours ─────────────────────────────────────────────────────────────
const towerStatuses: ('normal' | 'warning' | 'critical')[] = [
  'normal', 'normal', 'normal', 'warning', 'critical',
]
const statusGlow = { normal: '#00ff99', warning: '#ffaa00', critical: '#ff2244' }

// ─── Mission timing (seconds, looping) ────────────────────────────────────────
const CYCLE = 36
const PHASES = [
  { t0: 0,  t1: 2,  name: 'takeoff' },
  { t0: 2,  t1: 6,  name: 'inspect0' },
  { t0: 6,  t1: 9,  name: 'fly1' },
  { t0: 9,  t1: 13, name: 'inspect1' },
  { t0: 13, t1: 16, name: 'fly2' },
  { t0: 16, t1: 20, name: 'inspect2' },
  { t0: 20, t1: 23, name: 'approach_break' },
  { t0: 23, t1: 32, name: 'scan' },
  { t0: 32, t1: 36, name: 'alert' },
]

function lerp3(a: THREE.Vector3, b: THREE.Vector3, t: number) {
  return new THREE.Vector3().lerpVectors(a, b, Math.max(0, Math.min(1, t)))
}

// ─── Hover positions above each tower ─────────────────────────────────────────
const hoverY = 9.5
const towerHoverPositions = TOWER_XS.map(x => new THREE.Vector3(x, hoverY, TOWER_Z + 1.5))
const breakPoint = new THREE.Vector3((TOWER_XS[2] + TOWER_XS[3]) / 2, 7.5, TOWER_Z + 1.5)

// ─── Road ─────────────────────────────────────────────────────────────────────
function Road() {
  return (
    <group>
      {/* Asphalt */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, ROAD_Z]} receiveShadow>
        <planeGeometry args={[60, 8]} />
        <meshStandardMaterial color="#1a1a2e" roughness={0.95} />
      </mesh>
      {/* Centre dashes */}
      {Array.from({ length: 11 }, (_, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-25 + i * 5, 0.02, ROAD_Z]}>
          <planeGeometry args={[2.5, 0.18]} />
          <meshStandardMaterial color="#f0d060" emissive="#f0d060" emissiveIntensity={0.4} />
        </mesh>
      ))}
      {/* Edge lines */}
      {[-3.6, 3.6].map((z, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, z]}>
          <planeGeometry args={[60, 0.14]} />
          <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.3} />
        </mesh>
      ))}
      {/* Shoulder gravel */}
      {[-1, 1].map((side, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, side * 7]}>
          <planeGeometry args={[60, 6]} />
          <meshStandardMaterial color="#2a2a1a" roughness={1} />
        </mesh>
      ))}
    </group>
  )
}

// ─── Grass terrain ─────────────────────────────────────────────────────────────
function Terrain() {
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial color="#0d1f0a" roughness={1} />
      </mesh>
      {/* Grass strips beside road */}
      {[-12, 12].map((z, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, z]}>
          <planeGeometry args={[60, 10]} />
          <meshStandardMaterial color="#0d2a0a" roughness={1} emissive="#001a00" emissiveIntensity={0.08} />
        </mesh>
      ))}
    </>
  )
}

// ─── Simple roadside trees ─────────────────────────────────────────────────────
function Tree({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 1.2, 0]}>
        <cylinderGeometry args={[0.12, 0.2, 2.4, 6]} />
        <meshStandardMaterial color="#3d2b1a" roughness={1} />
      </mesh>
      <mesh position={[0, 3.5, 0]}>
        <coneGeometry args={[1.2, 3.5, 7]} />
        <meshStandardMaterial color="#1a4a1a" roughness={0.9} emissive="#002200" emissiveIntensity={0.15} />
      </mesh>
    </group>
  )
}

function Trees() {
  const positions = useMemo(() => {
    const pts: { x: number; z: number }[] = []
    for (let x = -26; x <= 26; x += 7) {
      pts.push({ x: x + (Math.random() - 0.5) * 2, z: -15 + (Math.random() - 0.5) * 2 })
      pts.push({ x: x + (Math.random() - 0.5) * 2, z: 18 + (Math.random() - 0.5) * 2 })
    }
    return pts
  }, [])

  return (
    <>
      {positions.map((p, i) => <Tree key={i} x={p.x} z={p.z} />)}
    </>
  )
}

// ─── High-voltage lattice tower ────────────────────────────────────────────────
function Tower({ x, status }: { x: number; status: 'normal' | 'warning' | 'critical' }) {
  const ref = useRef<THREE.Group>(null!)
  const lightRef = useRef<THREE.PointLight>(null!)
  const isCrit = status === 'critical'
  const isWarn = status === 'warning'
  const glow = statusGlow[status]

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (lightRef.current) {
      if (isCrit) lightRef.current.intensity = 2 + Math.sin(t * 5) * 1.5
      else if (isWarn) lightRef.current.intensity = 1 + Math.sin(t * 2.5) * 0.6
    }
    ref.current.traverse(c => {
      if (c instanceof THREE.Mesh && (c.material as any).userData?.beacon) {
        const mat = c.material as THREE.MeshStandardMaterial
        mat.emissiveIntensity = isCrit ? 3 + Math.sin(t * 5) * 2 : isWarn ? 2 + Math.sin(t * 2) * 1 : 1.2
      }
    })
  })

  const steel = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#d0dde8', metalness: 0.9, roughness: 0.2,
  }), [])

  const H = 8  // tower height

  return (
    <group ref={ref} position={[x, 0, TOWER_Z]}>
      <pointLight ref={lightRef} position={[0, H + 1, 0]}
        color={glow} intensity={isCrit ? 2.5 : isWarn ? 1.2 : 0.7} distance={10} decay={2} />

      {/* Legs – 4 diagonal posts forming A-frame */}
      {[[-0.6, -0.6], [-0.6, 0.6], [0.6, -0.6], [0.6, 0.6]].map(([lx, lz], i) => {
        const bot = new THREE.Vector3(lx * 1.5, 0.1, lz * 1.5)
        const top = new THREE.Vector3(lx * 0.15, H * 0.6, lz * 0.15)
        const mid = bot.clone().add(top).multiplyScalar(0.5)
        const dir = top.clone().sub(bot)
        const len = dir.length()
        const q = new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, 1, 0), dir.clone().normalize()
        )
        return (
          <mesh key={i} material={steel} position={mid.toArray()} quaternion={q} castShadow>
            <cylinderGeometry args={[0.05, 0.08, len, 5]} />
          </mesh>
        )
      })}

      {/* Main mast */}
      <mesh material={steel} position={[0, H / 2, 0]} castShadow>
        <boxGeometry args={[0.14, H, 0.14]} />
      </mesh>

      {/* Lattice X-braces every 1.5m */}
      {[1.5, 3, 4.5].map((y, i) => (
        <group key={i}>
          <mesh material={steel} position={[0, y, 0]}>
            <boxGeometry args={[1.2 - i * 0.25, 0.06, 0.06]} />
          </mesh>
          <mesh material={steel} position={[0, y, 0]}>
            <boxGeometry args={[0.06, 0.06, 1.2 - i * 0.25]} />
          </mesh>
        </group>
      ))}

      {/* Upper cross arm */}
      <mesh material={steel} position={[0, H - 0.5, 0]} castShadow>
        <boxGeometry args={[5, 0.1, 0.1]} />
      </mesh>
      {/* Lower cross arm */}
      <mesh material={steel} position={[0, H - 1.8, 0]} castShadow>
        <boxGeometry args={[3.5, 0.1, 0.1]} />
      </mesh>

      {/* Diagonal arm braces */}
      {[-1, 1].map((s, i) => (
        <mesh key={i} material={steel} position={[s * 0.7, H - 1.1, 0]} rotation={[0, 0, s * Math.PI / 5]}>
          <boxGeometry args={[0.07, 1.4, 0.07]} />
        </mesh>
      ))}

      {/* Insulators on upper arm */}
      {[-2, -0.8, 0.8, 2].map((ox, i) => (
        <group key={i} position={[ox, H - 0.7, 0]}>
          {[0, -0.18, -0.36].map((dy, j) => (
            <mesh key={j} position={[0, dy, 0]}>
              <cylinderGeometry args={[0.04, 0.04, 0.15, 8]} />
              <meshStandardMaterial color="#e0e8ff" roughness={0.5} />
            </mesh>
          ))}
          <mesh position={[0, -0.55, 0]}>
            <sphereGeometry args={[0.07, 10, 8]} />
            <meshStandardMaterial color="#c0c8d8" metalness={0.2} roughness={0.5} />
          </mesh>
        </group>
      ))}

      {/* Beacon */}
      <mesh position={[0, H + 0.4, 0]}>
        <sphereGeometry args={[0.16, 12, 12]} />
        <meshStandardMaterial color={glow} emissive={glow} emissiveIntensity={1.5}
          userData={{ beacon: true }} />
      </mesh>
      <mesh position={[0, H + 0.4, 0]}>
        <torusGeometry args={[0.3, 0.035, 8, 24]} />
        <meshStandardMaterial color={glow} emissive={glow} emissiveIntensity={0.8} transparent opacity={0.7} />
      </mesh>

      {/* Base anchors */}
      {[[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]].map(([bx, bz], i) => (
        <mesh key={i} position={[bx, 0.07, bz]}>
          <cylinderGeometry args={[0.18, 0.22, 0.14, 8]} />
          <meshStandardMaterial color="#8899aa" metalness={0.8} roughness={0.4} />
        </mesh>
      ))}
    </group>
  )
}

// ─── Normal wires ──────────────────────────────────────────────────────────────
function Wires() {
  const ref = useRef<THREE.Group>(null!)

  useFrame(({ clock }) => {
    const pulse = Math.sin(clock.getElapsedTime() * 1.8) * 0.4 + 1.0
    ref.current.traverse(c => {
      if (c instanceof THREE.Mesh) {
        (c.material as THREE.MeshStandardMaterial).emissiveIntensity = pulse
      }
    })
  })

  const wireMat = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#c8e4ff', emissive: '#4488ff', emissiveIntensity: 1.0, metalness: 0.95, roughness: 0.1,
  }), [])

  const wireOffsets = [-1.9, -0.75, 0.75, 1.9]
  const wireY = 7.45  // upper arm level - 0.55 (insulator bottom)

  const segments: Array<[number, number]> = []
  for (let i = 0; i < TOWER_XS.length - 1; i++) {
    if (i !== BROKEN_WIRE_AFTER) segments.push([i, i + 1])
  }

  return (
    <group ref={ref}>
      {segments.map(([a, b], si) =>
        wireOffsets.map((ox, wi) => {
          const x1 = TOWER_XS[a] + ox * 0.5
          const x2 = TOWER_XS[b] + ox * 0.5
          const len = Math.abs(x2 - x1)
          return (
            <mesh key={`${si}-${wi}`} material={wireMat}
              position={[(x1 + x2) / 2, wireY, TOWER_Z]}
              rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.022, 0.022, len, 5]} />
            </mesh>
          )
        })
      )}
    </group>
  )
}

// ─── Broken wire between tower 2 and 3 ────────────────────────────────────────
function BrokenWire() {
  const sparkRef = useRef<THREE.Points>(null!)
  const arcRef = useRef<THREE.Mesh>(null!)

  const { positions, count } = useMemo(() => {
    const count = 60
    const positions = new Float32Array(count * 3)
    const bx = (TOWER_XS[BROKEN_WIRE_AFTER] + TOWER_XS[BROKEN_WIRE_AFTER + 1]) / 2
    for (let i = 0; i < count; i++) {
      positions[i * 3] = bx + (Math.random() - 0.5) * 1.5
      positions[i * 3 + 1] = 2 + Math.random() * 4
      positions[i * 3 + 2] = TOWER_Z + (Math.random() - 0.5) * 1.5
    }
    return { positions, count }
  }, [])

  const breakX = (TOWER_XS[BROKEN_WIRE_AFTER] + TOWER_XS[BROKEN_WIRE_AFTER + 1]) / 2
  const wireY = 7.45
  const wireOffsets = [-1.9, -0.75, 0.75, 1.9]

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (sparkRef.current) {
      const pa = sparkRef.current.geometry.attributes.position
      for (let i = 0; i < count; i++) {
        const y = positions[i * 3 + 1]
        const ny = y - 0.04
        pa.setY(i, ny < 0.3 ? 2 + Math.random() * 4 : ny)
        pa.setX(i, positions[i * 3] + Math.sin(t * 20 + i * 0.3) * 0.05)
        pa.setZ(i, positions[i * 3 + 2] + Math.cos(t * 15 + i * 0.4) * 0.05)
      }
      pa.needsUpdate = true
      ;(sparkRef.current.material as THREE.PointsMaterial).opacity =
        0.5 + Math.abs(Math.sin(t * 8)) * 0.5
      ;(sparkRef.current.material as THREE.PointsMaterial).color.setHSL(
        0.12 + Math.sin(t * 10) * 0.05, 1, 0.65
      )
    }
    if (arcRef.current) {
      arcRef.current.rotation.z = t * 15
      ;(arcRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity =
        2 + Math.abs(Math.sin(t * 20)) * 4
      arcRef.current.visible = Math.sin(t * 25) > 0
    }
  })

  // Broken wire halves (sag down)
  const brokenMatL = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#ff8800', emissive: '#ff4400', emissiveIntensity: 1.5, metalness: 0.8, roughness: 0.2,
  }), [])
  const brokenMatR = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#ff8800', emissive: '#ff4400', emissiveIntensity: 1.5, metalness: 0.8, roughness: 0.2,
  }), [])

  return (
    <group>
      {/* Left broken stump (from tower 2 to break point, drooping) */}
      {wireOffsets.map((ox, wi) => {
        const x1 = TOWER_XS[BROKEN_WIRE_AFTER] + ox * 0.5
        const x2 = breakX - 0.3
        const len = Math.abs(x2 - x1)
        const angle = Math.atan2(-2.5, len) // sag angle
        return (
          <mesh key={`l${wi}`} material={brokenMatL}
            position={[(x1 + x2) / 2, wireY - 1.5, TOWER_Z]}
            rotation={[0, 0, Math.PI / 2 + angle * 0.3]}>
            <cylinderGeometry args={[0.022, 0.022, len * 1.1, 5]} />
          </mesh>
        )
      })}

      {/* Right broken stump (from break point to tower 3, drooping) */}
      {wireOffsets.map((ox, wi) => {
        const x1 = breakX + 0.3
        const x2 = TOWER_XS[BROKEN_WIRE_AFTER + 1] + ox * 0.5
        const len = Math.abs(x2 - x1)
        return (
          <mesh key={`r${wi}`} material={brokenMatR}
            position={[(x1 + x2) / 2, wireY - 1.8, TOWER_Z]}
            rotation={[0, 0, Math.PI / 2 - 0.2]}>
            <cylinderGeometry args={[0.022, 0.022, len * 1.1, 5]} />
          </mesh>
        )
      })}

      {/* Electric arc at break point */}
      <mesh ref={arcRef} position={[breakX, wireY - 1.2, TOWER_Z]}>
        <torusGeometry args={[0.25, 0.04, 6, 8]} />
        <meshStandardMaterial color="#ffee00" emissive="#ffee00" emissiveIntensity={4} />
      </mesh>
      <pointLight position={[breakX, wireY - 1, TOWER_Z]} color="#ffaa00" intensity={3} distance={6} decay={2} />

      {/* Falling sparks */}
      <points ref={sparkRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <pointsMaterial color="#ffaa00" size={0.09} transparent opacity={0.8} sizeAttenuation />
      </points>
    </group>
  )
}

// ─── Scan ring effect (shown during scan phase) ────────────────────────────────
function ScanEffect({ active }: { active: boolean }) {
  const ringRef = useRef<THREE.Mesh>(null!)
  const beamRef = useRef<THREE.Mesh>(null!)
  const circleRef = useRef<THREE.Mesh>(null!)
  const r2Ref = useRef<THREE.Mesh>(null!)

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (!active) return

    if (ringRef.current) {
      ringRef.current.rotation.y = t * 2.5
      ringRef.current.rotation.x = Math.sin(t * 0.7) * 0.3
      ;(ringRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity =
        1.5 + Math.sin(t * 4) * 0.8
    }
    if (beamRef.current) {
      beamRef.current.rotation.y = -t * 3
      ;(beamRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity =
        0.5 + Math.sin(t * 6) * 0.3
      ;(beamRef.current.material as THREE.MeshStandardMaterial).opacity =
        0.1 + Math.abs(Math.sin(t * 3)) * 0.15
    }
    if (circleRef.current) {
      const scale = 1 + Math.sin(t * 2) * 0.3
      circleRef.current.scale.setScalar(scale)
      ;(circleRef.current.material as THREE.MeshStandardMaterial).opacity =
        0.4 - Math.sin(t * 2) * 0.2
    }
    if (r2Ref.current) {
      const scale = 1 + Math.sin(t * 2 + Math.PI) * 0.3
      r2Ref.current.scale.setScalar(scale)
      ;(r2Ref.current.material as THREE.MeshStandardMaterial).opacity =
        0.3 - Math.sin(t * 2 + Math.PI) * 0.15
    }
  })

  if (!active) return null

  const bx = (TOWER_XS[BROKEN_WIRE_AFTER] + TOWER_XS[BROKEN_WIRE_AFTER + 1]) / 2

  return (
    <group position={[bx, 5, TOWER_Z]}>
      {/* Rotating analysis ring */}
      <mesh ref={ringRef}>
        <torusGeometry args={[2.2, 0.06, 8, 48]} />
        <meshStandardMaterial color="#00ffcc" emissive="#00ffcc" emissiveIntensity={2} transparent opacity={0.9} />
      </mesh>

      {/* Scan beam cone */}
      <mesh ref={beamRef} position={[0, 2.5, 0]}>
        <coneGeometry args={[2.5, 5, 24, 1, true]} />
        <meshStandardMaterial color="#00ffcc" emissive="#00ffcc" emissiveIntensity={0.6}
          transparent opacity={0.12} side={THREE.DoubleSide} />
      </mesh>

      {/* Ground circles */}
      <mesh ref={circleRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -4.8, 0]}>
        <ringGeometry args={[1.8, 2.0, 32]} />
        <meshStandardMaterial color="#00ffcc" emissive="#00ffcc" emissiveIntensity={1}
          transparent opacity={0.3} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={r2Ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, -4.79, 0]}>
        <ringGeometry args={[1.1, 1.3, 32]} />
        <meshStandardMaterial color="#00aaff" emissive="#00aaff" emissiveIntensity={1}
          transparent opacity={0.25} side={THREE.DoubleSide} />
      </mesh>

      {/* Alert label above */}
      <pointLight position={[0, 0, 0]} color="#00ffcc" intensity={4} distance={8} decay={2} />
    </group>
  )
}

// ─── Drone ────────────────────────────────────────────────────────────────────
function Drone({ onPhaseChange }: { onPhaseChange?: PhaseCallback }) {
  const droneRef = useRef<THREE.Group>(null!)
  const rotorRefs = useRef<THREE.Mesh[]>([])
  const spotRef = useRef<THREE.SpotLight>(null!)
  const scanActive = useRef(false)

  // Inspect hovering oscillation refs
  const orbitAngle = useRef(0)

  const phaseRef = useRef<PhaseInfo>({
    phase: 'takeoff', towerIdx: null, scanProgress: 0,
  })

  useEffect(() => {
    return () => { onPhaseChange?.({ phase: 'fly', towerIdx: null, scanProgress: 0 }) }
  }, [])

  useFrame(({ clock }) => {
    if (!droneRef.current) return
    const t = clock.getElapsedTime() % CYCLE

    // ── Determine current phase ──
    let targetPos = towerHoverPositions[0].clone()
    let currentPhase: PhaseInfo['phase'] = 'takeoff'
    let towerIdx: number | null = null
    let scanProgress = 0
    let doScan = false
    let doOrbit = false

    if (t < 2) {
      // Takeoff from road side
      currentPhase = 'takeoff'
      const start = new THREE.Vector3(TOWER_XS[0], 0.5, TOWER_Z + 1.5)
      targetPos = lerp3(start, towerHoverPositions[0], t / 2)
    } else if (t < 6) {
      // Inspect tower 0
      currentPhase = 'inspect'; towerIdx = 0; doOrbit = true
      targetPos = towerHoverPositions[0].clone()
    } else if (t < 9) {
      // Fly to tower 1
      currentPhase = 'fly'
      targetPos = lerp3(towerHoverPositions[0], towerHoverPositions[1], (t - 6) / 3)
    } else if (t < 13) {
      // Inspect tower 1
      currentPhase = 'inspect'; towerIdx = 1; doOrbit = true
      targetPos = towerHoverPositions[1].clone()
    } else if (t < 16) {
      // Fly to tower 2
      currentPhase = 'fly'
      targetPos = lerp3(towerHoverPositions[1], towerHoverPositions[2], (t - 13) / 3)
    } else if (t < 20) {
      // Inspect tower 2
      currentPhase = 'inspect'; towerIdx = 2; doOrbit = true
      targetPos = towerHoverPositions[2].clone()
    } else if (t < 23) {
      // Approach break
      currentPhase = 'approach'
      const slowDown = Math.min(1, (t - 20) / 3)
      targetPos = lerp3(towerHoverPositions[2], breakPoint, slowDown)
    } else if (t < 32) {
      // Scan broken wire
      currentPhase = 'scan'; doScan = true
      scanProgress = (t - 23) / 9
      targetPos = breakPoint.clone()
      orbitAngle.current += 0.018  // slow orbit
      const orbitR = 2.8
      targetPos.x += Math.cos(orbitAngle.current) * orbitR
      targetPos.z += Math.sin(orbitAngle.current) * orbitR * 0.6
    } else {
      // Alert hover
      currentPhase = 'alert'; doScan = true; scanProgress = 1
      targetPos = breakPoint.clone()
      targetPos.y += Math.sin(clock.getElapsedTime() * 2) * 0.2
    }

    // Smooth movement
    droneRef.current.position.lerp(targetPos, 0.06)

    // Orbit animation during inspect
    if (doOrbit) {
      const base = towerHoverPositions[towerIdx!]
      orbitAngle.current += 0.025
      const r = 2.5
      droneRef.current.position.x = base.x + Math.cos(orbitAngle.current) * r
      droneRef.current.position.z = base.z + Math.sin(orbitAngle.current) * r * 0.5
      droneRef.current.position.y = base.y + Math.sin(clock.getElapsedTime() * 2) * 0.3
    }

    // Face direction of travel
    const vel = targetPos.clone().sub(droneRef.current.position)
    if (vel.length() > 0.01) {
      droneRef.current.rotation.y = Math.atan2(vel.x, vel.z)
    }

    // Hover tilt
    droneRef.current.rotation.x = vel.z * 0.08
    droneRef.current.rotation.z = -vel.x * 0.06

    // Rotors
    rotorRefs.current.forEach((r, i) => {
      if (r) r.rotation.y += i % 2 === 0 ? 0.7 : -0.7
    })

    // Spotlight angle
    if (spotRef.current) {
      spotRef.current.intensity = doScan ? 10 : 5
    }

    scanActive.current = doScan

    // Notify parent
    const info: PhaseInfo = { phase: currentPhase, towerIdx, scanProgress }
    if (JSON.stringify(phaseRef.current) !== JSON.stringify(info)) {
      phaseRef.current = info
      onPhaseChange?.(info)
    }
  })

  const bodyMat = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#1e293b', metalness: 0.85, roughness: 0.15,
    emissive: '#0055ff', emissiveIntensity: 0.3,
  }), [])

  const arms: [number, number, number][] = [[0.48, 0, 0.48], [-0.48, 0, 0.48], [0.48, 0, -0.48], [-0.48, 0, -0.48]]

  return (
    <group ref={droneRef}>
      {/* Downward spotlight */}
      <spotLight ref={spotRef} position={[0, 0.1, 0.2]}
        angle={0.45} penumbra={0.5} intensity={6}
        color="#ffffff" distance={20} target-position={[0, -10, 0]} />

      {/* Scan pulse light */}
      <pointLight position={[0, 0, 0]} color="#00ffcc" intensity={0} distance={5} decay={2} />

      {/* Body */}
      <mesh material={bodyMat} castShadow>
        <boxGeometry args={[0.42, 0.13, 0.42]} />
      </mesh>

      {/* Top dome */}
      <mesh position={[0, 0.11, 0]}>
        <sphereGeometry args={[0.19, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#0f172a" metalness={0.95} roughness={0.1} emissive="#003366" emissiveIntensity={0.4} />
      </mesh>

      {/* Camera + gimbal */}
      <mesh position={[0, -0.09, 0.17]}>
        <sphereGeometry args={[0.075, 10, 10]} />
        <meshStandardMaterial color="#0a0f1e" metalness={0.95} roughness={0.05} />
      </mesh>
      <mesh position={[0, -0.09, 0.24]}>
        <cylinderGeometry args={[0.04, 0.04, 0.05, 12]} />
        <meshStandardMaterial color="#001133" emissive="#0066ff" emissiveIntensity={1.2} />
      </mesh>
      {/* Thermal lens (amber) */}
      <mesh position={[0.08, -0.09, 0.22]}>
        <cylinderGeometry args={[0.025, 0.025, 0.04, 10]} />
        <meshStandardMaterial color="#330a00" emissive="#ff6600" emissiveIntensity={1.0} />
      </mesh>

      {/* Arms & rotors */}
      {arms.map(([ax, ay, az], i) => (
        <group key={i} position={[ax, ay, az]}>
          <mesh material={bodyMat}>
            <boxGeometry args={[Math.abs(ax) * 1.5, 0.05, 0.05]} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.07, 0.07, 0.07, 10]} />
            <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.1} />
          </mesh>
          <mesh ref={el => { if (el) rotorRefs.current[i] = el }} position={[0, 0.065, 0]}>
            <boxGeometry args={[0.4, 0.013, 0.07]} />
            <meshStandardMaterial color="#334155" transparent opacity={0.85} emissive="#3b82f6" emissiveIntensity={0.3} />
          </mesh>
          {/* Blur disc */}
          <mesh position={[0, 0.07, 0]}>
            <cylinderGeometry args={[0.22, 0.22, 0.004, 24]} />
            <meshStandardMaterial color="#aaccff" transparent opacity={0.12} />
          </mesh>
        </group>
      ))}

      {/* LEDs */}
      <mesh position={[0.44, 0, 0.44]}>
        <sphereGeometry args={[0.045, 8, 8]} />
        <meshStandardMaterial color="#00ff44" emissive="#00ff44" emissiveIntensity={5} />
      </mesh>
      <mesh position={[-0.44, 0, -0.44]}>
        <sphereGeometry args={[0.045, 8, 8]} />
        <meshStandardMaterial color="#ff2244" emissive="#ff2244" emissiveIntensity={5} />
      </mesh>
      {[[-0.44, 0, 0.44], [0.44, 0, -0.44]].map((p, i) => (
        <mesh key={i} position={p as [number,number,number]}>
          <sphereGeometry args={[0.03, 6, 6]} />
          <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={4} />
        </mesh>
      ))}

      {/* Scan beam cone */}
      <mesh position={[0, -0.8, 0]}>
        <coneGeometry args={[0.6, 1.6, 16, 1, true]} />
        <meshStandardMaterial color="#aaddff" transparent opacity={0.07} side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}

// ─── Electricity particles on wires ───────────────────────────────────────────
function WireParticles() {
  const ref = useRef<THREE.Points>(null!)
  const { positions, speeds, count } = useMemo(() => {
    const count = 80
    const positions = new Float32Array(count * 3)
    const speeds = new Float32Array(count)
    const wireY = 7.45
    for (let i = 0; i < count; i++) {
      const segIdx = Math.floor(Math.random() * (TOWER_XS.length - 2))
      const t = Math.random()
      positions[i * 3] = TOWER_XS[segIdx] + (TOWER_XS[segIdx + 1] - TOWER_XS[segIdx]) * t
      positions[i * 3 + 1] = wireY + (Math.random() - 0.5) * 0.3
      positions[i * 3 + 2] = TOWER_Z + (Math.random() - 0.5) * 0.5
      speeds[i] = 0.2 + Math.random() * 0.5
    }
    return { positions, speeds, count }
  }, [])

  useFrame(({ clock }) => {
    if (!ref.current) return
    const t = clock.getElapsedTime()
    const pa = ref.current.geometry.attributes.position
    for (let i = 0; i < count; i++) {
      let x = pa.getX(i) + speeds[i] * 0.04
      const segIdx = Math.floor(Math.random() * (TOWER_XS.length - 2))
      if (x > TOWER_XS[TOWER_XS.length - 2] - 1) {
        x = TOWER_XS[0] + Math.random() * 5
      }
      pa.setX(i, x)
      pa.setY(i, 7.45 + Math.sin(t * 8 + i) * 0.12)
    }
    pa.needsUpdate = true
    ;(ref.current.material as THREE.PointsMaterial).opacity = 0.5 + Math.sin(t * 2) * 0.3
  })

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#88ccff" size={0.1} transparent opacity={0.7} sizeAttenuation />
    </points>
  )
}

// ─── Main scene export ────────────────────────────────────────────────────────
export default function PowerLineScene({ onPhaseChange }: { onPhaseChange?: PhaseCallback }) {
  const [scanActive, setScanActive] = useState(false)

  const handlePhase = (info: PhaseInfo) => {
    setScanActive(info.phase === 'scan' || info.phase === 'alert')
    onPhaseChange?.(info)
  }

  return (
    <>
      <Stars radius={80} depth={50} count={4000} factor={4} saturation={0.3} fade speed={0.3} />

      {/* Lighting */}
      <ambientLight intensity={0.55} color="#d0e0ff" />
      <directionalLight position={[20, 30, 10]} intensity={2.8} color="#fff4e0" castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-40} shadow-camera-right={40}
        shadow-camera-top={30} shadow-camera-bottom={-30} />
      <directionalLight position={[-15, 20, -10]} intensity={0.7} color="#6688ff" />
      {/* Moonlight (cool blue from above-left) */}
      <directionalLight position={[-5, 15, 20]} intensity={0.5} color="#aabbff" />
      <pointLight position={[0, 10, -15]} intensity={1} color="#334488" distance={40} decay={1.5} />
      <fog attach="fog" args={['#0a1020', 55, 110]} />

      <Terrain />
      <Road />
      <Trees />

      {/* Towers along road */}
      {TOWER_XS.map((x, i) => (
        <Tower key={i} x={x} status={towerStatuses[i]} />
      ))}

      <Wires />
      <BrokenWire />
      <WireParticles />

      <ScanEffect active={scanActive} />

      <Drone onPhaseChange={handlePhase} />

      <OrbitControls
        enablePan enableZoom enableRotate
        minDistance={5} maxDistance={70}
        maxPolarAngle={Math.PI / 2.05}
        target={[0, 4, TOWER_Z * 0.5]}
      />
    </>
  )
}
