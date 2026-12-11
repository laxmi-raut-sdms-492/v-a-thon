import { useEffect, useRef, useState } from 'react'
import { Maximize2, Minus, Plus, RotateCcw, RotateCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Reservation, Table, TableInfo, TableStatus } from '@/lib/types'
import { CLOSE, OPEN, fmt12, nowMin, tableInfo, toMin } from '@/lib/booking'

const GLOW: Record<TableStatus, string> = {
  free: '#34d399', reserved: '#fbbf24', occupied: '#fb7185', cleaning: '#94a3b8',
}
const LABEL: Record<TableStatus, string> = {
  free: 'Free', reserved: 'Reserved', occupied: 'Occupied', cleaning: 'Cleaning',
}
const GUEST_LABEL: Record<TableStatus, string> = {
  free: 'Available', reserved: 'Taken', occupied: 'Taken', cleaning: 'Taken',
}
const LEGEND: TableStatus[] = ['free', 'reserved', 'occupied', 'cleaning']

const first = (n: string) => n.split(' ')[0]
function detail(info: TableInfo) {
  const r = info.res
  if (info.status === 'occupied' && r) return `${r.name} until ${fmt12(toMin(r.time) + r.duration)}`
  if (info.status === 'reserved' && r) return `Held for ${first(r.name)} at ${fmt12(toMin(r.time))}`
  if (info.status === 'cleaning') return 'Being reset'
  return info.next ? `Free until ${fmt12(toMin(info.next.time))}` : 'Free all evening'
}

/* One table on the picture: a glowing ring plus a hotspot that always faces the viewer. */
interface MProps {
  t: Table
  info: TableInfo
  index: number
  zoom: number
  angle: number
  guest?: boolean
  labels: Record<TableStatus, string>
  selected: boolean
  hover: boolean
  glowing: boolean
  flash: boolean
  onHover: (id: string | null) => void
  onSelect: (id: string) => void
}

function Marker({ t, info, index, zoom, angle, guest, labels, selected, hover, glowing, flash, onHover, onSelect }: MProps) {
  const color = GLOW[info.status]
  const active = selected || hover
  const taken = info.status !== 'free'
  // one pip per seat, spread round the table
  const pips = Array.from({ length: t.seats }, (_, i) => {
    const a = (i / t.seats) * Math.PI * 2 - Math.PI / 2
    return { x: 50 + Math.cos(a) * 62, y: 50 + Math.sin(a) * 62 }
  })
  return (
    <div
      className="absolute"
      style={{
        left: `${t.x}%`, top: `${t.y}%`, width: `${t.w}%`, height: `${t.h}%`,
        transformStyle: 'preserve-3d', zIndex: active ? 5 : 1,
      }}
    >
      <div
        onPointerEnter={() => onHover(t.id)}
        onPointerLeave={() => onHover(null)}
        onClick={(e) => { e.stopPropagation(); onSelect(t.id) }}
        className={`absolute inset-0 cursor-pointer ${selected || glowing || flash ? 'anim-breathe' : 'anim-pop'}`}
        style={{
          borderRadius: t.shape === 'round' ? '50%' : '12px',
          border: active || glowing ? `2px solid ${color}` : taken ? `1.5px solid ${color}99` : guest ? `1.5px solid ${color}aa` : '1.5px solid transparent',
          background: taken ? `${color}${info.status === 'reserved' ? '38' : '2e'}` : active || glowing ? `${color}22` : guest ? `${color}18` : 'transparent',
          boxShadow: active || glowing ? `0 0 22px ${color}bb` : 'none',
          animationDelay: selected || glowing || flash ? undefined : `${index * 40}ms`,
          transition: 'box-shadow .3s, background .3s, border-color .3s',
        }}
      />
      {pips.map((p, i) => (
        <span
          key={i}
          className="pointer-events-none absolute size-[7px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-black/50"
          style={{ left: `${p.x}%`, top: `${p.y}%`, background: taken ? color : '#f5efe4', opacity: taken ? 0.95 : 0.9 }}
        />
      ))}
      <div
        style={{
          position: 'absolute', left: '50%', top: '50%',
          transform: `translateZ(${active ? 70 : 46}px) rotateZ(${-angle}deg) rotateY(calc(var(--ry) * -1)) rotateX(calc(var(--rx) * -1)) scale(${1 / zoom})`,
          transition: 'transform .5s cubic-bezier(.2,.8,.2,1)',
        }}
      >
        <button
          type="button"
          aria-label={`Table ${t.id}, ${t.seats} seats, ${labels[info.status].toLowerCase()}`}
          onFocus={() => onHover(t.id)}
          onBlur={() => onHover(null)}
          onPointerEnter={() => onHover(t.id)}
          onPointerLeave={() => onHover(null)}
          onClick={(e) => { e.stopPropagation(); onSelect(t.id) }}
          className={`absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 whitespace-nowrap rounded-full border px-1.5 py-0.5 ${guest ? 'text-[11px]' : 'text-[10px]'} font-semibold text-white backdrop-blur transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
            selected ? 'scale-125 border-primary bg-black/85' : active ? 'scale-125 border-white/40 bg-black/80' : 'border-white/25 bg-black/60'
          }`}
        >
          {t.id}
          {taken && <span className="rounded-full px-1 text-[9px] font-bold uppercase tracking-wide text-black" style={{ background: color }}>{labels[info.status]}</span>}
          {active && <span className="font-normal text-white/80">· {t.seats} seats{taken ? '' : ` · ${labels[info.status]}`}</span>}
        </button>
      </div>
    </div>
  )
}

/* ---------- the whole room ---------- */
interface Props {
  tables: Table[]
  reservations: Reservation[]
  cleaning: string[]
  date: string
  view: number
  now: number
  glowing: string[]
  flash: string[]
  selected: string | null
  onSelect: (id: string | null) => void
  onManage?: (id: string) => void
  onReserve?: (id: string) => void
  onView?: (m: number) => void
  /** Guest mode: shows only availability, never other guests' details. */
  guest?: {
    isAvailable: (t: Table) => boolean
    /** tables big enough for the party; others are not drawn */
    fits: (t: Table) => boolean
    whenLabel: string
    chosen: string[] | null
    onChoose: (id: string) => void
  }
}

export function Room3D({
  tables, reservations, cleaning, date, view, now, glowing, flash, selected, onSelect,
  onManage = () => {}, onReserve = () => {}, onView = () => {}, guest,
}: Props) {
  const labels = guest ? GUEST_LABEL : LABEL
  const legend: TableStatus[] = guest ? ['free', 'cleaning'] : LEGEND
  const stage = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState(520)
  const [hover, setHover] = useState<string | null>(null)
  // The plan can be turned in 90 degree steps; the choice is remembered for both screens.
  const [angle, setAngle] = useState(() => {
    const saved = Number(localStorage.getItem('mezban-rot'))
    return Number.isFinite(saved) && localStorage.getItem('mezban-rot') !== null ? saved : 90
  })
  const turn = (by: number) => setAngle((a) => {
    localStorage.setItem('mezban-rot', String(a + by))
    return a + by
  })
  // guests start at the front door and glide into the room
  const [walked, setWalked] = useState(!guest)
  useEffect(() => {
    if (walked) return
    const id = setTimeout(() => setWalked(true), 500)
    return () => clearTimeout(id)
  }, [walked])
  const isGuest = !!guest
  const shown = guest ? tables.filter(guest.fits) : tables

  // Guest view: pinch, wheel and drag to look closer. Markers live inside the same transform,
  // so they stay on their tables at every zoom level.
  const [pan, setPan] = useState({ x: 0, y: 0, k: 1 })
  const ptrs = useRef(new Map<number, { x: number; y: number }>())
  const start = useRef({ x: 0, y: 0 })
  const pinch = useRef<{ d: number; k: number } | null>(null)
  const dragged = useRef(false)
  const fixPan = (p: { x: number; y: number; k: number }) => {
    const k = Math.min(4, Math.max(1, p.k))
    const lim = ((k - 1) * size) / 2
    return { k, x: Math.min(lim, Math.max(-lim, p.x)), y: Math.min(lim, Math.max(-lim, p.y)) }
  }
  const zoomBy = (f: number) => setPan((p) => fixPan({ ...p, k: p.k * f }))
  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    start.current = { x: e.clientX, y: e.clientY }
    dragged.current = false
    if (ptrs.current.size === 2) {
      const [a, b] = [...ptrs.current.values()]
      pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, k: pan.k }
    }
  }
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const prev = ptrs.current.get(e.pointerId)
    if (!prev) return
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (ptrs.current.size === 2 && pinch.current) {
      const [a, b] = [...ptrs.current.values()]
      const k = pinch.current.k * (Math.hypot(a.x - b.x, a.y - b.y) / pinch.current.d)
      dragged.current = true
      setPan((p) => fixPan({ ...p, k }))
    } else if (ptrs.current.size === 1) {
      if (Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 6) dragged.current = true
      if (dragged.current && pan.k > 1) {
        const dx = e.clientX - prev.x
        const dy = e.clientY - prev.y
        setPan((p) => fixPan({ ...p, x: p.x + dx, y: p.y + dy }))
      }
    }
  }
  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    ptrs.current.delete(e.pointerId)
    if (ptrs.current.size < 2) pinch.current = null
  }

  useEffect(() => {
    const el = stage.current
    if (!el) return
    const fit = () => setSize(isGuest
      ? Math.max(240, Math.min(el.clientWidth / 1.13, el.clientHeight * 0.91)) // the tilt widens the near edge about 11%
      : Math.max(260, Math.min(el.clientWidth * 1.1, el.clientHeight * 1.14)))
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [isGuest])

  const infos = Object.fromEntries(
    tables.map((t) => [
      t.id,
      guest
        ? ({ status: guest.isAvailable(t) ? 'free' : 'cleaning' } as TableInfo)
        : tableInfo(t.id, date, view, now, reservations, cleaning),
    ]),
  ) as Record<string, TableInfo>
  const counts = legend.map((s) => shown.filter((t) => infos[t.id].status === s).length)
  const sel = tables.find((t) => t.id === selected) ?? null
  const selInfo = sel ? infos[sel.id] : null

  const door = !walked
  const view2d = sel ? { x: 0, y: 0, k: 1 } : pan
  const zoom = door ? 2.6 : sel ? 2.3 : 1
  const tx = door ? -0.02 * size : sel ? ((50 - (sel.x + sel.w / 2)) / 100) * size : 0
  const ty = door ? -0.4 * size : sel ? ((50 - (sel.y + sel.h / 2)) / 100) * size : 0
  const tilt = door ? ' translateZ(0) rotateX(26deg)' : ''

  const look = (e: React.PointerEvent<HTMLDivElement>) => {
    const b = e.currentTarget.getBoundingClientRect()
    const px = (e.clientX - b.left) / b.width - 0.5
    const py = (e.clientY - b.top) / b.height - 0.5
    e.currentTarget.style.setProperty('--rx', `${20 - py * 5}deg`)
    e.currentTarget.style.setProperty('--ry', `${px * 6}deg`)
  }
  const reset = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.style.setProperty('--rx', '20deg')
    e.currentTarget.style.setProperty('--ry', '0deg')
  }

  return (
    <section
      className={guest ? 'relative flex h-full min-h-0 flex-col' : 'anim-rise rounded-2xl border bg-card p-4 shadow-sm'}
      aria-label="Dining room"
    >
      <div className={guest ? 'pointer-events-none absolute inset-x-3 top-3 z-20 flex flex-wrap items-start justify-between gap-2' : 'mb-3 flex flex-wrap items-end justify-between gap-3'}>
        <div className={guest ? 'pointer-events-auto rounded-xl bg-black/50 px-3 py-2 backdrop-blur' : ''}>
          <p className="text-xs uppercase tracking-[0.2em] text-primary">{guest ? 'Our restaurant' : 'The room'}</p>
          <h2 className={`font-display font-semibold leading-tight ${guest ? 'text-2xl' : 'text-3xl'}`}>See the whole room</h2>
          <p className={`text-sm text-muted-foreground ${guest ? 'max-w-md' : ''}`}>
            {guest
              ? `Booths, dining floor, window booth, lounge and garden. Showing what is free at ${guest.whenLabel}. Tap a table to look closer.`
              : `Showing ${fmt12(view)}${view === now ? ' (now)' : ''}. Move your mouse to look around, pick a table to zoom in.`}
          </p>
        </div>
        <div className={`flex flex-wrap items-center gap-3 ${guest ? 'pointer-events-auto rounded-xl bg-black/50 px-3 py-2 backdrop-blur' : ''}`}>
          <div className="flex items-center gap-1" role="group" aria-label="Rotate the floor plan">
            <Button type="button" variant="outline" size="sm" aria-label="Rotate left" onClick={() => turn(-90)}><RotateCcw /> Rotate</Button>
            <Button type="button" variant="outline" size="icon-sm" aria-label="Rotate right" onClick={() => turn(90)}><RotateCw /></Button>
          </div>
          <ul className="flex flex-wrap gap-3 text-sm">
            {legend.map((s, i) => (
              <li key={s} className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full" style={{ background: GLOW[s], boxShadow: `0 0 8px ${GLOW[s]}` }} />
                {labels[s]} <span className="text-muted-foreground">{counts[i]}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div
        ref={stage}
        onPointerMove={(e) => { look(e); if (guest) onMove(e) }}
        onPointerDown={guest ? onDown : undefined}
        onPointerUp={guest ? onUp : undefined}
        onPointerCancel={guest ? onUp : undefined}
        onPointerLeave={(e) => { reset(e); if (guest) onUp(e) }}
        onWheel={guest ? (e) => zoomBy(e.deltaY < 0 ? 1.12 : 1 / 1.12) : undefined}
        onClickCapture={guest ? (e) => { if (dragged.current) { e.stopPropagation(); dragged.current = false } } : undefined}
        onClick={() => onSelect(null)}
        className={guest ? 'relative min-h-0 flex-1 touch-none select-none overflow-hidden' : 'relative overflow-hidden rounded-xl border h-[480px] sm:h-[700px]'}
        style={
          {
            perspective: '1700px',
            '--rx': '20deg',
            '--ry': '0deg',
            background: 'radial-gradient(ellipse at 50% 35%, #2d2116 0%, #140f0a 60%, #0a0806 100%)',
          } as React.CSSProperties
        }
      >
        <div
          style={{
            position: 'absolute', left: sel ? '36%' : '50%', top: '50%', width: size, height: size,
            marginLeft: -size / 2, marginTop: -size / 2, transformStyle: 'preserve-3d',
            transform: `translate(${view2d.x}px, ${view2d.y}px) scale(${view2d.k}) rotateX(var(--rx)) rotateY(var(--ry))${tilt} rotateZ(${angle}deg) scale(${zoom}) translate(${tx}px, ${ty}px)`,
            transition: guest && walked && !sel && zoom === 1 ? 'transform 3s cubic-bezier(.3,.7,.2,1), left .9s' : 'transform .9s cubic-bezier(.2,.8,.2,1), left .9s cubic-bezier(.2,.8,.2,1)',
          }}
        >
          <img
            src="/room.webp" alt="Restaurant floor plan with indoor dining, bar, kitchen and garden"
            draggable={false}
            className="absolute inset-0 h-full w-full select-none"
            style={{ filter: 'drop-shadow(0 38px 36px rgba(0,0,0,.7))' }}
          />
          {shown.map((t, i) => (
            <Marker
              key={t.id} t={t} info={infos[t.id]} index={i} zoom={zoom} angle={angle} guest={!!guest}
              selected={selected === t.id} hover={hover === t.id}
              glowing={glowing.includes(t.id)} flash={flash.includes(t.id)} labels={labels}
              onHover={setHover} onSelect={onSelect}
            />
          ))}
        </div>

        {/* detail card, like a restaurant site's side panel */}
        <div
          onClick={(e) => e.stopPropagation()}
          className={`absolute right-3 top-1/2 z-10 hidden w-56 -translate-y-1/2 rounded-xl border border-white/10 bg-black/60 p-4 backdrop-blur-md transition-all duration-500 md:block ${
            sel ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-4 opacity-0'
          }`}
        >
          {sel && selInfo && (
            <>
              <p className="text-[10px] uppercase tracking-[0.2em] text-primary">{sel.zone}{guest ? '' : ` · ${fmt12(view)}`}</p>
              <h3 className="font-display text-3xl font-semibold leading-none">Table {sel.id}</h3>
              <dl className="mt-3 grid gap-1.5 border-t border-white/10 pt-3 text-sm">
                <div className="flex justify-between"><dt className="text-muted-foreground">Seats</dt><dd>{sel.seats}</dd></div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Status</dt>
                  <dd className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full" style={{ background: GLOW[selInfo.status] }} />{labels[selInfo.status]}
                  </dd>
                </div>
              </dl>
              <p className="mt-2 text-xs text-muted-foreground">
                {guest ? (selInfo.status === 'free' ? `Free at ${guest.whenLabel}` : `Not available at ${guest.whenLabel}`) : detail(selInfo)}
              </p>
              <div className="mt-4 grid gap-2">
                {guest ? (
                  selInfo.status === 'free' && (
                    <Button size="sm" onClick={() => guest.onChoose(sel.id)}>
                      {guest.chosen?.includes(sel.id) ? 'Chosen' : 'Choose this table'}
                    </Button>
                  )
                ) : (
                  <>
                    {selInfo.status === 'free' && <Button size="sm" onClick={() => onReserve(sel.id)}>Reserve this table</Button>}
                    <Button size="sm" variant="outline" onClick={() => onManage(sel.id)}>
                      {selInfo.status === 'free' ? 'Seat a walk-in' : 'Manage table'}
                    </Button>
                  </>
                )}
              </div>
            </>
          )}
        </div>
        {guest && (
          <div className="absolute bottom-3 left-3 z-20 flex flex-col gap-1" onClick={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}>
            <Button type="button" variant="outline" size="icon-sm" aria-label="Zoom in" onClick={() => zoomBy(1.4)}><Plus /></Button>
            <Button type="button" variant="outline" size="icon-sm" aria-label="Zoom out" onClick={() => zoomBy(1 / 1.4)}><Minus /></Button>
            {view2d.k > 1 && <Button type="button" variant="outline" size="icon-sm" aria-label="Reset view" onClick={() => setPan({ x: 0, y: 0, k: 1 })}><Maximize2 /></Button>}
          </div>
        )}
        {guest && (
          <p
            className={`pointer-events-none absolute inset-x-0 top-6 text-center font-display text-3xl text-white/90 transition-opacity duration-[2500ms] ${door ? 'opacity-100' : 'opacity-0'}`}
          >
            Welcome to Mezban
          </p>
        )}
        {!sel && walked && (
          <p className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/55 px-3 py-1 text-xs text-white/75 backdrop-blur">
            {guest ? 'Tap a table to look closer.' : 'Hover a table. Click to pick it.'}
          </p>
        )}
      </div>

      {/* small screens: the card sits under the room */}
      {sel && selInfo && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border bg-muted p-3 md:hidden">
          <div>
            <p className="font-display text-2xl font-semibold leading-none">Table {sel.id}</p>
            <p className="text-xs text-muted-foreground">
              {sel.zone} · {sel.seats} seats · {labels[selInfo.status]}{guest ? '' : ` · ${detail(selInfo)}`}
            </p>
          </div>
          <div className="flex gap-2">
            {guest ? (
              selInfo.status === 'free' && <Button size="sm" onClick={() => guest.onChoose(sel.id)}>Choose</Button>
            ) : (
              <>
                {selInfo.status === 'free' && <Button size="sm" onClick={() => onReserve(sel.id)}>Reserve</Button>}
                <Button size="sm" variant="outline" onClick={() => onManage(sel.id)}>Manage</Button>
              </>
            )}
          </div>
        </div>
      )}

      {!guest && (
      <div className="mt-4 flex items-center gap-3">
        <span className="w-20 whitespace-nowrap text-sm tabular-nums">{fmt12(OPEN)}</span>
        <input
          type="range" min={OPEN} max={CLOSE - 30} step={15} value={view}
          onChange={(e) => onView(Number(e.target.value))}
          aria-label="View the room at time"
          className="h-2 flex-1 cursor-pointer accent-[var(--primary)]"
        />
        <button
          type="button" onClick={() => onView(nowMin())} disabled={view === now}
          className="rounded-md border px-3 py-1 text-sm font-medium hover:bg-muted disabled:opacity-50"
        >
          Now
        </button>
      </div>
      )}
    </section>
  )
}
