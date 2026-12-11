import { useEffect, useState } from 'react'
import { Users } from 'lucide-react'
import type { Reservation, Table, TableInfo, TableStatus } from '@/lib/types'
import { fmt12, nowMin, OPEN, CLOSE, tableInfo, toMin } from '@/lib/booking'

const STYLE: Record<TableStatus, string> = {
  free: 'bg-emerald-50 border-emerald-600/50 text-emerald-950 hover:bg-emerald-100',
  reserved: 'bg-amber-50 border-amber-500 text-amber-950 hover:bg-amber-100',
  occupied: 'bg-rose-50 border-rose-500 text-rose-950 hover:bg-rose-100',
  cleaning: 'bg-stone-200 border-stone-400 text-stone-700 hover:bg-stone-300',
}
const LEGEND: [TableStatus, string][] = [
  ['free', 'Free'], ['reserved', 'Reserved'], ['occupied', 'Occupied'], ['cleaning', 'Cleaning'],
]
const DOT: Record<TableStatus, string> = {
  free: 'bg-emerald-500', reserved: 'bg-amber-500', occupied: 'bg-rose-500', cleaning: 'bg-stone-400',
}

const first = (n: string) => n.split(' ')[0]


/** Little chairs around a table so the floor reads like a real dining room. */
function Chairs({ seats, shape }: { seats: number; shape: Table['shape'] }) {
  const chair = 'absolute h-2.5 w-2.5 rounded-[4px] bg-current opacity-35 sm:h-3 sm:w-3'
  if (shape === 'round') {
    return (
      <>
        {Array.from({ length: seats }, (_, i) => {
          const a = (i / seats) * Math.PI * 2 - Math.PI / 2
          return (
            <span
              key={i} aria-hidden className={chair}
              style={{ left: `calc(${50 + 62 * Math.cos(a)}% - 6px)`, top: `calc(${50 + 62 * Math.sin(a)}% - 6px)` }}
            />
          )
        })}
      </>
    )
  }
  const top = Math.ceil(seats / 2)
  const row = (n: number, pos: string) => (
    <div className={`pointer-events-none absolute inset-x-3 flex justify-around ${pos}`} aria-hidden>
      {Array.from({ length: n }, (_, i) => <span key={i} className="h-2.5 w-4 rounded-[4px] bg-current opacity-35 sm:h-3 sm:w-5" />)}
    </div>
  )
  return <>{row(top, '-top-2.5 sm:-top-3')}{row(seats - top, '-bottom-2.5 sm:-bottom-3')}</>
}

function label(info: TableInfo) {
  const r = info.res
  if (info.status === 'occupied' && r) return `${first(r.name)} · till ${fmt12(toMin(r.time) + r.duration)}`
  if (info.status === 'reserved' && r) return `${first(r.name)} · ${fmt12(toMin(r.time))}`
  if (info.status === 'cleaning') return 'Being reset'
  return info.next ? `Next ${fmt12(toMin(info.next.time))}` : 'Free all evening'
}

interface Props {
  tables: Table[]
  reservations: Reservation[]
  cleaning: string[]
  date: string
  view: number
  now: number
  highlight: string[]
  flash: string[]
  onView: (m: number) => void
  onPick: (id: string) => void
}

export function FloorPlan({ tables, reservations, cleaning, date, view, now, highlight, flash, onView, onPick }: Props) {
  const [entered, setEntered] = useState(false)
  useEffect(() => { const id = setTimeout(() => setEntered(true), 1200); return () => clearTimeout(id) }, [])
  const infos = Object.fromEntries(
    tables.map((t) => [t.id, tableInfo(t.id, date, view, now, reservations, cleaning)]),
  )
  const counts = LEGEND.map(([s]) => tables.filter((t) => infos[t.id].status === s).length)
  const isNow = view === now

  return (
    <section className="rounded-2xl border bg-card p-4 shadow-sm" aria-label="Floor plan">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Floor plan</h2>
          <p className="text-sm text-muted-foreground">
            Showing {fmt12(view)}{isNow ? ' (now)' : ''}. Click a table to act.
          </p>
        </div>
        <ul className="flex flex-wrap gap-3 text-sm">
          {LEGEND.map(([s, name], i) => (
            <li key={s} className="flex items-center gap-1.5">
              <span className={`size-2.5 rounded-full ${DOT[s]}`} />
              {name} <span className="text-muted-foreground">{counts[i]}</span>
            </li>
          ))}
        </ul>
      </div>

      <div
        className="plan relative w-full overflow-hidden rounded-xl border"
        onPointerMove={(e) => {
          const b = e.currentTarget.getBoundingClientRect()
          e.currentTarget.style.setProperty('--mx', `${e.clientX - b.left}px`)
          e.currentTarget.style.setProperty('--my', `${e.clientY - b.top}px`)
        }}
        style={{
          aspectRatio: '100 / 62',
          backgroundColor: '#fbf8f1',
          backgroundImage: 'radial-gradient(#e3dcc9 1px, transparent 1px)',
          backgroundSize: '18px 18px',
        }}
      >
        <span className="absolute left-3 top-0 -translate-y-px rounded-b-md bg-sky-100 px-2 py-0.5 text-[10px] font-medium uppercase tracking-widest text-sky-800">
          Windows
        </span>
        <span className="absolute bottom-2 right-3 rounded-md border border-dashed border-stone-400 px-3 py-1 text-[10px] font-medium uppercase tracking-widest text-stone-500">
          Entrance
        </span>

        <div className="spotlight pointer-events-none absolute inset-0" aria-hidden />

        {tables.map((t, i) => {
          const info = infos[t.id]
          const hl = highlight.includes(t.id)
          const fl = flash.includes(t.id)
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onPick(t.id)}
              aria-label={`Table ${t.id}, ${t.seats} seats, ${info.status}`}
              className={`absolute flex flex-col items-center justify-center gap-0.5 border-2 p-1 text-center leading-tight shadow-sm transition-all duration-200 hover:-translate-y-1 hover:scale-[1.04] hover:shadow-lg active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/40 ${STYLE[info.status]} ${t.shape === 'round' ? 'rounded-full' : 'rounded-xl'} ${hl ? 'z-10 anim-breathe ring-4 ring-primary' : fl ? 'z-10 anim-flash' : entered ? '' : 'anim-pop'}`}
              style={{
                animationDelay: entered ? undefined : `${i * 45}ms`,
                left: `${t.x}%`, top: `${(t.y / 62) * 100}%`,
                width: `${t.w}%`, height: `${(t.h / 62) * 100}%`,
              }}
            >
              <Chairs seats={t.seats} shape={t.shape} />
              <span className="text-sm font-semibold">{t.id}</span>
              <span className="flex items-center gap-0.5 text-[11px] opacity-80">
                <Users className="size-3" aria-hidden /> {t.seats}
              </span>
              <span className="hidden max-w-full truncate text-[10px] font-medium sm:block">{label(info)}</span>
            </button>
          )
        })}
      </div>

      <div className="mt-4 flex items-center gap-3">
        <span className="w-20 whitespace-nowrap text-sm tabular-nums">{fmt12(OPEN)}</span>
        <input
          type="range" min={OPEN} max={CLOSE - 30} step={15} value={view}
          onChange={(e) => onView(Number(e.target.value))}
          aria-label="View floor at time"
          className="h-2 flex-1 cursor-pointer accent-[var(--primary)]"
        />
        <button
          type="button" onClick={() => onView(nowMin())} disabled={isNow}
          className="rounded-md border px-3 py-1 text-sm font-medium hover:bg-muted disabled:opacity-50"
        >
          Now
        </button>
      </div>
    </section>
  )
}
