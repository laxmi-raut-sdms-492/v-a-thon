import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { busyByHour, durationFor, nowMin, planMakeRoom, slotsFor, suggest, tableFree, todayStr } from './lib/booking'
import { makeSeed } from './lib/seed'
import type { AppState, Reservation } from './lib/types'

/**
 * Small booking API. It uses the same rules as the app (src/lib/booking.ts),
 * so a table can never be booked twice, whoever asks.
 * Data is kept in data/db.json.
 */
const PORT = Number(process.env.PORT ?? 4000)
const FILE = join(dirname(fileURLToPath(import.meta.url)), '..', 'data', 'db.json')

function load(): AppState {
  if (existsSync(FILE)) return JSON.parse(readFileSync(FILE, 'utf8')) as AppState
  const s = makeSeed()
  save(s)
  return s
}
function save(s: AppState) {
  mkdirSync(dirname(FILE), { recursive: true })
  writeFileSync(FILE, JSON.stringify(s, null, 2))
}
let db = load()

const send = (res: ServerResponse, code: number, body: unknown) => {
  res.writeHead(code, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  })
  res.end(JSON.stringify(body))
}
const readBody = (req: IncomingMessage) =>
  new Promise<Record<string, unknown>>((ok, bad) => {
    let raw = ''
    req.on('data', (c) => { raw += c; if (raw.length > 1e6) req.destroy() })
    req.on('end', () => { try { ok(raw ? JSON.parse(raw) : {}) } catch { bad(new Error('Body must be JSON')) } })
  })

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
const num = (v: unknown) => (typeof v === 'number' ? v : Number(v))

async function route(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url ?? '/', 'http://x')
  const path = url.pathname
  const q = url.searchParams
  if (req.method === 'OPTIONS') return send(res, 204, {})

  if (req.method === 'GET' && path === '/api/health') return send(res, 200, { ok: true })
  if (req.method === 'GET' && path === '/api/tables') return send(res, 200, db.tables)

  if (req.method === 'GET' && path === '/api/reservations') {
    const date = q.get('date')
    return send(res, 200, db.reservations.filter((r) => !date || r.date === date))
  }

  // Which times can this party have? ?party=4&date=2026-12-11&stay=90
  if (req.method === 'GET' && path === '/api/availability') {
    const party = num(q.get('party') ?? 2)
    const date = q.get('date') ?? todayStr()
    const stay = q.get('stay') ? num(q.get('stay')) : durationFor(party)
    if (!(party >= 1 && party <= 12)) return send(res, 400, { error: 'party must be 1 to 12' })
    return send(res, 200, slotsFor(party, date, db.tables, db.combos, db.reservations, nowMin(), stay))
  }

  // Book a table. Without tableIds we pick the best fit, same as the app.
  if (req.method === 'POST' && path === '/api/reservations') {
    const b = await readBody(req)
    const name = str(b.name), phone = str(b.phone), date = str(b.date) || todayStr(), time = str(b.time)
    const partySize = num(b.partySize)
    if (!name) return send(res, 400, { error: 'name is required' })
    if (phone.replace(/\D/g, '').length < 10) return send(res, 400, { error: 'phone needs 10 digits' })
    if (!(partySize >= 1 && partySize <= 12)) return send(res, 400, { error: 'partySize must be 1 to 12' })
    if (!/^\d\d:\d\d$/.test(time)) return send(res, 400, { error: 'time must look like 18:30' })
    const duration = b.stay ? num(b.stay) : durationFor(partySize)
    const now = nowMin()
    const tableIds = Array.isArray(b.tableIds) && b.tableIds.length
      ? (b.tableIds as unknown[]).map(String)
      : suggest(partySize, date, time, db.tables, db.combos, db.reservations, now, duration)?.tableIds
    if (!tableIds) return send(res, 409, { error: 'No table is free at that time' })
    const start = Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
    const known = new Set(db.tables.map((t) => t.id))
    if (!tableIds.every((id) => known.has(id))) return send(res, 400, { error: 'Unknown table' })
    if (!tableIds.every((id) => tableFree(id, date, start, duration, db.reservations, { now })))
      return send(res, 409, { error: 'That table was just taken. Pick another time.' })
    const r: Reservation = {
      id: crypto.randomUUID(), name, phone, partySize, date, time, duration, tableIds,
      status: 'booked', source: 'online',
    }
    db = { ...db, reservations: [...db.reservations, r] }
    save(db)
    return send(res, 201, r)
  }

  // Preview of Make Room: which bookings would move so this party fits.
  if (req.method === 'POST' && path === '/api/make-room') {
    const b = await readBody(req)
    const partySize = num(b.partySize), date = str(b.date) || todayStr(), time = str(b.time)
    const duration = b.stay ? num(b.stay) : durationFor(partySize)
    const plan = planMakeRoom(partySize, date, time, db.tables, db.combos, db.reservations, nowMin(), duration)
    return send(res, 200, plan ?? { error: 'Not possible with 3 moves or fewer' })
  }

  if (req.method === 'PATCH' && path.startsWith('/api/reservations/')) {
    const id = path.split('/')[3]
    const b = await readBody(req)
    const status = str(b.status) as Reservation['status']
    if (!['seated', 'completed', 'no-show', 'cancelled'].includes(status)) return send(res, 400, { error: 'bad status' })
    const found = db.reservations.find((r) => r.id === id)
    if (!found) return send(res, 404, { error: 'Not found' })
    db = { ...db, reservations: db.reservations.map((r) => (r.id === id ? { ...r, status } : r)) }
    save(db)
    return send(res, 200, { ...found, status })
  }

  if (req.method === 'GET' && path === '/api/busy') return send(res, 200, busyByHour(q.get('date') ?? todayStr(), db.tables, db.reservations))

  if (req.method === 'POST' && path === '/api/reset') {
    db = makeSeed(); save(db)
    return send(res, 200, { ok: true })
  }
  return send(res, 404, { error: 'Not found' })
}

createServer((req, res) => {
  route(req, res).catch((e: Error) => send(res, 400, { error: e.message }))
}).listen(PORT, () => console.log(`Mezban API on http://localhost:${PORT}`))
