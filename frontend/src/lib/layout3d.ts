import type { Table } from './types'

/** The room picture is 740 px wide; 1 px is this many metres in the 3D room. */
export const S = 0.035
const PIC = 740
export const wx = (px: number) => (px - PIC / 2) * S
export const wz = (py: number) => (py - PIC / 2) * S

export type TableKind = 'booth' | 'cafe' | 'round' | 'long' | 'lounge'
export interface Chair { x: number; z: number; rot: number }
export interface Spec3D {
  id: string
  kind: TableKind
  x: number
  z: number
  /** table top size along x and z, metres */
  w: number
  d: number
  h: number
  round: boolean
  rot: number
  chairs: Chair[]
  zone: string
}

const ring = (n: number, r: number, start = 0): Chair[] =>
  Array.from({ length: n }, (_, i) => {
    const a = start + (i / n) * Math.PI * 2
    return { x: Math.sin(a) * r, z: Math.cos(a) * r, rot: a + Math.PI }
  })

/** Chairs along the long sides (facing the table) plus one at each end. */
const sides = (w: number, d: number, perSide: number, ends: boolean): Chair[] => {
  const out: Chair[] = []
  for (let i = 0; i < perSide; i++) {
    const x = perSide === 1 ? 0 : -w / 2 + (w * (i + 0.5)) / perSide
    out.push({ x, z: d / 2 + 0.38, rot: Math.PI }, { x, z: -d / 2 - 0.38, rot: 0 })
  }
  if (ends) out.push({ x: w / 2 + 0.38, z: 0, rot: -Math.PI / 2 }, { x: -w / 2 - 0.38, z: 0, rot: Math.PI / 2 })
  return out
}

export function specFor(t: Table): Spec3D {
  const x = wx(((t.x + t.w / 2) / 100) * PIC)
  const z = wz(((t.y + t.h / 2) / 100) * PIC)
  const base = { id: t.id, x, z, zone: t.zone }
  const n = Number(t.id.slice(1))
  if (n <= 6) return { ...base, kind: 'booth', w: 0.95, d: 0.7, h: 0.76, round: false, rot: 0, chairs: [] }
  if (n <= 11) return { ...base, kind: 'cafe', w: 0.78, d: 0.78, h: 0.76, round: false, rot: Math.PI / 4, chairs: ring(4, 0.62, Math.PI / 4) }
  if (t.id === 'T12') return { ...base, kind: 'long', w: 1.7, d: 0.9, h: 0.76, round: false, rot: 0, chairs: sides(1.7, 0.9, 2, true) }
  if (t.id === 'T17') return { ...base, kind: 'long', w: 2.3, d: 0.9, h: 0.76, round: false, rot: Math.PI / 2, chairs: sides(2.3, 0.9, 3, true) }
  if (t.id === 'T18') return { ...base, kind: 'long', w: 1.6, d: 0.85, h: 0.76, round: false, rot: Math.PI / 2, chairs: sides(1.6, 0.85, 2, true) }
  if (t.id === 'T19') return { ...base, kind: 'long', w: 1.1, d: 0.8, h: 0.76, round: false, rot: 0, chairs: sides(1.1, 0.8, 1, true) }
  if (t.id === 'T20') return { ...base, kind: 'lounge', w: 0.9, d: 0.9, h: 0.45, round: true, rot: 0, chairs: ring(4, 0.9, Math.PI / 4) }
  return { ...base, kind: 'round', w: 1.1, d: 1.1, h: 0.76, round: true, rot: 0, chairs: ring(4, 0.78, Math.PI / 4) }
}

export const BOUNDS = { x0: -10.4, x1: 11.7, z0: -9.8, z1: 9.6 }
export const DOOR_X = wx(395)
export const FRONT_Z = wz(655)
export const BACK_Z = wz(70)
export const LEFT_X = wx(295)
export const RIGHT_X = wx(715)
export const WALL_H = 3.4

export interface View { name: string; pos: [number, number, number]; target: [number, number, number] }
export const VIEWS: View[] = [
  { name: 'Entrance', pos: [DOOR_X, 1.9, 7.4], target: [DOOR_X + 1.2, 1.1, 0] },
  { name: 'Booths', pos: [wx(520), 2.4, wz(300)], target: [wx(330), 0.8, wz(380)] },
  { name: 'Dining floor', pos: [wx(330), 2.6, wz(560)], target: [wx(404), 0.7, wz(350)] },
  { name: 'Window booth', pos: [wx(440), 2.2, wz(560)], target: [wx(535), 0.8, wz(612)] },
  { name: 'Lounge', pos: [wx(420), 2.2, wz(230)], target: [wx(362), 0.6, wz(128)] },
  { name: 'Garden', pos: [wx(250), 3.0, wz(420)], target: [wx(180), 0.6, wz(200)] },
  { name: 'Overview', pos: [DOOR_X + 1.5, 15, 12], target: [DOOR_X + 0.5, 0, -0.5] },
]
