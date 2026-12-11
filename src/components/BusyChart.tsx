import { useMemo, useState } from 'react'
import type { Reservation, Table } from '@/lib/types'
import { RUSH, busyByHour, busyHighlights, fmt12 } from '@/lib/booking'

interface Props {
  tables: Table[]
  reservations: Reservation[]
  date: string
  now: number
}

const TICKS = [100, 50, 0]

export function BusyChart({ tables, reservations, date, now }: Props) {
  const slots = useMemo(() => busyByHour(date, tables, reservations), [date, tables, reservations])
  const { peak, quiet } = busyHighlights(slots, now)
  const [active, setActive] = useState<number | null>(null)
  const n = slots.length
  const a = active === null ? null : slots[active]
  const nowIdx = slots.findIndex((s) => s.min <= now && now < s.min + 30)

  // Keep the tooltip inside the chart near the edges.
  const tipStyle =
    active === null ? {}
    : active < 3 ? { left: 0 }
    : active > n - 4 ? { right: 0 }
    : { left: `${((active + 0.5) / n) * 100}%`, transform: 'translateX(-50%)' }

  return (
    <section className="anim-rise rounded-2xl border bg-card p-4 shadow-sm" style={{ animationDelay: '300ms' }} aria-label="Busy times">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Busy times</h2>
          <p className="text-sm text-muted-foreground">How full the tables are through the day. Plan staff and offer quiet slots.</p>
        </div>
        <ul className="flex flex-wrap gap-2 text-xs">
          {peak && peak.pct > 0 && (
            <li className="rounded-full border px-3 py-1 text-muted-foreground">
              Busiest <b className="text-foreground">{fmt12(peak.min)}</b> · {peak.pct}% full
            </li>
          )}
          {quiet && (
            <li className="rounded-full border px-3 py-1 text-muted-foreground">
              Quietest ahead <b className="text-foreground">{fmt12(quiet.min)}</b> · {quiet.pct}% full
            </li>
          )}
        </ul>
      </div>

      <div className="flex gap-2">
        <div className="relative mt-8 h-40 w-9 shrink-0 text-right text-[10px] tabular-nums text-muted-foreground" aria-hidden>
          {TICKS.map((t) => (
            <span key={t} className="absolute right-0 -translate-y-1/2" style={{ top: `${100 - t}%` }}>{t}%</span>
          ))}
        </div>

        <div className="min-w-0 flex-1">
          <div className="relative mt-8 h-40">
            {TICKS.map((t) => (
              <div key={t} className="absolute inset-x-0 border-t border-border" style={{ top: `${100 - t}%` }} aria-hidden />
            ))}
            <div
              className="pointer-events-none absolute inset-x-0 border-t-[1.5px] border-dashed border-muted-foreground"
              style={{ top: `${100 - RUSH}%` }} aria-hidden
            >
              <span className="absolute right-0 -translate-y-full bg-card pl-1 text-[10px] text-muted-foreground">Rush {RUSH}%</span>
            </div>

            <div className="absolute inset-0 flex items-end" onPointerLeave={() => setActive(null)}>
              {slots.map((s, i) => (
                <button
                  key={s.time} type="button"
                  aria-label={`${fmt12(s.min)}: ${s.pct}% full, ${s.guests} guests`}
                  onPointerEnter={() => setActive(i)} onFocus={() => setActive(i)} onBlur={() => setActive(null)}
                  className="group relative flex h-full flex-1 items-end justify-center focus-visible:outline-none"
                >
                  <span
                    className={`block w-full max-w-6 rounded-t-[4px] bg-primary transition-all duration-200 group-hover:brightness-125 group-focus-visible:ring-2 group-focus-visible:ring-ring ${
                      s.min + 30 <= now ? 'opacity-40' : ''} ${active === i ? 'brightness-125' : ''}`}
                    style={{ height: `${s.pct}%`, marginInline: 1 }}
                  />
                  {peak && s === peak && peak.pct > 0 && (
                    <span className="pointer-events-none absolute left-1/2 -translate-x-1/2 text-[10px] font-medium tabular-nums" style={{ bottom: `calc(${s.pct}% + 2px)` }}>
                      {s.pct}%
                    </span>
                  )}
                </button>
              ))}
            </div>

            {a && (
              <div role="status" className="pointer-events-none absolute bottom-full z-10 mb-1 whitespace-nowrap rounded-lg border bg-popover px-3 py-1.5 text-xs shadow-md" style={tipStyle}>
                <p className="text-sm font-semibold tabular-nums">{a.pct}% full</p>
                <p className="text-muted-foreground">{fmt12(a.min)} · {a.guests} guests · {a.tables} table{a.tables === 1 ? '' : 's'}</p>
              </div>
            )}
          </div>

          <div className="relative mt-1 h-4 text-[10px] tabular-nums text-muted-foreground" aria-hidden>
            {slots.map((s, i) =>
              (s.min % 120 === 0 || s.min === slots[0].min) && Math.abs(i - nowIdx) > 2 ? (
                <span key={s.time} className="absolute -translate-x-1/2" style={{ left: `${((i + 0.5) / n) * 100}%` }}>
                  {fmt12(s.min).replace(':00 ', ' ')}
                </span>
              ) : null,
            )}
            {nowIdx >= 0 && (
              <span className="absolute -translate-x-1/2 font-medium text-foreground" style={{ left: `${((nowIdx + 0.5) / n) * 100}%` }}>
                ▲ now
              </span>
            )}
          </div>
        </div>
      </div>

      <table className="sr-only">
        <caption>Share of seats in use by half hour</caption>
        <thead><tr><th>Time</th><th>Percent full</th><th>Guests</th><th>Tables</th></tr></thead>
        <tbody>
          {slots.map((s) => (
            <tr key={s.time}><td>{fmt12(s.min)}</td><td>{s.pct}%</td><td>{s.guests}</td><td>{s.tables}</td></tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
