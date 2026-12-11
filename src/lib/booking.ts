import type { Reservation, Suggestion, Table, TableInfo, WaitEntry } from './types'

export const OPEN = 11 * 60
export const CLOSE = 23 * 60
export const BUFFER = 10 // minutes to reset a table between parties
export const SLOT = 30
export const HOLD = 30 // a booked table shows "reserved" this long before arrival
export const LATE = 15 // minutes after which a booking can be marked no-show

const pad = (n: number) => String(n).padStart(2, '0')

export const fmt = (m: number) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`
export const fmt12 = (m: number) => {
  const h = Math.floor(m / 60)
  return `${h % 12 || 12}:${pad(m % 60)} ${h >= 12 ? 'PM' : 'AM'}`
}
export const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

export const todayStr = () => {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Date string for today plus `offset` days. */
export const dateStr = (offset = 0) => {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Current time in minutes, kept inside opening hours so the demo always looks alive. */
export const nowMin = () => {
  const d = new Date()
  const m = d.getHours() * 60 + d.getMinutes()
  return Math.min(Math.max(m, OPEN + 60), CLOSE - 90)
}

/** Time a party is expected to stay, by party size. */
export const durationFor = (party: number) => (party <= 2 ? 60 : party <= 4 ? 90 : 120)

/** Stay lengths a guest can choose, in minutes. Leaving it empty means "usual" for their party size. */
export const STAYS = [60, 90, 120, 180]
export const stayLabel = (m: number) => `${m / 60} hr`

const startOf = (r: Reservation) => toMin(r.time)
const endOf = (r: Reservation) => startOf(r) + r.duration
export const isLive = (r: Reservation) => r.status === 'booked' || r.status === 'seated'

/** A seated party that has overstayed keeps the table until staff clears it. */
function effectiveEnd(r: Reservation, now: number, date: string) {
  const e = endOf(r)
  return r.status === 'seated' && r.date === date ? Math.max(e, now) : e
}

/** Live reservations overlapping [start, start + dur) on this table (with reset buffer). */
export function conflictsOn(
  id: string,
  date: string,
  start: number,
  dur: number,
  res: Reservation[],
  opts: { exclude?: string; now?: number } = {},
) {
  const now = opts.now ?? 0
  return res.filter(
    (r) =>
      isLive(r) &&
      r.id !== opts.exclude &&
      r.date === date &&
      r.tableIds.includes(id) &&
      start < effectiveEnd(r, now, date) + BUFFER &&
      startOf(r) < start + dur + BUFFER,
  )
}

export const tableFree = (
  id: string, date: string, start: number, dur: number, res: Reservation[],
  opts: { exclude?: string; now?: number } = {},
) => conflictsOn(id, date, start, dur, res, opts).length === 0

/**
 * Best-fit seating: the smallest free table that fits the party, so big tables stay open.
 * If none fits, try pushing adjacent tables together.
 */
export function suggest(
  party: number,
  date: string,
  time: string,
  tables: Table[],
  combos: string[][],
  res: Reservation[],
  now = 0,
  dur = durationFor(party),
): Suggestion | null {
  const start = toMin(time)
  const free = (id: string) => tableFree(id, date, start, dur, res, { now })

  const single = tables
    .filter((t) => t.seats >= party && free(t.id))
    .sort((a, b) => a.seats - b.seats || a.id.localeCompare(b.id))[0]
  if (single) return { tableIds: [single.id], seats: single.seats, kind: 'single' }

  const seatsOf = (id: string) => tables.find((t) => t.id === id)?.seats ?? 0
  const combo = combos
    .map((ids) => ({ ids, seats: ids.reduce((n, id) => n + seatsOf(id), 0) }))
    .filter((c) => c.seats >= party && c.ids.every(free))
    .sort((a, b) => a.seats - b.seats)[0]
  if (combo) return { tableIds: combo.ids, seats: combo.seats, kind: 'combined' }
  return null
}

/** Every bookable time on a date, flagged with whether any table can take this party. */
export function slotsFor(
  party: number,
  date: string,
  tables: Table[],
  combos: string[][],
  res: Reservation[],
  now: number,
  dur = durationFor(party),
) {
  const out: { time: string; ok: boolean; room: boolean }[] = []
  for (let m = OPEN; m + dur <= CLOSE; m += SLOT) {
    const past = date === todayStr() && m < now - 15
    const ok = !past && suggest(party, date, fmt(m), tables, combos, res, now, dur) !== null
    const room = !past && !ok && planMakeRoom(party, date, fmt(m), tables, combos, res, now, dur) !== null
    out.push({ time: fmt(m), ok, room })
  }
  return out
}

/** Minutes until a table for this party could be seated, scanning forward from now. */
export function estimateWait(
  party: number,
  now: number,
  tables: Table[],
  combos: string[][],
  res: Reservation[],
  dur = durationFor(party),
) {
  const date = todayStr()
  for (let t = now; t <= now + 240; t += 5) {
    if (suggest(party, date, fmt(t), tables, combos, res, now, dur)) return t - now
  }
  return null
}

// ---------------------------------------------------------------------------
// Fair queue: parties are served in the order they joined.
// ---------------------------------------------------------------------------

export interface QueueSpot {
  position: number // 1 = next in line
  wait: number | null // minutes until a table is ready, null = no table before closing
  tableIds: string[]
}

/**
 * Each party's wait counts every party ahead of them: we hold a table for each person in line
 * (at the time it frees up), then look for the next party's earliest table around those holds.
 */
export function queueEstimates(
  waitlist: WaitEntry[],
  now: number,
  tables: Table[],
  combos: string[][],
  res: Reservation[],
): Map<string, QueueSpot> {
  const date = todayStr()
  const out = new Map<string, QueueSpot>()
  let work = res
  waitlist
    .filter((w) => w.status === 'waiting')
    .forEach((w, i) => {
      const dur = w.stay ?? durationFor(w.partySize)
      let spot: QueueSpot = { position: i + 1, wait: null, tableIds: [] }
      for (let t = now; t <= now + 240 && t + dur <= CLOSE; t += 5) {
        const sug = suggest(w.partySize, date, fmt(t), tables, combos, work, now, dur)
        if (!sug) continue
        spot = { position: i + 1, wait: t - now, tableIds: sug.tableIds }
        work = [
          ...work,
          {
            id: `hold-${w.id}`, name: w.name, phone: w.phone, partySize: w.partySize, date, time: fmt(t),
            duration: dur, tableIds: sug.tableIds, status: 'booked', source: 'walk-in',
          },
        ]
        break
      }
      out.set(w.id, spot)
    })
  return out
}

/** What a new party would be told if they joined the queue right now. */
export function quoteWait(
  waitlist: WaitEntry[], party: number, stay: number | undefined, now: number,
  tables: Table[], combos: string[][], res: Reservation[],
): QueueSpot {
  const probe: WaitEntry = { id: 'probe', name: '', phone: '', partySize: party, addedAt: now, status: 'waiting', stay }
  return queueEstimates([...waitlist, probe], now, tables, combos, res).get('probe')!
}

/** What is happening at one table at a chosen time of day. */
export function tableInfo(
  id: string,
  date: string,
  view: number,
  now: number,
  res: Reservation[],
  cleaning: string[],
): TableInfo {
  const mine = res
    .filter((r) => isLive(r) && r.date === date && r.tableIds.includes(id))
    .sort((a, b) => startOf(a) - startOf(b))

  for (const r of mine) {
    const s = startOf(r)
    const e = effectiveEnd(r, now, date)
    if (r.status === 'seated' && view >= s && view < e) return { status: 'occupied', res: r }
    if (r.status === 'booked' && view >= s - HOLD && view < e) return { status: 'reserved', res: r }
  }
  const next = mine.find((r) => r.status === 'booked' && startOf(r) > view)
  if (cleaning.includes(id) && Math.abs(view - now) <= 15) return { status: 'cleaning', next }
  return { status: 'free', next }
}

// ---------------------------------------------------------------------------
// Make Room: when nothing is free, move not-yet-arrived bookings to open a table.
// ---------------------------------------------------------------------------

export interface Move {
  resId: string
  name: string
  partySize: number
  time: string
  from: string[]
  to: string[]
}
export interface RoomPlan {
  target: Suggestion
  moves: Move[]
}

const MAX_DEPTH = 2
const MAX_MOVES = 3

interface Ctx {
  tables: Table[]
  now: number
}
interface Outcome {
  moves: Move[]
  work: Reservation[]
}

/** Find a new table for one booking, moving its blockers too (depth-limited). */
function relocate(
  r: Reservation, forbidden: Set<string>, work: Reservation[], ctx: Ctx, depth: number,
): Outcome | null {
  if (r.status !== 'booked' || r.tableIds.length !== 1) return null
  const base = work.filter((x) => x.id !== r.id)
  const s = startOf(r)
  const candidates = ctx.tables
    .filter((t) => !forbidden.has(t.id) && t.seats >= r.partySize && t.id !== r.tableIds[0])
    .sort((a, b) => a.seats - b.seats)

  let best: Outcome | null = null
  for (const c of candidates) {
    const blockers = conflictsOn(c.id, r.date, s, r.duration, base, { now: ctx.now })
    let moves: Move[] = []
    let w = base
    if (blockers.length) {
      if (depth >= MAX_DEPTH) continue
      let ok = true
      for (const b of blockers) {
        const out = relocate(b, new Set([...forbidden, c.id]), w, ctx, depth + 1)
        if (!out) { ok = false; break }
        moves = [...moves, ...out.moves]
        w = out.work
      }
      if (!ok) continue
    }
    const move: Move = {
      resId: r.id, name: r.name, partySize: r.partySize, time: r.time, from: r.tableIds, to: [c.id],
    }
    const out: Outcome = { moves: [...moves, move], work: [...w, { ...r, tableIds: [c.id] }] }
    if (!best || out.moves.length < best.moves.length) best = out
  }
  return best
}

/** Smallest set of table swaps that frees a table for this party, or null if impossible. */
export function planMakeRoom(
  party: number, date: string, time: string, tables: Table[], combos: string[][],
  res: Reservation[], now = 0, dur = durationFor(party),
): RoomPlan | null {
  const s = toMin(time)
  const ctx: Ctx = { tables, now }
  const seatsOf = (id: string) => tables.find((t) => t.id === id)?.seats ?? 0

  const targets: Suggestion[] = [
    ...tables
      .filter((t) => t.seats >= party)
      .sort((a, b) => a.seats - b.seats)
      .map((t): Suggestion => ({ tableIds: [t.id], seats: t.seats, kind: 'single' })),
    ...combos
      .map((ids): Suggestion => ({ tableIds: ids, seats: ids.reduce((n, id) => n + seatsOf(id), 0), kind: 'combined' }))
      .filter((c) => c.seats >= party),
  ]

  let best: RoomPlan | null = null
  for (const target of targets) {
    const forbidden = new Set(target.tableIds)
    const blockers = [
      ...new Map(
        target.tableIds.flatMap((id) => conflictsOn(id, date, s, dur, res, { now })).map((b) => [b.id, b]),
      ).values(),
    ]
    let moves: Move[] = []
    let work = res
    let ok = true
    for (const b of blockers) {
      const out = relocate(b, forbidden, work, ctx, 1)
      if (!out) { ok = false; break }
      moves = [...moves, ...out.moves]
      work = out.work
    }
    if (!ok || moves.length > MAX_MOVES) continue
    if (!best || moves.length < best.moves.length) best = { target, moves }
  }
  return best
}


// ---------------------------------------------------------------------------
// Busy times: how full the floor is in each half-hour slot of a day.
// ---------------------------------------------------------------------------

export const RUSH = 80 // percent full that counts as a rush

export interface BusySlot {
  time: string
  min: number
  pct: number // seats at tables in use, as % of all seats
  guests: number
  tables: number
}

export function busyByHour(date: string, tables: Table[], res: Reservation[]): BusySlot[] {
  const total = tables.reduce((n, t) => n + t.seats, 0) || 1
  const seatsOf = new Map(tables.map((t) => [t.id, t.seats]))
  const counted = res.filter(
    (r) => r.date === date && (r.status === 'booked' || r.status === 'seated' || r.status === 'completed'),
  )
  const out: BusySlot[] = []
  for (let m = OPEN; m < CLOSE; m += SLOT) {
    const here = counted.filter((r) => startOf(r) <= m && m < endOf(r))
    const seats = here.reduce((n, r) => n + r.tableIds.reduce((k, id) => k + (seatsOf.get(id) ?? 0), 0), 0)
    out.push({
      time: fmt(m),
      min: m,
      pct: Math.min(100, Math.round((seats / total) * 100)),
      guests: here.reduce((n, r) => n + r.partySize, 0),
      tables: here.reduce((n, r) => n + r.tableIds.length, 0),
    })
  }
  return out
}

/** The busiest slot of the day, and the quietest one still ahead of us. */
export function busyHighlights(slots: BusySlot[], now: number) {
  const peak = slots.reduce<BusySlot | null>((b, s) => (!b || s.pct > b.pct ? s : b), null)
  const quiet = slots
    .filter((s) => s.min >= now)
    .reduce<BusySlot | null>((b, s) => (!b || s.pct < b.pct ? s : b), null)
  return { peak, quiet }
}
