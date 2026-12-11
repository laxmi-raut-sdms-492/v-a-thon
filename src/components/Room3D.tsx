import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import type { Reservation, Table, TableInfo, TableStatus } from '@/lib/types'
import { CLOSE, OPEN, fmt12, nowMin, tableInfo, toMin } from '@/lib/booking'

// The room is drawn on a 1000 x 620 floor; table coordinates (100 x 62 grid) scale by U.
const FW = 1000
const FH = 620
const U = 10
const WALL_H = 150

const GLOW: Record<TableStatus, string> = {
  free: '#34d399', reserved: '#fbbf24', occupied: '#fb7185', cleaning: '#94a3b8',
}
const LABEL: Record<TableStatus, string> = {
  free: 'Free', reserved: 'Reserved', occupied: 'Occupied', cleaning: 'Cleaning',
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

/* ---------- one table: stacked layers give it depth, chairs around it ---------- */
interface TProps {
  t: Table
  info: TableInfo
  selected: boolean
  hover: boolean
  glowing: boolean
  flash: boolean
  onHover: (id: string | null) => void
  onSelect: (id: string) => void
}

function Table3D({ t, info, selected, hover, glowing, flash, onHover, onSelect }: TProps) {
  const color = GLOW[info.status]
  const w = t.w * U
  const h = t.h * U
  const round = t.shape === 'round'
  const radius = round ? '50%' : '14px'
  const active = selected || hover
  const I = round ? 10 : 12 // table top is inset so chairs show around it

  const chairs: { x: number; y: number }[] = []
  if (round) {
    for (let i = 0; i < t.seats; i++) {
      const a = (i / t.seats) * Math.PI * 2 - Math.PI / 2
      chairs.push({ x: w / 2 + (w / 2 - I + 12) * Math.cos(a) - 12, y: h / 2 + (h / 2 - I + 12) * Math.sin(a) - 12 })
    }
  } else {
    const top = Math.ceil(t.seats / 2)
    for (let i = 0; i < top; i++) chairs.push({ x: ((i + 0.5) * w) / top - 12, y: I - 24 })
    const bottom = t.seats - top
    for (let i = 0; i < bottom; i++) chairs.push({ x: ((i + 0.5) * w) / bottom - 12, y: h - I })
  }

  return (
    <div
      className="absolute cursor-pointer"
      onPointerEnter={() => onHover(t.id)}
      onPointerLeave={() => onHover(null)}
      onClick={(e) => { e.stopPropagation(); onSelect(t.id) }}
      style={{
        left: t.x * U, top: t.y * U, width: w, height: h,
        transformStyle: 'preserve-3d',
        transform: `translateZ(${selected ? 12 : 0}px)`,
        transition: 'transform .45s cubic-bezier(.2,.8,.2,1)',
      }}
    >
      {/* pool of status light on the floor */}
      <div
        className={selected || glowing || flash ? 'anim-breathe' : ''}
        style={{
          position: 'absolute', inset: -22, borderRadius: round ? '50%' : 30, transform: 'translateZ(1px)',
          background: `radial-gradient(closest-side, ${color}${active || glowing ? '88' : '55'}, transparent 76%)`,
          transition: 'background .3s',
        }}
      />
      {chairs.map((c, i) => (
        <div key={i} style={{ position: 'absolute', left: c.x, top: c.y, width: 24, height: 24, transformStyle: 'preserve-3d' }}>
          <div style={{ position: 'absolute', inset: 0, borderRadius: 7, background: '#24170c', transform: 'translateZ(4px)' }} />
          <div style={{ position: 'absolute', inset: 0, borderRadius: 7, background: '#5b3f26', transform: 'translateZ(11px)' }} />
          <div style={{ position: 'absolute', inset: 2, borderRadius: 6, background: '#8a6540', transform: 'translateZ(16px)' }} />
        </div>
      ))}
      {[['#1f140a', 0], ['#271a0d', 6], ['#2f200f', 12], ['#a99c82', 18], ['#c4b799', 24]].map(([bg, z]) => (
        <div key={z as number} style={{ position: 'absolute', inset: I, borderRadius: radius, background: bg as string, transform: `translateZ(${z}px)` }} />
      ))}
      <div
        style={{
          position: 'absolute', inset: I, borderRadius: radius, transform: 'translateZ(30px)',
          background: round
            ? 'radial-gradient(circle at 35% 30%, #fff7e4, #eadfc4 55%, #c9bb98)'
            : 'linear-gradient(135deg, #fff7e4, #e2d6b7)',
          boxShadow: `inset 0 0 0 4px ${color}, 0 0 ${active ? 34 : 14}px ${color}aa`,
          transition: 'box-shadow .3s',
        }}
      />
      {/* candle */}
      <div
        className="flicker"
        style={{
          position: 'absolute', left: w / 2 - 6, top: h / 2 - 6, width: 12, height: 12, borderRadius: '50%',
          background: '#ffd98a', transform: 'translateZ(40px)', boxShadow: '0 0 18px 9px rgba(255,185,80,.6)',
        }}
      />
      {/* hotspot that always faces the camera */}
      <div
        style={{
          position: 'absolute', left: w / 2, top: h / 2,
          transform: 'translateZ(84px) rotateZ(calc(var(--rz) * -1)) rotateX(calc(var(--rx) * -1))',
          transition: 'transform .5s cubic-bezier(.2,.8,.2,1)',
        }}
      >
        <button
          type="button"
          aria-label={`Table ${t.id}, ${t.seats} seats, ${info.status}`}
          onFocus={() => onHover(t.id)}
          onBlur={() => onHover(null)}
          onClick={(e) => { e.stopPropagation(); onSelect(t.id) }}
          className={`absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold text-white backdrop-blur transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
            selected ? 'scale-110 border-primary bg-black/80' : 'border-white/25 bg-black/60 hover:scale-105'
          }`}
        >
          <span className="size-2.5 rounded-full" style={{ background: color, boxShadow: `0 0 9px ${color}` }} />
          {t.id}
          {active && <span className="font-normal text-white/75">· {t.seats} seats · {LABEL[info.status]}</span>}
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
  onManage: (id: string) => void
  onReserve: (id: string) => void
  onView: (m: number) => void
}

const WALL = 'linear-gradient(180deg, #241a11 0%, #150f09 100%)'
function Win({ extra }: { extra: React.CSSProperties }) {
  return (
  <div
    style={{
      position: 'absolute', borderRadius: '70px 70px 0 0', border: '5px solid #3b2a19',
      background:
        'repeating-linear-gradient(90deg, transparent 0 46px, rgba(20,12,6,.55) 46px 49px), linear-gradient(180deg, rgba(255,214,140,.55), rgba(255,170,80,.12))',
      boxShadow: '0 0 40px rgba(255,180,90,.35)', ...extra,
    }}
  />
  )
}

export function Room3D({
  tables, reservations, cleaning, date, view, now, glowing, flash, selected, onSelect, onManage, onReserve, onView,
}: Props) {
  const stage = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.55)
  const [hover, setHover] = useState<string | null>(null)

  useEffect(() => {
    const el = stage.current
    if (!el) return
    const fit = () => setScale(Math.max(0.3, Math.min(el.clientWidth / 1250, el.clientHeight / 900)))
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const infos = Object.fromEntries(
    tables.map((t) => [t.id, tableInfo(t.id, date, view, now, reservations, cleaning)]),
  ) as Record<string, TableInfo>
  const counts = LEGEND.map((s) => tables.filter((t) => infos[t.id].status === s).length)
  const sel = tables.find((t) => t.id === selected) ?? null
  const selInfo = sel ? infos[sel.id] : null

  const zoom = sel ? 1.55 : 1
  const tx = sel ? FW / 2 - (sel.x + sel.w / 2) * U : 0
  const ty = sel ? FH / 2 - (sel.y + sel.h / 2) * U : 0

  const look = (e: React.PointerEvent<HTMLDivElement>) => {
    const b = e.currentTarget.getBoundingClientRect()
    const px = (e.clientX - b.left) / b.width - 0.5
    const py = (e.clientY - b.top) / b.height - 0.5
    e.currentTarget.style.setProperty('--rx', `${56 - py * 7}deg`)
    e.currentTarget.style.setProperty('--rz', `${-38 + px * 9}deg`)
  }
  const reset = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.style.setProperty('--rx', '56deg')
    e.currentTarget.style.setProperty('--rz', '-38deg')
  }

  return (
    <section className="anim-rise rounded-2xl border bg-card p-4 shadow-sm" aria-label="Dining room">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-primary">The room</p>
          <h2 className="font-display text-3xl font-semibold leading-tight">See the whole room</h2>
          <p className="text-sm text-muted-foreground">
            Showing {fmt12(view)}{view === now ? ' (now)' : ''}. Move your mouse to look around, pick a table to zoom in.
          </p>
        </div>
        <ul className="flex flex-wrap gap-3 text-sm">
          {LEGEND.map((s, i) => (
            <li key={s} className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full" style={{ background: GLOW[s], boxShadow: `0 0 8px ${GLOW[s]}` }} />
              {LABEL[s]} <span className="text-muted-foreground">{counts[i]}</span>
            </li>
          ))}
        </ul>
      </div>

      <div
        ref={stage}
        onPointerMove={look}
        onPointerLeave={reset}
        onClick={() => onSelect(null)}
        className="relative h-[430px] overflow-hidden rounded-xl border sm:h-[520px]"
        style={
          {
            perspective: '2400px',
            '--rx': '56deg',
            '--rz': '-38deg',
            background: 'radial-gradient(ellipse at 50% 30%, #2d2116 0%, #140f0a 58%, #0a0806 100%)',
          } as React.CSSProperties
        }
      >
        <div
          style={{
            position: 'absolute', left: sel ? '36%' : '50%', top: '52%', width: FW, height: FH,
            marginLeft: -FW / 2, marginTop: -FH / 2, transformStyle: 'preserve-3d',
            transform: `rotateX(var(--rx)) rotateZ(var(--rz)) scale(${scale * zoom}) translate(${tx}px, ${ty}px)`,
            transition: 'transform .9s cubic-bezier(.2,.8,.2,1), left .9s cubic-bezier(.2,.8,.2,1)',
          }}
        >
          {/* far walls */}
          <div style={{ position: 'absolute', left: 0, top: -WALL_H, width: FW, height: WALL_H, background: WALL, transformOrigin: '50% 100%', transform: 'rotateX(-90deg)', borderBottom: '5px solid #46321e' }}>
            {[40, 270, 500, 730].map((x) => <Win key={x} extra={{ left: x, top: 24, width: 180, height: 110 }} />)}
            <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 12% 30%, rgba(255,190,100,.3), transparent 22%), radial-gradient(circle at 88% 30%, rgba(255,190,100,.25), transparent 22%)' }} />
          </div>
          <div style={{ position: 'absolute', left: FW, top: 0, width: WALL_H, height: FH, background: WALL, transformOrigin: '0 50%', transform: 'rotateY(-90deg)', borderLeft: '5px solid #46321e' }}>
            {[40, 330].map((y) => <Win key={y} extra={{ left: 18, top: y, width: 110, height: 190 }} />)}
            <div style={{ position: 'absolute', inset: 0, background: 'repeating-linear-gradient(0deg, transparent 0 58px, rgba(0,0,0,.35) 58px 60px)' }} />
          </div>

          {/* floor */}
          <div
            style={{
              position: 'absolute', inset: 0, transformStyle: 'preserve-3d', border: '8px solid #2c1f12',
              background:
                'radial-gradient(circle at 30% 35%, rgba(255,190,100,.28), transparent 42%), radial-gradient(circle at 75% 60%, rgba(255,170,80,.2), transparent 48%), repeating-linear-gradient(90deg, #4d351a 0 46px, #3b2814 46px 48px)',
              boxShadow: 'inset 0 0 120px rgba(0,0,0,.65)',
            }}
          >
            <div style={{ position: 'absolute', left: 280, top: 215, width: 330, height: 120, borderRadius: 18, background: 'rgba(120,40,30,.16)', border: '2px solid rgba(255,200,140,.1)' }} />
            <div style={{ position: 'absolute', left: 690, top: 548, width: 220, height: 54, border: '2px dashed rgba(255,215,160,.35)', borderRadius: 8, color: 'rgba(255,215,160,.55)', display: 'grid', placeItems: 'center', fontSize: 15, letterSpacing: 6 }}>
              ENTRANCE
            </div>

            {/* plants */}
            {[[948, 530], [34, 282], [486, 440]].map(([x, y]) => (
              <div key={`${x}-${y}`} style={{ position: 'absolute', left: x, top: y, width: 44, height: 44, transformStyle: 'preserve-3d' }}>
                <div style={{ position: 'absolute', inset: 4, borderRadius: '50%', background: '#4a2f1b', transform: 'translateZ(8px)' }} />
                {[16, 26, 36, 46].map((z, i) => (
                  <div key={z} style={{ position: 'absolute', inset: 2 - i * 0, borderRadius: '50%', background: ['#1f4a2c', '#2a6a3a', '#33834a', '#46a060'][i], transform: `translateZ(${z}px) scale(${1 - i * 0.12})` }} />
                ))}
              </div>
            ))}

            {tables.map((t) => (
              <Table3D
                key={t.id} t={t} info={infos[t.id]}
                selected={selected === t.id} hover={hover === t.id}
                glowing={glowing.includes(t.id)} flash={flash.includes(t.id)}
                onHover={setHover} onSelect={onSelect}
              />
            ))}
          </div>
        </div>

        {/* detail panel, like a restaurant site's side card */}
        <div
          onClick={(e) => e.stopPropagation()}
          className={`absolute right-3 top-1/2 z-10 hidden w-56 -translate-y-1/2 rounded-xl border border-white/10 bg-black/55 p-4 backdrop-blur-md transition-all duration-500 md:block ${
            sel ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-4 opacity-0'
          }`}
        >
          {sel && selInfo && (
            <>
              <p className="text-[10px] uppercase tracking-[0.2em] text-primary">At {fmt12(view)}</p>
              <h3 className="font-display text-3xl font-semibold leading-none">Table {sel.id}</h3>
              <dl className="mt-3 grid gap-1.5 border-t border-white/10 pt-3 text-sm">
                <div className="flex justify-between"><dt className="text-muted-foreground">Seats</dt><dd>{sel.seats}</dd></div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Status</dt>
                  <dd className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full" style={{ background: GLOW[selInfo.status] }} />{LABEL[selInfo.status]}
                  </dd>
                </div>
              </dl>
              <p className="mt-2 text-xs text-muted-foreground">{detail(selInfo)}</p>
              <div className="mt-4 grid gap-2">
                {selInfo.status === 'free' && <Button size="sm" onClick={() => onReserve(sel.id)}>Reserve this table</Button>}
                <Button size="sm" variant="outline" onClick={() => onManage(sel.id)}>
                  {selInfo.status === 'free' ? 'Seat a walk-in' : 'Manage table'}
                </Button>
              </div>
            </>
          )}
        </div>
        {!sel && (
          <p className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/50 px-3 py-1 text-xs text-white/70 backdrop-blur">
            Hover a table. Click to pick it.
          </p>
        )}
      </div>

      {/* small screens: panel sits under the room */}
      {sel && selInfo && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border bg-muted p-3 md:hidden">
          <div>
            <p className="font-display text-2xl font-semibold leading-none">Table {sel.id}</p>
            <p className="text-xs text-muted-foreground">{sel.seats} seats · {LABEL[selInfo.status]} · {detail(selInfo)}</p>
          </div>
          <div className="flex gap-2">
            {selInfo.status === 'free' && <Button size="sm" onClick={() => onReserve(sel.id)}>Reserve</Button>}
            <Button size="sm" variant="outline" onClick={() => onManage(sel.id)}>Manage</Button>
          </div>
        </div>
      )}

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
    </section>
  )
}
