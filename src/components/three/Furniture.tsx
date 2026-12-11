import * as THREE from 'three'

export type V3 = [number, number, number]

interface BProps {
  p: V3
  s: V3
  c: string
  r?: number
  m?: number
  e?: string
  ei?: number
  rot?: V3
  cast?: boolean
}
/** A plain box. Keeps the scene code short. */
export function B({ p, s, c, r = 0.8, m = 0, e, ei = 0, rot }: BProps) {
  return (
    <mesh position={p} rotation={rot}>
      <boxGeometry args={s} />
      <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e ?? '#000'} emissiveIntensity={ei} />
    </mesh>
  )
}

export function Cyl({ p, rt, rb, h, c, r = 0.8, m = 0, e, ei = 0, seg = 20 }: {
  p: V3; rt: number; rb?: number; h: number; c: string; r?: number; m?: number; e?: string; ei?: number; seg?: number
}) {
  return (
    <mesh position={p}>
      <cylinderGeometry args={[rt, rb ?? rt, h, seg]} />
      <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e ?? '#000'} emissiveIntensity={ei} />
    </mesh>
  )
}

export function Ball({ p, r, c, rough = 0.9, e, ei = 0 }: { p: V3; r: number; c: string; rough?: number; e?: string; ei?: number }) {
  return (
    <mesh position={p}>
      <sphereGeometry args={[r, 14, 12]} />
      <meshStandardMaterial color={c} roughness={rough} emissive={e ?? '#000'} emissiveIntensity={ei} />
    </mesh>
  )
}

const WOOD = '#5b3a22'
export function Chair({ x, z, rot, cushion = '#8b5a3c' }: { x: number; z: number; rot: number; cushion?: string }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <B p={[0, 0.46, 0]} s={[0.42, 0.06, 0.42]} c={cushion} r={0.7} />
      <B p={[0, 0.72, -0.19]} s={[0.42, 0.4, 0.045]} c={WOOD} r={0.6} />
      {[-1, 1].flatMap((a) => [-1, 1].map((b) => (
        <B key={`${a}${b}`} p={[a * 0.17, 0.22, b * 0.17]} s={[0.04, 0.44, 0.04]} c={WOOD} r={0.6} />
      )))}
    </group>
  )
}

export function Armchair({ x, z, rot }: { x: number; z: number; rot: number }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <B p={[0, 0.3, 0]} s={[0.72, 0.28, 0.7]} c="#5d4636" r={0.9} />
      <B p={[0, 0.62, -0.3]} s={[0.72, 0.5, 0.14]} c="#5d4636" r={0.9} />
      <B p={[-0.38, 0.45, 0]} s={[0.1, 0.34, 0.7]} c="#4a3629" r={0.9} />
      <B p={[0.38, 0.45, 0]} s={[0.1, 0.34, 0.7]} c="#4a3629" r={0.9} />
      <B p={[0, 0.1, 0]} s={[0.6, 0.12, 0.58]} c="#2a1f17" r={0.7} />
    </group>
  )
}

export function Stool({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <Cyl p={[0, 0.7, 0]} rt={0.21} h={0.07} c="#7a4b2c" r={0.6} />
      <Cyl p={[0, 0.35, 0]} rt={0.025} h={0.7} c="#1c1c1c" m={0.8} r={0.3} seg={8} />
      <Cyl p={[0, 0.03, 0]} rt={0.2} h={0.05} c="#1c1c1c" m={0.8} r={0.3} />
    </group>
  )
}

export function Plant({ x, z, s = 1, c = '#2f5d34' }: { x: number; z: number; s?: number; c?: string }) {
  return (
    <group position={[x, 0, z]} scale={s}>
      <Cyl p={[0, 0.25, 0]} rt={0.26} rb={0.2} h={0.5} c="#2d2824" r={0.6} />
      <Ball p={[0, 0.85, 0]} r={0.42} c={c} />
      <Ball p={[0.22, 1.15, 0.05]} r={0.3} c="#3d7040" />
      <Ball p={[-0.2, 1.05, -0.1]} r={0.3} c="#264d2b" />
    </group>
  )
}

export function Tree({ x, z, s = 1 }: { x: number; z: number; s?: number }) {
  return (
    <group position={[x, 0, z]} scale={s}>
      <Cyl p={[0, 1, 0]} rt={0.12} rb={0.2} h={2} c="#4a3524" seg={8} />
      <Ball p={[0, 2.6, 0]} r={1.25} c="#2c5c30" />
      <Ball p={[0.7, 2.2, 0.3]} r={0.95} c="#3a7038" />
      <Ball p={[-0.7, 2.3, -0.2]} r={1} c="#244d29" />
      <Ball p={[0.1, 3.3, 0.1]} r={0.8} c="#3f7a3c" />
    </group>
  )
}

export function Pendant({ x, z, y = 2.15 }: { x: number; z: number; y?: number }) {
  return (
    <group position={[x, 0, z]}>
      <Cyl p={[0, (y + 3.4) / 2, 0]} rt={0.008} h={3.4 - y} c="#111" seg={4} />
      <mesh position={[0, y, 0]}>
        <cylinderGeometry args={[0.07, 0.26, 0.2, 18, 1, true]} />
        <meshStandardMaterial color="#1a1612" roughness={0.5} metalness={0.6} side={THREE.DoubleSide} />
      </mesh>
      <Ball p={[0, y - 0.04, 0]} r={0.07} c="#ffd9a0" e="#ffb45a" ei={3} />
    </group>
  )
}
