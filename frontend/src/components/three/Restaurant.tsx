import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { BACK_Z, DOOR_X, FRONT_Z, LEFT_X, RIGHT_X, WALL_H, wx, wz } from '@/lib/layout3d'
import { B, Ball, Cyl, Plant, Stool, Tree, type V3 } from './Furniture'
import { artTexture, grassTexture, gravelTexture, signTexture, skyTexture, woodTexture } from './textures'

const W = RIGHT_X - LEFT_X
const D = FRONT_Z - BACK_Z
const CX = (LEFT_X + RIGHT_X) / 2
const CZ = (BACK_Z + FRONT_Z) / 2

/** Things on the ceiling vanish when you look from above, so the room opens like a dollhouse. */
export function Roof({ children }: { children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null)
  useFrame(({ camera }) => { if (g.current) g.current.visible = camera.position.y < WALL_H - 0.1 })
  return <group ref={g}>{children}</group>
}

function Floor() {
  const wood = useMemo(() => { const t = woodTexture(); t.repeat.set(W / 2.6, D / 2.6); return t }, [])
  const deck = useMemo(() => { const t = woodTexture(6); t.repeat.set(2.4, 2.6); return t }, [])
  const gravel = useMemo(() => { const t = gravelTexture(); t.repeat.set(6, 8); return t }, [])
  const grass = useMemo(() => { const t = grassTexture(); t.repeat.set(30, 30); return t }, [])
  const gx0 = wx(90), gx1 = LEFT_X
  const dz0 = wz(110), dz1 = wz(300)
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.06, 0]}>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial map={grass} roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[CX, 0, CZ]}>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial map={wood} roughness={0.42} metalness={0.05} />
      </mesh>
      {/* deck */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(gx0 + gx1) / 2 - 0.3, 0.05, (dz0 + dz1) / 2]}>
        <planeGeometry args={[gx1 - gx0 - 0.6, dz1 - dz0]} />
        <meshStandardMaterial map={deck} roughness={0.6} />
      </mesh>
      {/* gravel path */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(gx0 + gx1) / 2, 0.02, (dz1 + FRONT_Z - 0.4) / 2]}>
        <planeGeometry args={[gx1 - gx0 - 0.5, FRONT_Z - 0.4 - dz1]} />
        <meshStandardMaterial map={gravel} roughness={1} />
      </mesh>
      {/* pavement and road outside */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, FRONT_Z + 2]}>
        <planeGeometry args={[60, 4]} />
        <meshStandardMaterial color="#6f6a64" roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, FRONT_Z + 9]}>
        <planeGeometry args={[80, 10]} />
        <meshStandardMaterial color="#232428" roughness={0.8} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, DOOR_X < 0 ? FRONT_Z + 0.3 : FRONT_Z + 0.3]}>
        <planeGeometry args={[2.2, 1]} />
        <meshStandardMaterial color="#5a1f1f" roughness={1} />
      </mesh>
    </>
  )
}

function Shell() {
  const sign = useMemo(() => signTexture('MEZBAN', 'KITCHEN & TABLES'), [])
  const doorW = 2.6
  const dl = DOOR_X - doorW / 2, dr = DOOR_X + doorW / 2
  const wall = '#3b2f27'
  const inner = '#2a221d'
  const winTex = useMemo(() => artTexture(1), [])
  const a0 = useMemo(() => artTexture(0), [])
  const a2 = useMemo(() => artTexture(2), [])
  return (
    <>
      {/* ceiling: seen from inside only, so the room opens up when you look from above */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[CX, WALL_H, CZ]}>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial color="#21190f" roughness={0.9} />
      </mesh>
      <Roof>
        {Array.from({ length: 8 }, (_, i) => (
          <B key={i} p={[CX, WALL_H - 0.1, BACK_Z + 1.2 + i * (D / 8)]} s={[W, 0.2, 0.22]} c="#3a2616" r={0.7} />
        ))}
      </Roof>

      {/* back wall with three windows */}
      <mesh position={[CX, WALL_H / 2, BACK_Z]}>
        <planeGeometry args={[W, WALL_H]} />
        <meshStandardMaterial color={inner} roughness={0.95} />
      </mesh>
      {[wx(335), wx(375), wx(415)].map((x, i) => (
        <group key={i} position={[x + 0.2, 1.9, BACK_Z + 0.03]}>
          <mesh><planeGeometry args={[1.1, 1.5]} /><meshBasicMaterial color="#26356b" /></mesh>
          <B p={[0, 0, 0.02]} s={[0.05, 1.5, 0.03]} c="#17110c" />
          <B p={[0, 0, 0.02]} s={[1.1, 0.05, 0.03]} c="#17110c" />
          <B p={[0, 0.77, 0.02]} s={[1.2, 0.06, 0.04]} c="#17110c" />
          <B p={[0, -0.77, 0.02]} s={[1.2, 0.06, 0.04]} c="#17110c" />
        </group>
      ))}
      {/* right wall */}
      <mesh position={[RIGHT_X, WALL_H / 2, CZ]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[D, WALL_H]} />
        <meshStandardMaterial color={inner} roughness={0.95} />
      </mesh>
      {/* left wall: solid behind the booths, glass towards the garden */}
      <mesh position={[LEFT_X, WALL_H / 2, (wz(300) + FRONT_Z) / 2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[FRONT_Z - wz(300), WALL_H]} />
        <meshStandardMaterial color={inner} roughness={0.95} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[LEFT_X + 0.02, 1.75, wz(330 + i * 90 + 15)]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[1.1, 0.8]} />
          <meshStandardMaterial map={[a0, winTex, a2][i]} roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[LEFT_X, WALL_H / 2, (BACK_Z + wz(300)) / 2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[wz(300) - BACK_Z, WALL_H]} />
        <meshStandardMaterial color="#9fd0ff" transparent opacity={0.08} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      {[BACK_Z + 0.1, wz(130), wz(215), wz(300) - 0.1].map((z, i) => (
        <B key={i} p={[LEFT_X, WALL_H / 2, z]} s={[0.12, WALL_H, 0.12]} c="#17110c" />
      ))}
      <B p={[LEFT_X, WALL_H - 0.08, (BACK_Z + wz(300)) / 2]} s={[0.12, 0.16, wz(300) - BACK_Z]} c="#17110c" />

      {/* front wall with the door opening */}
      <B p={[(LEFT_X + dl) / 2, WALL_H / 2, FRONT_Z]} s={[dl - LEFT_X, WALL_H, 0.35]} c={wall} r={0.95} />
      <B p={[(dr + RIGHT_X) / 2, WALL_H / 2, FRONT_Z]} s={[RIGHT_X - dr, WALL_H, 0.35]} c={wall} r={0.95} />
      <B p={[DOOR_X, (WALL_H + 2.7) / 2, FRONT_Z]} s={[doorW, WALL_H - 2.7, 0.35]} c={wall} r={0.95} />
      {/* door frame and open glass doors */}
      <B p={[dl, 1.35, FRONT_Z + 0.05]} s={[0.12, 2.7, 0.4]} c="#17110c" />
      <B p={[dr, 1.35, FRONT_Z + 0.05]} s={[0.12, 2.7, 0.4]} c="#17110c" />
      {[-1, 1].map((a) => (
        <group key={a} position={[DOOR_X + a * (doorW / 2 - 0.04), 1.3, FRONT_Z + 0.2]} rotation={[0, a * 1.1, 0]}>
          <mesh position={[-a * 0.6, 0, 0]}>
            <boxGeometry args={[1.2, 2.5, 0.04]} />
            <meshStandardMaterial color="#9fd0ff" transparent opacity={0.22} roughness={0.1} depthWrite={false} />
          </mesh>
          <B p={[-a * 0.6, 0, 0]} s={[1.24, 0.06, 0.06]} c="#2a1c10" />
        </group>
      ))}
      {/* shop windows */}
      {[(LEFT_X + dl) / 2, (dr + RIGHT_X) / 2 + 3].map((x, i) => (
        <group key={i} position={[x, 1.5, FRONT_Z + 0.2]}>
          <mesh><planeGeometry args={[Math.abs(i === 0 ? dl - LEFT_X - 1.4 : 4), 1.5]} /><meshStandardMaterial color="#ffcf8a" emissive="#ff9d3a" emissiveIntensity={0.55} transparent opacity={0.55} /></mesh>
        </group>
      ))}
      {/* sign and awning */}
      <mesh position={[DOOR_X, 3.1, FRONT_Z + 0.22]}>
        <planeGeometry args={[3.4, 0.85]} />
        <meshBasicMaterial map={sign} />
      </mesh>
      <B p={[DOOR_X, 2.75, FRONT_Z + 0.8]} s={[3.2, 0.06, 1.4]} c="#6b1f1f" rot={[0.25, 0, 0]} />
      <pointLight position={[DOOR_X, 2.6, FRONT_Z + 1.4]} intensity={10} distance={9} color="#ffbf70" />
      {/* planters at the door */}
      <Plant x={dl - 0.7} z={FRONT_Z + 0.9} s={1.1} />
      <Plant x={dr + 0.7} z={FRONT_Z + 0.9} s={1.1} />

      {/* restroom block */}
      <B p={[(wx(415) + RIGHT_X) / 2, WALL_H / 2, wz(175)]} s={[RIGHT_X - wx(415), WALL_H, 0.2]} c="#d8d0c4" r={0.9} />
      {[wx(470), wx(540), wx(600)].map((x, i) => (
        <B key={i} p={[x, WALL_H / 2, (BACK_Z + wz(175)) / 2]} s={[0.12, WALL_H, wz(175) - BACK_Z]} c="#d8d0c4" r={0.9} />
      ))}
      <B p={[wx(440), 1.05, wz(175) + 0.12]} s={[0.9, 2.1, 0.05]} c="#4a3524" r={0.6} />
      <B p={[wx(520), 1.05, wz(175) + 0.12]} s={[0.9, 2.1, 0.05]} c="#4a3524" r={0.6} />
    </>
  )
}

function Bar() {
  const x0 = wx(465), z0 = wz(285), z1 = wz(505), x1 = wx(590)
  const top = '#e8e3da'
  const stools: V3[] = []
  for (let z = z0 + 0.3; z < z1; z += 0.78) stools.push([x0 - 0.78, 0, z])
  for (let x = x0 + 0.9; x < x1; x += 0.78) stools.push([x, 0, z1 + 0.78])
  return (
    <group>
      <B p={[x0, 0.52, (z0 + z1) / 2]} s={[0.7, 1.04, z1 - z0]} c="#2a2724" r={0.7} />
      <B p={[x0, 1.06, (z0 + z1) / 2]} s={[0.9, 0.07, z1 - z0 + 0.2]} c={top} r={0.25} m={0.1} />
      <B p={[(x0 + x1) / 2, 0.52, z1]} s={[x1 - x0, 1.04, 0.7]} c="#2a2724" r={0.7} />
      <B p={[(x0 + x1) / 2 + 0.1, 1.06, z1]} s={[x1 - x0 + 0.2, 0.07, 0.9]} c={top} r={0.25} m={0.1} />
      <B p={[x0 - 0.37, 0.6, (z0 + z1) / 2]} s={[0.03, 0.04, z1 - z0]} c="#ffcf8a" e="#ffb45a" ei={2} />
      {stools.map((p, i) => <Stool key={i} x={p[0]} z={p[2]} />)}
      {/* bottles on the back bar */}
      <B p={[x0 + 0.62, 1.6, (z0 + z1) / 2]} s={[0.25, 0.05, z1 - z0 - 0.4]} c="#4a3524" />
      {Array.from({ length: 12 }, (_, i) => (
        <Cyl key={i} p={[x0 + 0.62, 1.78, z0 + 0.6 + i * ((z1 - z0 - 1.2) / 11)]} rt={0.045} h={0.3} c={['#2f6b3f', '#7a3a1c', '#27408b', '#8b6b1c'][i % 4]} r={0.2} seg={8} />
      ))}
    </group>
  )
}

function Kitchen() {
  const cx = wx(600), cz = wz(312), w = 5.6, d = 8.9
  const glass = <meshStandardMaterial color="#a8d8ff" transparent opacity={0.16} roughness={0.05} metalness={0.2} depthWrite={false} />
  return (
    <group position={[cx, 0, cz]}>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w, d]} />
        <meshStandardMaterial color="#3a3d40" roughness={0.6} />
      </mesh>
      {[[0, d / 2, w, 0.05], [0, -d / 2, w, 0.05]].map(([x, z, ww, t], i) => (
        <mesh key={i} position={[x, 1.3, z]}><boxGeometry args={[ww, 2.6, t]} />{glass}</mesh>
      ))}
      {[-w / 2, w / 2].map((x, i) => (
        <mesh key={i} position={[x, 1.3, 0]}><boxGeometry args={[0.05, 2.6, d]} />{glass}</mesh>
      ))}
      {[[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]].map(([x, z], i) => (
        <B key={i} p={[x, 1.3, z]} s={[0.1, 2.6, 0.1]} c="#b8bcc2" m={0.8} r={0.3} />
      ))}
      <Roof><B p={[0, 2.62, 0]} s={[w, 0.08, d]} c="#b8bcc2" m={0.8} r={0.3} /></Roof>
      {/* counters, island, hood */}
      <B p={[w / 2 - 0.5, 0.45, 0]} s={[0.9, 0.9, d - 1]} c="#b9bec4" m={0.8} r={0.3} />
      <B p={[-w / 2 + 0.5, 0.45, -1]} s={[0.9, 0.9, d - 3]} c="#b9bec4" m={0.8} r={0.3} />
      <B p={[0, 0.45, 0.5]} s={[1.3, 0.9, 3.6]} c="#c8ccd2" m={0.8} r={0.25} />
      <Roof><B p={[0, 2.0, 0.5]} s={[1.5, 0.5, 2.2]} c="#9a9ea4" m={0.8} r={0.3} /></Roof>
      {[-1.2, 1.4].map((z, i) => (
        <group key={i} position={[0.2, 0, z]}>
          <Cyl p={[0, 1.2, 0]} rt={0.2} rb={0.24} h={0.7} c="#f4f4f2" r={0.8} />
          <Ball p={[0, 1.75, 0]} r={0.17} c="#e8c9a8" />
          <Cyl p={[0, 1.93, 0]} rt={0.14} rb={0.16} h={0.3} c="#ffffff" r={0.8} />
        </group>
      ))}
      <pointLight position={[0, 2.3, 0]} intensity={10} distance={9} color="#e6f2ff" />
    </group>
  )
}

function Garden() {
  const beds: [number, number, number, number][] = [
    [128, 345, 56, 38], [150, 432, 92, 40], [160, 540, 74, 44], [175, 618, 80, 32], [200, 330, 52, 40],
  ]
  const trees: [number, number, number][] = [
    [50, 640, 1.5], [78, 300, 1.3], [60, 395, 1.4], [95, 475, 1.2], [260, 300, 1.2], [268, 430, 1.1], [235, 470, 1], [250, 600, 1.2],
  ]
  const posts: [number, number][] = [[105, 120], [285, 120], [105, 295], [285, 295]]
  const lights = useMemo(() => {
    const out: V3[] = []
    const line = (a: [number, number], b: [number, number]) => {
      for (let i = 0; i <= 10; i++) {
        const t = i / 10
        out.push([wx(a[0] + (b[0] - a[0]) * t), 2.9 - Math.sin(t * Math.PI) * 0.35, wz(a[1] + (b[1] - a[1]) * t)])
      }
    }
    line(posts[0], posts[1]); line(posts[2], posts[3]); line(posts[0], posts[3]); line(posts[1], posts[2]); line(posts[0], posts[3])
    return out
  }, [])
  return (
    <group>
      {beds.map(([cx, cy, w, h], i) => (
        <group key={i} position={[wx(cx), 0, wz(cy)]}>
          <B p={[0, 0.25, 0]} s={[w * 0.035, 0.5, h * 0.035]} c="#6b4a2c" r={0.8} />
          <B p={[0, 0.52, 0]} s={[w * 0.035 - 0.12, 0.05, h * 0.035 - 0.12]} c="#2e2118" />
          {Array.from({ length: 9 }, (_, k) => (
            <Ball key={k} p={[((k % 3) - 1) * w * 0.011, 0.72 + (k % 2) * 0.1, (Math.floor(k / 3) - 1) * h * 0.011]} r={0.13} c={['#d6577a', '#e0b84a', '#7a5fd1', '#3f8a46', '#e0703a'][(i + k) % 5]} />
          ))}
        </group>
      ))}
      {trees.map(([x, y, s], i) => <Tree key={i} x={wx(x)} z={wz(y)} s={s} />)}
      {/* hedge round the deck */}
      <B p={[wx(92), 0.7, wz(205)]} s={[0.6, 1.4, wz(300) - wz(100)]} c="#244d29" r={1} />
      <B p={[wx(190), 0.7, wz(100)]} s={[wx(290) - wx(92), 1.4, 0.6]} c="#244d29" r={1} />
      <B p={[wx(92), 0.9, wz(470)]} s={[0.6, 1.8, wz(660) - wz(300)]} c="#1f4425" r={1} />
      {/* string lights */}
      {posts.map(([x, y], i) => <Cyl key={i} p={[wx(x), 1.5, wz(y)]} rt={0.05} h={3} c="#1c1c1c" seg={8} />)}
      {lights.map((p, i) => <Ball key={i} p={p} r={0.045} c="#ffe1a8" e="#ffb85a" ei={3} />)}
      <pointLight position={[wx(195), 2.8, wz(200)]} intensity={14} distance={9} color="#ffc27a" decay={1.5} />
      <pointLight position={[wx(195), 2.8, wz(250)]} intensity={8} distance={7} color="#ffc27a" decay={1.5} />
      <pointLight position={[wx(185), 3, wz(450)]} intensity={5} distance={9} color="#9ab8ff" decay={1.5} />
    </group>
  )
}

function Decor() {
  return (
    <group>
      {/* lounge rug and plants */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[wx(360), 0.015, wz(130)]}>
        <planeGeometry args={[3.2, 2.6]} />
        <meshStandardMaterial color="#6b3a2a" roughness={1} />
      </mesh>
      <Plant x={wx(320)} z={wz(110)} />
      <Plant x={wx(318)} z={wz(255)} s={0.9} />
      <Plant x={wx(500)} z={wz(600)} s={1.1} />
      <Plant x={wx(700)} z={wz(520)} s={1.2} />
      <Plant x={wx(405)} z={wz(225)} s={0.9} />
      {/* host stand at the door */}
      <B p={[DOOR_X + 2.3, 0.55, FRONT_Z - 1.3]} s={[0.9, 1.1, 0.5]} c="#3a2616" r={0.6} />
      <B p={[DOOR_X + 2.3, 1.12, FRONT_Z - 1.3]} s={[1, 0.05, 0.6]} c="#d9cdb8" r={0.3} />
      {/* lounge shelf on the back wall */}
      <B p={[wx(440), 1.4, BACK_Z + 0.2]} s={[1.6, 0.05, 0.3]} c="#4a3524" />
      <B p={[wx(440), 1.9, BACK_Z + 0.2]} s={[1.6, 0.05, 0.3]} c="#4a3524" />
      {[0, 1, 2, 3, 4, 5].map((i) => <Cyl key={i} p={[wx(440) - 0.65 + i * 0.26, 2.05, BACK_Z + 0.2]} rt={0.05} h={0.28} c={['#7a3a1c', '#2f6b3f', '#8b6b1c'][i % 3]} seg={8} />)}
      {/* wall lights on the right wall */}
      {Array.from({ length: 6 }, (_, i) => (
        <B key={i} p={[RIGHT_X - 0.1, 2.1, wz(200 + i * 80)]} s={[0.12, 0.3, 0.14]} c="#ffcf8a" e="#ffb45a" ei={1.6} />
      ))}
    </group>
  )
}

function Street() {
  const lamps = [DOOR_X - 4.2, DOOR_X + 4.2]
  return (
    <group>
      {lamps.map((x, i) => (
        <group key={i} position={[x, 0, FRONT_Z + 3.2]}>
          <Cyl p={[0, 2, 0]} rt={0.05} rb={0.08} h={4} c="#1a1a1a" seg={8} />
          <Ball p={[0, 4.05, 0]} r={0.22} c="#ffe8c0" e="#ffc070" ei={3} />
          <pointLight position={[0, 3.8, 0]} intensity={16} distance={11} color="#ffc98a" decay={1.6} />
        </group>
      ))}
      {[-18, -10, 14, 22].map((x, i) => <Tree key={i} x={x} z={FRONT_Z + 3.6} s={0.9} />)}
      {/* buildings across the road */}
      {[-24, -9, 8, 24].map((x, i) => (
        <B key={i} p={[x, 6 + (i % 2) * 2, FRONT_Z + 30]} s={[12, 12 + (i % 2) * 4, 6]} c={['#1d1f2b', '#251f26', '#1b2430', '#221d1b'][i]} r={1} />
      ))}
    </group>
  )
}

export function Restaurant() {
  const sky = useMemo(() => skyTexture(), [])
  return (
    <>
      <mesh>
        <sphereGeometry args={[90, 24, 16]} />
        <meshBasicMaterial map={sky} side={THREE.BackSide} fog={false} />
      </mesh>
      <ambientLight intensity={0.55} color="#ffe6c8" />
      <hemisphereLight args={['#7e8cff', '#3a2a1c', 0.45]} />
      <directionalLight position={[-12, 18, 10]} intensity={0.35} color="#9fb0ff" />
      {/* warm light inside */}
      {([
        [-1.0, 2.7, -3.5], [-1.0, 2.7, 2.5], [1.6, 2.7, 6.2], [2.2, 2.7, -0.5], [6.5, 2.7, 6.4], [0.2, 2.6, -8],
        [4.5, 2.4, 1.2], [4.5, 2.4, -3],
      ] as V3[]).map((p, i) => <pointLight key={i} position={p} intensity={14} distance={11} decay={1.5} color="#ffb870" />)}
      <Floor />
      <Shell />
      <Bar />
      <Kitchen />
      <Garden />
      <Decor />
      <Street />
    </>
  )
}
