import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import type { Spec3D } from '@/lib/layout3d'
import { Armchair, B, Ball, Chair, Cyl, Pendant } from './Furniture'
import { blobTexture, cardTexture } from './textures'
import { Roof } from './Restaurant'

interface Props {
  spec: Spec3D
  seats: number
  /** table is big enough for this party */
  fits: boolean
  /** has at least one free time on the chosen day */
  open: boolean
  hovered: boolean
  selected: boolean
  indoor: boolean
  onHover: (id: string | null) => void
  onSelect: (id: string) => void
}

const AMBER = new THREE.Color('#f5b83d')
const blob = blobTexture()

export function TableModel({ spec, seats, fits, open, hovered, selected, indoor, onHover, onSelect }: Props) {
  const { id, x, z, w, d, h, round, rot, chairs, kind } = spec
  const active = hovered || selected
  const card = useMemo(() => cardTexture(id, seats, open), [id, seats, open])
  const ring = useRef<THREE.Mesh>(null)
  const topMat = useRef<THREE.MeshStandardMaterial>(null)

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (ring.current) {
      const k = selected ? 1.12 + Math.sin(t * 3) * 0.06 : hovered ? 1.06 + Math.sin(t * 5) * 0.03 : 1
      ring.current.scale.setScalar(k)
      const m = ring.current.material as THREE.MeshBasicMaterial
      m.opacity = active ? 0.95 : fits && open ? 0.22 + Math.sin(t * 1.6 + x) * 0.06 : 0
    }
    if (topMat.current) {
      const target = active ? 0.55 : 0
      topMat.current.emissiveIntensity += (target - topMat.current.emissiveIntensity) * 0.15
    }
  })

  const reach = kind === 'booth' ? 1.0 : Math.max(w, d) / 2 + 0.85
  const wood = kind === 'lounge' ? '#2c2520' : '#7a4f2e'
  const interact = fits
  const R = kind === 'booth' ? 1.0 : reach

  return (
    <group position={[x, 0, z]}>
      {/* soft shadow on the floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
        <planeGeometry args={[R * 2.6, R * 2.6]} />
        <meshBasicMaterial map={blob} transparent depthWrite={false} />
      </mesh>

      {/* glow ring on the floor */}
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[R * 0.9, R * 1.02, 48]} />
        <meshBasicMaterial color={AMBER} transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>

      {/* the table */}
      <group rotation={[0, rot, 0]}>
        {round ? (
          <>
            <mesh position={[0, h, 0]}>
              <cylinderGeometry args={[w / 2, w / 2, 0.05, 36]} />
              <meshStandardMaterial ref={topMat} color={wood} roughness={0.5} emissive={AMBER} emissiveIntensity={0} />
            </mesh>
            <Cyl p={[0, h / 2, 0]} rt={0.05} h={h} c="#1c1c1c" m={0.7} r={0.4} seg={10} />
            <Cyl p={[0, 0.02, 0]} rt={w * 0.3} h={0.04} c="#1c1c1c" m={0.7} r={0.4} />
          </>
        ) : (
          <>
            <mesh position={[0, h, 0]}>
              <boxGeometry args={[w, 0.05, d]} />
              <meshStandardMaterial ref={topMat} color={wood} roughness={0.5} emissive={AMBER} emissiveIntensity={0} />
            </mesh>
            {kind === 'long' ? (
              [-1, 1].map((a) => <B key={a} p={[a * (w / 2 - 0.12), h / 2, 0]} s={[0.06, h, d - 0.2]} c="#1c1c1c" m={0.6} r={0.5} />)
            ) : (
              <>
                <Cyl p={[0, h / 2, 0]} rt={0.04} h={h} c="#1c1c1c" m={0.7} r={0.4} seg={8} />
                <B p={[0, 0.02, 0]} s={[w * 0.5, 0.04, w * 0.5]} c="#1c1c1c" m={0.7} r={0.4} />
              </>
            )}
          </>
        )}
      </group>

      {/* seating */}
      {kind === 'lounge'
        ? chairs.map((c, i) => <Armchair key={i} x={c.x} z={c.z} rot={c.rot} />)
        : chairs.map((c, i) => <Chair key={i} x={c.x} z={c.z} rot={c.rot} cushion={indoor ? '#8b5a3c' : '#4d6150'} />)}

      {kind === 'booth' && (
        <>
          {/* bench north, bench south, backrest on the wall side */}
          <B p={[0.05, 0.24, -0.62]} s={[1.1, 0.48, 0.42]} c="#6d2f2a" r={0.8} />
          <B p={[0.05, 0.62, -0.84]} s={[1.1, 0.4, 0.08]} c="#6d2f2a" r={0.8} />
          <B p={[0.05, 0.24, 0.62]} s={[1.1, 0.48, 0.42]} c="#6d2f2a" r={0.8} />
          <B p={[0.05, 0.62, 0.84]} s={[1.1, 0.4, 0.08]} c="#6d2f2a" r={0.8} />
          <B p={[-0.62, 0.3, 0]} s={[0.22, 0.6, 1.5]} c="#7b3630" r={0.8} />
          {/* wooden divider between booths */}
          <B p={[0, 0.65, 0.9]} s={[1.5, 1.3, 0.05]} c="#4a2f1b" r={0.5} />
          {id === 'T1' && <B p={[0, 0.65, -0.9]} s={[1.5, 1.3, 0.05]} c="#4a2f1b" r={0.5} />}
        </>
      )}

      {/* lamp and table card */}
      {open && fits && <Ball p={[0.18, h + 0.07, 0.1]} r={0.045} c="#ffd9a0" e="#ffb45a" ei={2.5} />}
      <mesh position={[-0.1, h + 0.1, -0.05]} rotation={[-0.45, 0, 0]}>
        <planeGeometry args={[0.24, 0.15]} />
        <meshBasicMaterial map={card} side={THREE.DoubleSide} />
      </mesh>

      {indoor && kind !== 'lounge' && <Roof><Pendant x={0} z={0} /></Roof>}

      {/* beam for the table you picked */}
      {selected && (
        <mesh position={[0, 1.4, 0]}>
          <cylinderGeometry args={[R * 0.85, R * 0.85, 2.8, 32, 1, true]} />
          <meshBasicMaterial color={AMBER} transparent opacity={0.09} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
        </mesh>
      )}
      {selected && <pointLight position={[0, 1.6, 0]} intensity={9} distance={5} color="#ffc070" decay={1.6} />}

      {/* invisible hit area, so a table is easy to hover */}
      {interact && (
        <mesh
          position={[0, 0.55, 0]}
          onPointerOver={(e) => { e.stopPropagation(); onHover(id); document.body.style.cursor = 'pointer' }}
          onPointerOut={() => { onHover(null); document.body.style.cursor = '' }}
          onClick={(e) => { e.stopPropagation(); onSelect(id) }}
        >
          <cylinderGeometry args={[R, R, 1.1, 20]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}
    </group>
  )
}
