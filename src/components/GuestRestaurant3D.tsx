import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { toast } from 'sonner'
import { CalendarCheck, Expand, LogOut, Minus, Plus, Shrink, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Toaster } from '@/components/ui/sonner'
import { StayPicker } from '@/components/StayPicker'
import { useStore } from '@/lib/store'
import { CLOSE, OPEN, SLOT, dateStr, durationFor, fmt, fmt12, nowMin, stayLabel, tableFree, todayStr } from '@/lib/booking'
import { DOOR_X, FRONT_Z, LEFT_X, VIEWS, specFor } from '@/lib/layout3d'
import { Restaurant } from '@/components/three/Restaurant'
import { TableModel } from '@/components/three/TableModel'
import { Rig, type Phase, type RigApi } from '@/components/three/Rig'

const DAYS = 7
const dayLabel = (o: number) => {
  if (o === 0) return 'Today'
  if (o === 1) return 'Tomorrow'
  const d = new Date(); d.setDate(d.getDate() + o)
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' })
}
const longDate = (date: string) =>
  new Date(`${date}T00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })

const hasWebGL = () => {
  try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false }
}

interface Done { name: string; date: string; time: string; party: number; table: string; stay: number }

/** The guest side: walk into a real 3D restaurant, look around, pick a table, book it. */
export default function GuestRestaurant3D() {
  const { state, actions } = useStore()
  const [now, setNow] = useState(nowMin)
  const [phase, setPhase] = useState<Phase>('door')
  const [party, setParty] = useState(2)
  const [offset, setOffset] = useState(0)
  const [stay, setStay] = useState<number | undefined>(undefined)
  const [sel, setSel] = useState<string | null>(null)
  const [hover, setHover] = useState<string | null>(null)
  const [time, setTime] = useState('')
  const [step, setStep] = useState<'info' | 'details'>('info')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [touched, setTouched] = useState(false)
  const [done, setDone] = useState<Done | null>(null)
  const [full, setFull] = useState(false)
  const [gl] = useState(hasWebGL)
  const rig = useRef<RigApi | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const date = dateStr(offset)
  const dur = stay ?? durationFor(party)

  useEffect(() => {
    const id = setInterval(() => setNow(nowMin()), 30_000)
    return () => clearInterval(id)
  }, [])
  useEffect(() => {
    const on = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', on)
    return () => document.removeEventListener('fullscreenchange', on)
  }, [])
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setSel(null) }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [])

  const specs = useMemo(() => state.tables.map(specFor), [state.tables])
  const seatsOf = useMemo(() => Object.fromEntries(state.tables.map((t) => [t.id, t.seats])), [state.tables])

  /** free start times for every table on the chosen day */
  const slotMap = useMemo(() => {
    const out: Record<string, { time: string; ok: boolean }[]> = {}
    for (const t of state.tables) {
      const list: { time: string; ok: boolean }[] = []
      for (let m = OPEN; m + dur <= CLOSE; m += SLOT) {
        const past = date === todayStr() && m < now - 15
        list.push({ time: fmt(m), ok: !past && tableFree(t.id, date, m, dur, state.reservations, { now }) })
      }
      out[t.id] = list
    }
    return out
  }, [state.tables, state.reservations, date, dur, now])

  const fits = (id: string) => (seatsOf[id] ?? 0) >= party
  const openCount = (id: string) => slotMap[id]?.filter((s) => s.ok).length ?? 0
  const selSpec = specs.find((s) => s.id === sel) ?? null

  const choose = useCallback((id: string) => {
    setSel(id); setTime(''); setStep('info')
    const s = specs.find((x) => x.id === id)
    if (s) {
      const inside = s.x > LEFT_X
      rig.current?.focus(s.x, s.z, { inside, dir: s.kind === 'booth' ? [1, 0] : undefined })
    }
  }, [specs])

  const enter = () => { setPhase('intro') }
  const skip = () => {
    setPhase('explore')
    setTimeout(() => rig.current?.flyTo(VIEWS[0].pos, VIEWS[0].target, 1), 50)
  }
  const goTo = (i: number) => rig.current?.flyTo(VIEWS[i].pos, VIEWS[i].target, 2.2)

  const bestTable = () => {
    const cand = state.tables
      .filter((t) => t.seats >= party && openCount(t.id) > 0)
      .sort((a, b) => a.seats - b.seats || a.id.localeCompare(b.id))[0]
    if (!cand) return void toast.error('No table is free for this group on that day. Try another day.')
    choose(cand.id)
    toast(`Best fit: Table ${cand.id}, seats ${cand.seats}`)
  }

  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void root.current?.requestFullscreen?.().catch(() => toast.error('Full screen is not allowed here'))
  }
  const exit = () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    window.location.hash = '#/book'
  }

  const nameErr = touched && !name.trim() ? 'Enter your name' : ''
  const phoneErr = touched && phone.replace(/\D/g, '').length < 10 ? 'Enter a 10-digit phone number' : ''

  function confirm(e: React.FormEvent) {
    e.preventDefault()
    setTouched(true)
    if (!sel || !time) return
    if (!name.trim() || phone.replace(/\D/g, '').length < 10) return
    const res = actions.addReservation({
      name: name.trim(), phone, partySize: party, date, time, tableIds: [sel], source: 'online', duration: dur,
    })
    if (!res.ok) return void toast.error(res.error)
    setDone({ name: name.trim(), date, time, party, table: sel, stay: dur })
  }
  function again() {
    setDone(null); setSel(null); setTime(''); setStep('info'); setName(''); setPhone(''); setTouched(false)
  }

  if (!gl) {
    return (
      <div className="grid min-h-screen place-items-center px-6 text-center">
        <div className="max-w-sm">
          <h1 className="font-display text-3xl">3D is not available on this device</h1>
          <p className="mt-2 text-muted-foreground">Your browser cannot show the 3D restaurant. You can still book a table.</p>
          <a className="mt-5 inline-block rounded-lg bg-primary px-4 py-2 font-medium text-primary-foreground" href="#/book/classic">Book a table</a>
        </div>
      </div>
    )
  }

  const slots = sel ? slotMap[sel] ?? [] : []
  const stepper = (
    <div className="flex items-center gap-2">
      <Button type="button" variant="outline" size="icon" aria-label="Fewer guests" className="border-white/20 bg-white/5" onClick={() => setParty((p) => Math.max(1, p - 1))}><Minus /></Button>
      <span className="w-8 text-center text-lg tabular-nums" aria-live="polite">{party}</span>
      <Button type="button" variant="outline" size="icon" aria-label="More guests" className="border-white/20 bg-white/5" onClick={() => setParty((p) => Math.min(8, p + 1))}><Plus /></Button>
    </div>
  )

  return (
    <div ref={root} className="fixed inset-0 overflow-hidden bg-[#0a0806] text-foreground">
      <Canvas
        className="!absolute inset-0"
        dpr={[1, 1.75]}
        camera={{ fov: 55, near: 0.1, far: 300, position: [DOOR_X, 1.75, FRONT_Z + 9] }}
        gl={{ antialias: true }}
        onPointerMissed={() => { if (phase === 'explore') setSel(null) }}
      >
        <fog attach="fog" args={['#120f16', 30, 110]} />
        <Suspense fallback={null}>
          <Restaurant />
          {specs.map((s) => (
            <TableModel
              key={s.id} spec={s} seats={seatsOf[s.id] ?? 0}
              fits={phase === 'explore' && fits(s.id)} open={openCount(s.id) > 0}
              hovered={hover === s.id} selected={sel === s.id}
              indoor={s.x > LEFT_X} onHover={setHover} onSelect={choose}
            />
          ))}
        </Suspense>
        <Rig phase={phase} onIntroDone={() => setPhase('explore')} apiRef={rig} />
      </Canvas>

      {/* at the door */}
      {phase === 'door' && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-end pb-10">
          <div className="pointer-events-auto w-[min(92vw,420px)] rounded-2xl border border-white/10 bg-black/60 p-6 text-center backdrop-blur-md">
            <p className="text-xs uppercase tracking-[0.25em] text-primary">Tonight</p>
            <h1 className="font-display text-5xl font-semibold leading-none">Mezban</h1>
            <p className="mt-3 text-sm text-muted-foreground">How many are dining? We will show the tables that fit.</p>
            <div className="mt-4 flex justify-center">{stepper}</div>
            <div className="mt-4 text-left"><StayPicker party={party} value={stay} onChange={(v) => { setStay(v); setTime('') }} /></div>
            <Button size="lg" className="mt-5 w-full" onClick={enter}>Enter the restaurant</Button>
            <a href="#/book/classic" className="mt-3 inline-block text-xs text-muted-foreground underline">Skip the 3D tour</a>
          </div>
        </div>
      )}

      {phase === 'intro' && (
        <button type="button" onClick={skip} className="absolute bottom-8 left-1/2 -translate-x-1/2 rounded-full border border-white/20 bg-black/50 px-4 py-1.5 text-sm backdrop-blur hover:bg-black/70">
          Skip
        </button>
      )}

      {phase === 'explore' && (
        <>
          {/* top bar */}
          <header className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-start justify-between gap-2 p-3">
            <div className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-black/55 px-3 py-2 backdrop-blur-md">
              <span className="font-display text-2xl font-semibold leading-none">Mezban<span className="text-primary">.</span></span>
              <span className="hidden h-5 w-px bg-white/15 sm:block" />
              <span className="text-xs text-muted-foreground">Guests</span>
              {stepper}
            </div>
            <div className="pointer-events-auto flex max-w-full gap-1.5 overflow-x-auto rounded-2xl border border-white/10 bg-black/55 p-1.5 backdrop-blur-md">
              {Array.from({ length: DAYS }, (_, i) => (
                <button
                  key={i} type="button" aria-pressed={offset === i}
                  onClick={() => { setOffset(i); setTime('') }}
                  className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-sm transition-colors ${offset === i ? 'bg-primary text-primary-foreground' : 'hover:bg-white/10'}`}
                >
                  {dayLabel(i)}
                </button>
              ))}
            </div>
            <div className="pointer-events-auto flex gap-1.5">
              <Button variant="outline" className="border-white/20 bg-black/55 backdrop-blur-md" onClick={toggleFull} aria-label={full ? 'Leave full screen' : 'Full screen'}>
                {full ? <Shrink /> : <Expand />}<span className="hidden sm:inline">{full ? 'Window' : 'Full screen'}</span>
              </Button>
              <Button variant="outline" className="border-white/20 bg-black/55 backdrop-blur-md" onClick={exit}>
                <LogOut /><span className="hidden sm:inline">Exit 3D</span>
              </Button>
            </div>
          </header>

          {/* look around */}
          <nav aria-label="Look around" className="pointer-events-none absolute bottom-3 left-3 right-3 flex flex-wrap items-end justify-between gap-2">
            <div className="pointer-events-auto flex max-w-full flex-wrap gap-1.5">
              {VIEWS.map((v, i) => (
                <button key={v.name} type="button" onClick={() => goTo(i)} className="rounded-full border border-white/15 bg-black/55 px-3 py-1 text-xs backdrop-blur-md transition-colors hover:bg-white/15">
                  {v.name}
                </button>
              ))}
              <button type="button" onClick={bestTable} className="rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
                Best table for {party}
              </button>
            </div>
            <p className="pointer-events-none hidden rounded-full bg-black/45 px-3 py-1 text-xs text-white/70 backdrop-blur md:block">
              Drag to look · Scroll to zoom · W A S D to walk · Click a table
            </p>
          </nav>

          {/* table panel */}
          {selSpec && !done && (
            <aside
              aria-label={`Table ${selSpec.id}`}
              className="anim-rise absolute bottom-16 right-3 top-20 flex w-[min(92vw,340px)] flex-col overflow-y-auto rounded-2xl border border-white/10 bg-black/65 p-4 backdrop-blur-md"
            >
              <button type="button" aria-label="Close" onClick={() => setSel(null)} className="absolute right-3 top-3 rounded-md p-1 hover:bg-white/10"><X className="size-4" /></button>
              <p className="text-[10px] uppercase tracking-[0.2em] text-primary">{selSpec.zone}</p>
              <h2 className="font-display text-4xl font-semibold leading-none">Table {selSpec.id}</h2>
              <dl className="mt-3 grid gap-1.5 border-t border-white/10 pt-3 text-sm">
                <div className="flex justify-between"><dt className="text-muted-foreground">Seats</dt><dd>{seatsOf[selSpec.id]}</dd></div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">{dayLabel(offset)}</dt>
                  <dd className={openCount(selSpec.id) ? 'text-emerald-300' : 'text-rose-300'}>
                    {openCount(selSpec.id) ? `${openCount(selSpec.id)} times free` : 'Fully booked'}
                  </dd>
                </div>
              </dl>

              {step === 'info' ? (
                <>
                  <p className="mb-2 mt-4 text-sm font-medium">Pick a time</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {slots.map((s) => (
                      <button
                        key={s.time} type="button" disabled={!s.ok} aria-pressed={time === s.time}
                        onClick={() => setTime(s.time)}
                        className={`rounded-lg border px-1 py-1.5 text-xs tabular-nums transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                          time === s.time ? 'border-primary bg-primary text-primary-foreground'
                          : s.ok ? 'border-white/15 hover:-translate-y-0.5 hover:bg-white/10'
                          : 'border-transparent text-muted-foreground/40 line-through'}`}
                      >
                        {fmt12(Number(s.time.slice(0, 2)) * 60 + Number(s.time.slice(3)))}
                      </button>
                    ))}
                  </div>
                  <Button className="mt-4" size="lg" disabled={!time || !fits(selSpec.id)} onClick={() => setStep('details')}>
                    Select this table
                  </Button>
                  {!fits(selSpec.id) && <p className="mt-2 text-xs text-rose-300">This table is too small for {party} guests.</p>}
                </>
              ) : (
                <form onSubmit={confirm} noValidate className="mt-4 grid gap-3">
                  <p className="rounded-lg bg-white/5 px-3 py-2 text-sm">
                    {dayLabel(offset)} at <b>{fmt12(Number(time.slice(0, 2)) * 60 + Number(time.slice(3)))}</b> · {party} guests · {stayLabel(dur)}
                  </p>
                  <label className="grid gap-1 text-sm font-medium">
                    Your name
                    <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ananya Iyer" autoComplete="name" aria-invalid={!!nameErr} />
                    {nameErr && <span className="text-xs text-destructive">{nameErr}</span>}
                  </label>
                  <label className="grid gap-1 text-sm font-medium">
                    Phone
                    <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98860 23019" inputMode="tel" autoComplete="tel" aria-invalid={!!phoneErr} />
                    {phoneErr && <span className="text-xs text-destructive">{phoneErr}</span>}
                  </label>
                  <Button type="submit" size="lg">Confirm booking</Button>
                  <button type="button" className="text-xs text-muted-foreground underline" onClick={() => setStep('info')}>Change time</button>
                </form>
              )}
            </aside>
          )}

          {hover && !selSpec && (
            <p className="pointer-events-none absolute left-1/2 top-20 -translate-x-1/2 rounded-full border border-white/15 bg-black/65 px-3 py-1 text-sm backdrop-blur">
              Table {hover} · {seatsOf[hover]} seats · {openCount(hover) ? `${openCount(hover)} times free` : 'Fully booked'}
            </p>
          )}
        </>
      )}

      {done && (
        <div className="absolute inset-0 grid place-items-center bg-black/55 p-4 backdrop-blur-sm">
          <section className="anim-pop grid w-[min(92vw,380px)] gap-4 rounded-2xl border border-white/10 bg-card p-6 text-center" aria-live="polite">
            <CalendarCheck className="mx-auto size-10 text-primary" aria-hidden />
            <div>
              <h2 className="font-display text-3xl font-semibold">You are booked, {done.name.split(' ')[0]}</h2>
              <p className="mt-1 text-sm text-muted-foreground">We are holding your table.</p>
            </div>
            <dl className="grid gap-2 rounded-xl bg-muted p-4 text-left text-sm">
              <div className="flex justify-between"><dt className="text-muted-foreground">Day</dt><dd>{longDate(done.date)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Time</dt><dd>{fmt12(Number(done.time.slice(0, 2)) * 60 + Number(done.time.slice(3)))}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Guests</dt><dd>{done.party}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Stay</dt><dd>{stayLabel(done.stay)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Table</dt><dd>{done.table}</dd></div>
            </dl>
            <p className="text-xs text-muted-foreground">Please arrive within 15 minutes of your time.</p>
            <Button variant="outline" onClick={again}>Book another table</Button>
          </section>
        </div>
      )}
      <Toaster theme="dark" position="bottom-center" />
    </div>
  )
}
