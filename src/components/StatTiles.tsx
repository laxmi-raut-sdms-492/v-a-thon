import type { AppState } from '@/lib/types'
import { LATE, tableInfo, todayStr, toMin } from '@/lib/booking'

export function StatTiles({ state, now }: { state: AppState; now: number }) {
  const date = todayStr()
  const today = state.reservations.filter((r) => r.date === date)
  const covers = today.filter((r) => r.status !== 'cancelled' && r.status !== 'no-show').reduce((n, r) => n + r.partySize, 0)
  const upcoming = today.filter((r) => r.status === 'booked' && toMin(r.time) >= now - LATE).length
  const noShows = today.filter((r) => r.status === 'no-show').length
  const waiting = state.waitlist.filter((w) => w.status === 'waiting').length
  const inUse = state.tables.filter(
    (t) => tableInfo(t.id, date, now, now, state.reservations, state.cleaning).status === 'occupied',
  )
  const seatsUsed = inUse.reduce((n, t) => n + t.seats, 0)
  const totalSeats = state.tables.reduce((n, t) => n + t.seats, 0)
  const pct = Math.round((seatsUsed / totalSeats) * 100)

  const tiles = [
    { label: 'Covers today', value: covers, sub: `${today.length} bookings` },
    { label: 'Seats in use', value: `${pct}%`, sub: `${inUse.length} of ${state.tables.length} tables`, bar: pct },
    { label: 'Arriving soon', value: upcoming, sub: 'bookings to come' },
    { label: 'Waitlist', value: waiting, sub: waiting ? 'guests waiting' : 'nobody waiting' },
    { label: 'No-shows', value: noShows, sub: 'today' },
  ]

  return (
    <section aria-label="Today at a glance" className="grid grid-cols-2 gap-3 md:grid-cols-5">
      {tiles.map((t) => (
        <div key={t.label} className="rounded-2xl border bg-card p-3 shadow-sm last:col-span-2 md:p-4 md:last:col-span-1">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{t.label}</p>
          <p className="mt-0.5 text-2xl font-semibold md:text-3xl tabular-nums tracking-tight">{t.value}</p>
          {t.bar !== undefined ? (
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted" role="presentation">
              <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${t.bar}%` }} />
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">{t.sub}</p>
          )}
          {t.bar !== undefined && <p className="mt-1 text-xs text-muted-foreground">{t.sub}</p>}
        </div>
      ))}
    </section>
  )
}
