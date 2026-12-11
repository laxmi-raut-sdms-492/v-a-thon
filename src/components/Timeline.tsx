import type { Move } from '@/lib/booking'
import { CLOSE, OPEN, fmt12, toMin } from '@/lib/booking'
import type { Reservation, Table } from '@/lib/types'

/** A booking the host is previewing in the form: new table(s) and any swaps Make Room needs. */
export interface Preview {
  ids: string[]
  start: number
  dur: number
  moves: Move[]
}

const ROW = 22
const SPAN = CLOSE - OPEN
const pct = (m: number) => `${((m - OPEN) / SPAN) * 100}%`
const TONE: Record<string, string> = {
  booked: 'border-amber-400/60 bg-amber-400/15 text-amber-100',
  seated: 'border-rose-400/60 bg-rose-500/20 text-rose-100',
  completed: 'border-slate-500/40 bg-slate-500/15 text-slate-400',
}

interface Props {
  tables: Table[]
  reservations: Reservation[]
  date: string
  now: number
  view: number
  preview: Preview | null
  onView: (m: number) => void
  onPick: (id: string) => void
}

export function Timeline({ tables, reservations, date, now, view, preview, onView, onPick }: Props) {
  const rows = [...tables].sort((a, b) => parseInt(a.id.slice(1)) - parseInt(b.id.slice(1)))
  const rowOf = new Map(rows.map((t, i) => [t.id, i]))
  const moved = new Map((preview?.moves ?? []).map((m) => [m.resId, m.to]))

  const blocks = reservations
    .filter((r) => r.date === date && (r.status === 'booked' || r.status === 'seated' || r.status === 'completed'))
    .flatMap((r) => (moved.get(r.id) ?? r.tableIds).map((tid) => ({ r, tid, proposed: moved.has(r.id) })))

  const hours = Array.from({ length: SPAN / 60 + 1 }, (_, i) => OPEN / 60 + i).filter((h) => h < CLOSE / 60)

  return (
    <section className="anim-rise rounded-2xl border bg-card p-4 shadow-sm" style={{ animationDelay: '250ms' }} aria-label="Timeline">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Timeline</h2>
          <p className="text-sm text-muted-foreground">Every table across the evening. Click the grid to jump the floor plan to that time.</p>
        </div>
        <ul className="flex gap-3 text-xs text-muted-foreground">
          <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-amber-400/70" />Booked</li>
          <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-rose-400/70" />Seated</li>
          <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm border border-dashed border-primary" />Preview</li>
        </ul>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[640px]">
          <div className="flex">
            <div className="w-14 shrink-0" />
            <div className="relative h-5 flex-1">
              {hours.map((h) => (
                <span key={h} style={{ left: pct(h * 60) }} className="absolute text-[10px] text-muted-foreground">
                  {h % 12 || 12}{h >= 12 ? 'p' : 'a'}
                </span>
              ))}
            </div>
          </div>
          <div className="flex">
            <div className="w-14 shrink-0">
              {rows.map((t) => (
                <div key={t.id} style={{ height: ROW }} className="flex items-center gap-1 text-xs font-medium">
                  {t.id}<span className="text-[10px] font-normal text-muted-foreground">·{t.seats}</span>
                </div>
              ))}
            </div>
            <div
              className="relative flex-1 cursor-crosshair overflow-hidden rounded-lg border bg-background/50"
              style={{
                height: rows.length * ROW,
                backgroundImage: 'linear-gradient(to right, rgba(255,255,255,.06) 1px, transparent 1px)',
                backgroundSize: `${(60 / SPAN) * 100}% 100%`,
              }}
              onClick={(e) => {
                const b = e.currentTarget.getBoundingClientRect()
                const m = OPEN + ((e.clientX - b.left) / b.width) * SPAN
                onView(Math.min(CLOSE - 30, Math.max(OPEN, Math.round(m / 15) * 15)))
              }}
            >
              {rows.map((t, i) =>
                i % 2 ? <div key={t.id} className="pointer-events-none absolute inset-x-0 bg-white/[0.025]" style={{ top: i * ROW, height: ROW }} /> : null,
              )}

              {blocks.map(({ r, tid, proposed }) => (
                <button
                  key={`${r.id}-${tid}`} type="button"
                  onClick={(e) => { e.stopPropagation(); onPick(tid) }}
                  title={`${r.name} · party of ${r.partySize} · ${fmt12(toMin(r.time))} · ${tid}${proposed ? ' (would move here)' : ''}`}
                  className={`absolute truncate rounded-md border px-1.5 text-left text-[10px] font-medium leading-4 transition-all duration-500 ease-out hover:z-20 hover:brightness-125 ${TONE[r.status]} ${proposed ? 'z-10 border-dashed border-primary ring-1 ring-primary' : ''}`}
                  style={{
                    top: (rowOf.get(tid) ?? 0) * ROW + 2, height: ROW - 4,
                    left: pct(toMin(r.time)), width: `${(r.duration / SPAN) * 100}%`,
                  }}
                >
                  {r.name.split(' ')[0]} · {r.partySize}
                </button>
              ))}

              {preview?.ids.map((tid) => (
                <div
                  key={`ghost-${tid}`}
                  className="pointer-events-none absolute z-10 animate-pulse truncate rounded-md border border-dashed border-primary bg-primary/25 px-1.5 text-[10px] font-semibold leading-4 text-primary"
                  style={{
                    top: (rowOf.get(tid) ?? 0) * ROW + 2, height: ROW - 4,
                    left: pct(preview.start), width: `${(preview.dur / SPAN) * 100}%`,
                  }}
                >
                  New booking
                </div>
              ))}

              {view !== now && (
                <div className="pointer-events-none absolute inset-y-0 w-px border-l border-dashed border-white/60 transition-all duration-300" style={{ left: pct(view) }} />
              )}
              <div className="pointer-events-none absolute inset-y-0 z-20 w-px bg-primary" style={{ left: pct(now) }}>
                <span className="absolute -left-1 -top-0 size-2 rounded-full bg-primary" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
