import { useEffect, useState } from 'react'
import type { AppState, Reservation } from './types'
import { durationFor, fmt, queueEstimates, tableFree, todayStr, toMin } from './booking'
import type { RoomPlan } from './booking'
import { makeSeed } from './seed'

const KEY = 'mezban-v2'
const uid = () => crypto.randomUUID()

export type Result = { ok: true } | { ok: false; error: string }
const OK: Result = { ok: true }
const fail = (error: string): Result => ({ ok: false, error })

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as AppState
  } catch {
    /* ignore corrupt data */
  }
  return makeSeed()
}

export function useStore() {
  const [state, setState] = useState<AppState>(load)
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(state))
  }, [state])

  // Another tab (for example the guest booking page) changed the data: follow it live.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== KEY || !e.newValue) return
      try {
        setState(JSON.parse(e.newValue) as AppState)
      } catch {
        /* ignore corrupt data */
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const patchRes = (id: string, patch: Partial<Reservation>) =>
    setState((s) => ({
      ...s,
      reservations: s.reservations.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }))

  const actions = {
    addReservation(input: {
      name: string; phone: string; partySize: number; date: string; time: string; tableIds: string[]
      source?: Reservation['source']; duration?: number
    }): Result {
      const dur = input.duration ?? durationFor(input.partySize)
      const start = toMin(input.time)
      if (!input.tableIds.every((id) => tableFree(id, input.date, start, dur, state.reservations)))
        return fail('That table was just taken. Pick another time.')
      const res: Reservation = {
        id: uid(), duration: dur, status: 'booked', source: 'booking', ...input,
      }
      setState((s) => ({ ...s, reservations: [...s.reservations, res] }))
      return OK
    },

    /** Make Room: apply every table swap and the new booking in one update, after re-checking. */
    bookWithMoves(
      input: { name: string; phone: string; partySize: number; date: string; time: string; tableIds: string[]; duration?: number },
      plan: RoomPlan,
    ): Result {
      const moved = new Map(plan.moves.map((m) => [m.resId, m.to]))
      const apply = (r: Reservation) => (moved.has(r.id) ? { ...r, tableIds: moved.get(r.id)! } : r)
      const work = state.reservations.map(apply)
      const dur = input.duration ?? durationFor(input.partySize)
      const start = toMin(input.time)
      const movedOk = work
        .filter((r) => moved.has(r.id))
        .every((r) => r.tableIds.every((t) => tableFree(t, r.date, toMin(r.time), r.duration, work, { exclude: r.id })))
      const newOk = input.tableIds.every((t) => tableFree(t, input.date, start, dur, work))
      if (!movedOk || !newOk) return fail('Bookings changed meanwhile. Pick the time again.')
      const res: Reservation = { id: uid(), duration: dur, status: 'booked', source: 'booking', ...input }
      setState((s) => ({ ...s, reservations: [...s.reservations.map(apply), res] }))
      return OK
    },

    /** Party arrives for a booking: start their dining clock now. */
    seat(id: string, now: number): Result {
      const r = state.reservations.find((x) => x.id === id)
      if (!r) return fail('Booking not found')
      const free = r.tableIds.every((t) =>
        tableFree(t, r.date, now, r.duration, state.reservations, { exclude: r.id, now }),
      )
      if (!free) return fail('Table is still in use. Clear it first.')
      patchRes(id, { status: 'seated', time: fmt(now) })
      return OK
    },

    noShow: (id: string) => patchRes(id, { status: 'no-show' }),
    cancel: (id: string) => patchRes(id, { status: 'cancelled' }),

    /** Party leaves: end their stay now and mark the table for cleaning. */
    clear(tableId: string, now: number) {
      setState((s) => {
        const r = s.reservations.find((x) => x.status === 'seated' && x.tableIds.includes(tableId))
        if (!r) return s
        const stayed = Math.max(15, now - toMin(r.time))
        return {
          ...s,
          reservations: s.reservations.map((x) =>
            x.id === r.id ? { ...x, status: 'completed', duration: stayed } : x,
          ),
          cleaning: [...new Set([...s.cleaning, ...r.tableIds])],
        }
      })
    },

    ready: (tableId: string) =>
      setState((s) => ({ ...s, cleaning: s.cleaning.filter((c) => c !== tableId) })),

    /** Walk-in seated straight away. */
    walkIn(tableIds: string[], partySize: number, name: string, now: number, stay?: number): Result {
      const dur = stay ?? durationFor(partySize)
      const date = todayStr()
      if (!tableIds.every((t) => tableFree(t, date, now, dur, state.reservations, { now })))
        return fail('A booking is coming for this table soon. Pick another.')
      const res: Reservation = {
        id: uid(), name: name.trim() || 'Walk-in', phone: '', partySize, date,
        time: fmt(now), duration: dur, tableIds, status: 'seated', source: 'walk-in',
      }
      setState((s) => ({
        ...s,
        reservations: [...s.reservations, res],
        cleaning: s.cleaning.filter((c) => !tableIds.includes(c)),
      }))
      return OK
    },

    /** Returns the new entry's id so a guest page can follow their place in line. */
    joinWaitlist(
      name: string, phone: string, partySize: number, now: number, opts: { stay?: number; online?: boolean } = {},
    ) {
      const id = uid()
      setState((s) => ({
        ...s,
        waitlist: [
          ...s.waitlist,
          { id, name: name.trim() || 'Guest', phone, partySize, addedAt: now, status: 'waiting', ...opts },
        ],
      }))
      return id
    },

    leaveWaitlist: (id: string) =>
      setState((s) => ({
        ...s,
        waitlist: s.waitlist.map((w) => (w.id === id ? { ...w, status: 'left' } : w)),
      })),

    seatFromWaitlist(id: string, now: number): Result {
      const w = state.waitlist.find((x) => x.id === id)
      if (!w) return fail('Not found')
      // Fair queue: only a party whose turn has come (a table is free for them around everyone ahead).
      const spot = queueEstimates(state.waitlist, now, state.tables, state.combos, state.reservations).get(id)
      if (!spot || spot.wait !== 0) return fail('No table is free for this party right now.')
      const sug = { tableIds: spot.tableIds }
      const res: Reservation = {
        id: uid(), name: w.name, phone: w.phone, partySize: w.partySize, date: todayStr(),
        time: fmt(now), duration: w.stay ?? durationFor(w.partySize), tableIds: sug.tableIds,
        status: 'seated', source: 'walk-in',
      }
      setState((s) => ({
        ...s,
        reservations: [...s.reservations, res],
        waitlist: s.waitlist.map((x) => (x.id === id ? { ...x, status: 'seated' } : x)),
        cleaning: s.cleaning.filter((c) => !sug.tableIds.includes(c)),
      }))
      return OK
    },

    reset: () => setState(makeSeed()),
  }

  return { state, actions }
}

export type Actions = ReturnType<typeof useStore>['actions']
