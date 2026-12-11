import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { CalendarCheck, Minus, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { StayPicker } from '@/components/StayPicker'
import { Toaster } from '@/components/ui/sonner'
import { Room3D } from '@/components/Room3D'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useStore } from '@/lib/store'
import { dateStr, durationFor, fmt12, nowMin, slotsFor, suggest, tableFree, toMin } from '@/lib/booking'

const DAYS = 7
const dayLabel = (offset: number) => {
  if (offset === 0) return 'Today'
  if (offset === 1) return 'Tomorrow'
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' })
}
const longDate = (date: string) =>
  new Date(`${date}T00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })

interface Done { name: string; date: string; time: string; party: number; table: string }

/** The page a guest sees: pick a day, a time and book. No staff screens, no other guests' details. */
export function GuestBooking() {
  const { state, actions } = useStore()
  const [now, setNow] = useState(nowMin)
  const [offset, setOffset] = useState(0)
  const [party, setParty] = useState(2)
  const [time, setTime] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [touched, setTouched] = useState(false)
  const [done, setDone] = useState<Done | null>(null)
  const [pick, setPick] = useState<string | null>(null)
  const [asking, setAsking] = useState(true)
  const [welcomed, setWelcomed] = useState(false)
  const [look, setLook] = useState<string | null>(null)
  const [stay, setStay] = useState<number | undefined>(undefined)
  const date = dateStr(offset)
  const dur = stay ?? durationFor(party)

  useEffect(() => {
    const id = setInterval(() => setNow(nowMin()), 30_000)
    return () => clearInterval(id)
  }, [])

  // Guests can only take a time that is free right now. Moving other bookings is a host decision.
  const slots = useMemo(
    () => slotsFor(party, date, state.tables, state.combos, state.reservations, now, dur).filter((s) => s.ok),
    [party, date, state.tables, state.combos, state.reservations, now, dur],
  )
  useEffect(() => {
    if (time && !slots.some((s) => s.time === time)) setTime('')
  }, [slots, time])

  useEffect(() => { setPick(null) }, [time, party, offset])

  // Which tables the room shows as available: for the chosen time, or the next open slot.
  const viewTime = time || slots[0]?.time || ''
  const viewMin = viewTime ? toMin(viewTime) : now
  const isAvailable = (t: { id: string; seats: number }) =>
    t.seats >= party && tableFree(t.id, date, viewMin, dur, state.reservations, { now })

  const nameErr = touched && !name.trim() ? 'Enter your name' : ''
  const phoneErr = touched && phone.replace(/\D/g, '').length < 10 ? 'Enter a 10-digit phone number' : ''

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setTouched(true)
    if (!time) return void toast.error('Pick a time')
    if (!name.trim() || phone.replace(/\D/g, '').length < 10) return
    const auto = suggest(party, date, time, state.tables, state.combos, state.reservations, now, dur)
    const chosen = pick && isAvailable({ id: pick, seats: state.tables.find((t) => t.id === pick)?.seats ?? 0 })
      ? { tableIds: [pick] }
      : null
    const sug = chosen ?? auto
    if (!sug) return void toast.error('Sorry, that time was just taken. Pick another.')
    const res = actions.addReservation({
      name: name.trim(), phone, partySize: party, date, time, tableIds: sug.tableIds, source: 'online', duration: dur,
    })
    if (!res.ok) return void toast.error(res.error)
    setDone({ name: name.trim(), date, time, party, table: sug.tableIds.join(' + ') })
  }

  function again() {
    setDone(null); setName(''); setPhone(''); setTime(''); setTouched(false); setPick(null)
  }

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh lg:overflow-hidden">
      <header className="flex shrink-0 items-center justify-between gap-3 border-b px-4 py-2.5">
        <h1 className="text-xl font-semibold tracking-tight">Mezban<span className="text-primary">.</span></h1>
        <p className="text-sm text-muted-foreground">
          <span className="hidden sm:inline">Book a table in a few taps. </span>
          <a href="#/book/3d" className="text-primary underline">Walk into the 3D restaurant</a>
        </p>
      </header>
      {/* the restaurant takes everything below the header; the booking panel docks beside it */}
      <div className="flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_400px] lg:grid-rows-[minmax(0,1fr)]">
        <div className="h-[66dvh] min-h-[400px] min-w-0 lg:h-auto lg:min-h-0">
          <Room3D
            tables={state.tables} reservations={state.reservations} cleaning={state.cleaning}
            date={date} view={viewMin} now={now} glowing={pick ? [pick] : []} flash={[]}
            selected={look} onSelect={setLook}
            guest={{
              isAvailable,
              fits: (t) => welcomed && t.seats >= party,
              whenLabel: viewTime ? fmt12(viewMin) : 'now',
              chosen: pick ? [pick] : null,
              onChoose: (id) => { setPick(id); toast(`Table ${id} chosen. Pick a time and confirm.`) },
            }}
          />
        </div>

        <div className="grid content-start gap-4 border-t p-4 lg:overflow-y-auto lg:border-l lg:border-t-0">
          {done ? (
            <section className="anim-pop grid gap-4 rounded-2xl border bg-card p-6 text-center shadow-sm" aria-live="polite">
              <CalendarCheck className="mx-auto size-10 text-primary" aria-hidden />
              <div>
                <h2 className="text-xl font-semibold">You are booked, {done.name.split(' ')[0]}</h2>
                <p className="mt-1 text-muted-foreground">We are holding your table.</p>
              </div>
              <dl className="grid gap-2 rounded-xl bg-muted p-4 text-left text-sm">
                <div className="flex justify-between"><dt className="text-muted-foreground">Day</dt><dd className="font-medium">{longDate(done.date)}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">Time</dt><dd className="font-medium tabular-nums">{fmt12(toMin(done.time))}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">Guests</dt><dd className="font-medium">{done.party}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">Table</dt><dd className="font-medium">{done.table}</dd></div>
              </dl>
              <p className="text-xs text-muted-foreground">Please arrive within 15 minutes of your time, or the table may be given away.</p>
              <Button variant="outline" onClick={again}>Book another table</Button>
            </section>
          ) : (
            <form onSubmit={submit} noValidate className="grid gap-5 rounded-2xl border bg-card p-5 shadow-sm">
              <fieldset>
                <legend className="mb-2 text-sm font-medium">Day</legend>
                <div className="flex flex-wrap gap-2">
                  {Array.from({ length: DAYS }, (_, i) => (
                    <button
                      key={i} type="button" aria-pressed={offset === i} onClick={() => setOffset(i)}
                      className={`rounded-lg border px-3 py-1.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        offset === i ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-muted'}`}
                    >
                      {dayLabel(i)}
                    </button>
                  ))}
                </div>
              </fieldset>

              <div className="flex items-center justify-between rounded-lg bg-muted px-3 py-2 text-sm">
                <span>Table for <b className="tabular-nums">{party}</b> {party === 1 ? 'guest' : 'guests'}</span>
                <button type="button" className="text-primary underline" onClick={() => setAsking(true)}>Change</button>
              </div>

              <StayPicker party={party} value={stay} onChange={setStay} />

              <fieldset>
                <legend className="mb-2 text-sm font-medium">
                  Time <span className="font-normal text-muted-foreground">· stay about {dur} min</span>
                </legend>
                {slots.length === 0 ? (
                  <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
                    No tables left for {party} {party === 1 ? 'guest' : 'guests'} on this day. Try another day or fewer guests.{offset === 0 && <> Or <a href="#/wait" className="text-primary underline">join today's queue</a>.</>}
                  </p>
                ) : (
                  <div className="grid grid-cols-4 gap-2">
                    {slots.map((s) => (
                      <button
                        key={s.time} type="button" aria-pressed={time === s.time} onClick={() => setTime(s.time)}
                        className={`whitespace-nowrap rounded-lg border px-1 py-1.5 text-xs tabular-nums transition-all duration-150 active:scale-90 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                          time === s.time ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-muted'}`}
                      >
                        {fmt12(toMin(s.time))}
                      </button>
                    ))}
                  </div>
                )}
              </fieldset>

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

              {pick && <p className="rounded-lg bg-primary/10 px-3 py-2 text-sm text-primary">Your pick: Table {pick}. <button type="button" className="underline" onClick={() => setPick(null)}>Let us choose</button></p>}
              <Button type="submit" size="lg" disabled={slots.length === 0}>Confirm booking</Button>
            </form>
          )}

          <p className="text-center text-xs text-muted-foreground">
            Parties of 11 or more? Please call the restaurant.
          </p>
        </div>
      </div>
      <Dialog open={asking} onOpenChange={(o) => { if (!o && welcomed) setAsking(false) }}>
        <DialogContent showCloseButton={welcomed}>
          <DialogHeader>
            <DialogTitle className="font-display text-3xl">How many guests?</DialogTitle>
            <DialogDescription>We will show only the tables that fit your group.</DialogDescription>
          </DialogHeader>
          <div className="flex items-center justify-center gap-5 py-4">
            <Button type="button" variant="outline" size="icon-lg" aria-label="Fewer guests" onClick={() => setParty((p) => Math.max(1, p - 1))}><Minus /></Button>
            <span className="w-14 text-center font-display text-6xl tabular-nums" aria-live="polite">{party}</span>
            <Button type="button" variant="outline" size="icon-lg" aria-label="More guests" onClick={() => setParty((p) => Math.min(10, p + 1))}><Plus /></Button>
          </div>
          <Button size="lg" onClick={() => { setWelcomed(true); setAsking(false) }}>Show me tables</Button>
          <p className="text-center text-xs text-muted-foreground">Parties of 11 or more? Please call the restaurant.</p>
        </DialogContent>
      </Dialog>
      <Toaster theme="dark" position="bottom-center" />
    </div>
  )
}
