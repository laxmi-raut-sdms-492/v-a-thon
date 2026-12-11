import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { OrbitControls as OrbitImpl } from 'three-stdlib'
import { BACK_Z, BOUNDS, DOOR_X, FRONT_Z, LEFT_X, RIGHT_X, VIEWS } from '@/lib/layout3d'

export type Phase = 'door' | 'intro' | 'explore'
export interface RigApi {
  flyTo: (pos: [number, number, number], target: [number, number, number], seconds?: number) => void
  /** fly to look at one table from the side the camera is already on */
  focus: (x: number, z: number, opts?: { dir?: [number, number]; inside?: boolean }) => void
}

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)
const v = (a: [number, number, number]) => new THREE.Vector3(...a)
const INTRO_SECONDS = 7.5

interface Props {
  phase: Phase
  onIntroDone: () => void
  apiRef: React.MutableRefObject<RigApi | null>
}

export function Rig({ phase, onIntroDone, apiRef }: Props) {
  const { camera } = useThree()
  const controls = useRef<OrbitImpl>(null)
  const t0 = useRef(0)
  const fly = useRef<{ fp: THREE.Vector3; ft: THREE.Vector3; tp: THREE.Vector3; tt: THREE.Vector3; t: number; dur: number } | null>(null)
  const keys = useRef(new Set<string>())

  const path = useMemo(() => {
    const end = VIEWS[0]
    return {
      pos: new THREE.CatmullRomCurve3([
        v([DOOR_X, 1.7, FRONT_Z + 9]), v([DOOR_X, 1.7, FRONT_Z + 3.6]), v([DOOR_X, 1.65, FRONT_Z - 0.4]),
        v([DOOR_X + 0.2, 1.75, FRONT_Z - 3]), v(end.pos),
      ]),
      look: new THREE.CatmullRomCurve3([
        v([DOOR_X, 1.7, FRONT_Z - 2]), v([DOOR_X, 1.9, FRONT_Z - 2]), v([DOOR_X + 0.6, 1.6, FRONT_Z - 8]),
        v([DOOR_X + 1.2, 1.3, 0]), v(end.target),
      ]),
    }
  }, [])

  useEffect(() => {
    apiRef.current = {
      flyTo: (pos, target, seconds = 1.8) => {
        const c = controls.current
        if (!c) return
        fly.current = { fp: camera.position.clone(), ft: c.target.clone(), tp: v(pos), tt: v(target), t: 0, dur: seconds }
      },
      focus: (x, z, opts) => {
        const c = controls.current
        if (!c) return
        const away = opts?.dir
          ? new THREE.Vector3(opts.dir[0], 0, opts.dir[1])
          : camera.position.clone().sub(new THREE.Vector3(x, 0, z)).setY(0)
        if (away.lengthSq() < 0.01) away.set(1, 0, 1)
        away.normalize().multiplyScalar(3.7)
        const tp = new THREE.Vector3(x + away.x, 2.6, z + away.z)
        if (opts?.inside) {
          tp.x = THREE.MathUtils.clamp(tp.x, LEFT_X + 0.5, RIGHT_X - 0.5)
          tp.z = THREE.MathUtils.clamp(tp.z, BACK_Z + 0.5, FRONT_Z - 0.5)
        }
        tp.x = THREE.MathUtils.clamp(tp.x, BOUNDS.x0, BOUNDS.x1)
        tp.z = THREE.MathUtils.clamp(tp.z, BOUNDS.z0, BOUNDS.z1)
        fly.current = { fp: camera.position.clone(), ft: c.target.clone(), tp, tt: new THREE.Vector3(x, 0.7, z), t: 0, dur: 1.4 }
      },
    }
    return () => { apiRef.current = null }
  }, [camera, apiRef])

  useEffect(() => {
    const dn = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return
      keys.current.add(e.key.toLowerCase())
    }
    const up = (e: KeyboardEvent) => keys.current.delete(e.key.toLowerCase())
    window.addEventListener('keydown', dn)
    window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', dn); window.removeEventListener('keyup', up) }
  }, [])

  useEffect(() => {
    if (phase === 'intro') t0.current = 0
  }, [phase])

  useFrame(({ clock }, dt) => {
    const c = controls.current
    if (!c) return
    if (phase === 'door') {
      const s = clock.elapsedTime
      camera.position.set(DOOR_X + Math.sin(s * 0.25) * 0.9, 1.75 + Math.sin(s * 0.4) * 0.05, FRONT_Z + 9)
      c.target.set(DOOR_X, 1.7, FRONT_Z - 2)
      camera.lookAt(c.target)
      return
    }
    if (phase === 'intro') {
      t0.current += dt
      const u = ease(Math.min(1, t0.current / INTRO_SECONDS))
      camera.position.copy(path.pos.getPoint(u))
      c.target.copy(path.look.getPoint(u))
      camera.lookAt(c.target)
      if (t0.current >= INTRO_SECONDS) onIntroDone()
      return
    }

    // walking with the keyboard
    const k = keys.current
    const fwd = (k.has('w') || k.has('arrowup') ? 1 : 0) - (k.has('s') || k.has('arrowdown') ? 1 : 0)
    const side = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0)
    if (fwd || side) {
      fly.current = null
      const f = new THREE.Vector3(); camera.getWorldDirection(f); f.y = 0; f.normalize()
      const r = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0))
      const step = (k.has('shift') ? 7 : 3.6) * dt
      const move = f.multiplyScalar(fwd * step).add(r.multiplyScalar(side * step))
      camera.position.add(move); c.target.add(move)
    }
    if (fly.current) {
      const f = fly.current
      f.t += dt
      const u = ease(Math.min(1, f.t / f.dur))
      camera.position.lerpVectors(f.fp, f.tp, u)
      c.target.lerpVectors(f.ft, f.tt, u)
      if (f.t >= f.dur) fly.current = null
    }
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, BOUNDS.x0, BOUNDS.x1)
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, BOUNDS.z0, BOUNDS.z1 + 6)
    camera.position.y = THREE.MathUtils.clamp(camera.position.y, 0.5, 22)
    c.target.x = THREE.MathUtils.clamp(c.target.x, BOUNDS.x0, BOUNDS.x1)
    c.target.z = THREE.MathUtils.clamp(c.target.z, BOUNDS.z0, BOUNDS.z1)
  })

  return (
    <OrbitControls
      ref={controls as never}
      makeDefault
      enabled={phase === 'explore'}
      enableDamping
      dampingFactor={0.08}
      minDistance={1.3}
      maxDistance={24}
      maxPolarAngle={Math.PI / 2.02}
      enablePan={false}
      rotateSpeed={0.6}
      zoomSpeed={0.8}
    />
  )
}
