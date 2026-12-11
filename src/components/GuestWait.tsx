import { useEffect, useState } from 'react'
import { Clock, Minus, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { StayPicker } from '@/components/StayPicker'
import { useStore } from '@/lib/store'
import { fmt12, nowMin, queueEstimates, quoteWait } from '@/lib/booking'

const KEY = 'mezban-ticket'
const waitText = (m: number | null) => (m === null ? 'not tonight' : m === 0 ? 'now' : `${m} min`)

/** Guest queue page: join the line, then watch your place and wait time update live. */
export function GuestWait() {
  const { state, actions } = useStore()
  const [now, setNow] = useState(nowMin)
  const [ticket, setTicket] = useState<string | null>(() => localStorage.getItem(KEY))
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [party, setParty] = useState(2)
  const [stay, setStay] = useState<number | undefined>(undefined)
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    const id = setInterval(() => setNow(nowMin()), 15_000)
    return () => clearInterval(id)
  }, [])

  const entry = ticket ? state.waitlist.find((w) => w.id === ticket) : undefined
  const spot = entry ? queueEstimates(state.waitlist, now, state.tables, state.combos, state.reservations).get(entry.id) : undefined
  const quote = quoteWait(state.waitlist, party, stay, now, state.tables, state.combos, state.reservations)
  const ahead = state.waitlist.filter((w) => w.status === 'waiting').length

  function join(e: React.FormEvent) {
    e.preventDefault()
    setTouched(true)
    if (!name.trim() || phone.replace(/\D/g, '').length < 10) return
    const id = actions.joinWaitlist(name, phone, party, now, { stay, online: true })
    localStorage.setItem(KEY, id)
    setTicket(id)
  }
  function clear() {
    localStorage.removeItem(KEY); setTicket(null); setName(''); setPhone(''); setTouched(false)
  }

  const nameErr = touched && !name.trim() ? 'Enter your name' : ''
  const phoneErr = touched && phone.replace(/\D/g, '').length < 10 ? 'Enter a 10-digit phone number' : ''

  return (
    <div className="min-h-screen px-4 py-8">
      <div className="mx-auto grid max-w-md gap-6">
        <header>
          <h1 className="text-2xl font-semibold tracking-tight">Mezban<span className="text-primary">.</span></h1>
          <p className="text-sm text-muted-foreground">Join the queue and see your wait live. <a href="#/book" className="text-primary underline">Book a table instead</a></p>
        </header>

        {entry && entry.status === 'waiting' && spot ? (
          <section className="anim-pop grid gap-4 rounded-2xl border bg-card p-6 text-center shadow-sm" aria-live="polite">
            <p className="text-sm text-muted-foreground">Hi {entry.name.split(' ')[0]}, you are in line</p>
            {spot.wait === 0 ? (
              <>
                <p className="text-3xl font-semibold text-primary">Your table is ready</p>
                <p className="text-muted-foreground">
                  Please come to the host stand now{spot.tableIds.length ? `. Table ${spot.tableIds.join(' + ')} is yours` : ''}.
                </p>
              </>
            ) : spot.wait === null ? (
              <p className="text-xl font-semibold">No table is free before closing. Please ask the host.</p>
            ) : (
              <>
                <div>
                  <p className="text-6xl font-semibold tabular-nums">{spot.wait}<span className="ml-1 text-2xl font-normal text-muted-foreground">min</span></p>
                  <p className="text-muted-foreground">estimated wait</p>
                </div>
                <p className="flex items-center justify-center gap-1.5 rounded-xl bg-muted p-3 text-sm">
                  <Clock className="size-4" aria-hidden /> Be at the host stand by <b className="tabular-nums">{fmt12(now + spot.wait)}</b>
                </p>
              </>
            )}
            <dl className="grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-xl border p-3"><dt className="text-muted-foreground">Your place</dt><dd className="text-xl font-semibold tabular-nums">#{spot.position}</dd></div>
              <div className="rounded-xl border p-3"><dt className="text-muted-foreground">Parties ahead</dt><dd className="text-xl font-semibold tabular-nums">{spot.position - 1}</dd></div>
            </dl>
            <p className="text-xs text-muted-foreground">
              Party of {entry.partySize} · stay about {entry.stay ?? 'usual'}{entry.stay ? ' min' : ''}. This updates by itself.
            </p>
            <Button variant="outline" onClick={() => { actions.leaveWaitlist(entry.id); clear() }}>Leave the queue</Button>
          </section>
        ) : entry && entry.status === 'seated' ? (
          <section className="anim-pop grid gap-3 rounded-2xl border bg-card p-6 text-center shadow-sm">
            <p className="text-2xl font-semibold text-primary">You are seated. Enjoy your meal.</p>
            <Button variant="outline" onClick={clear}>Done</Button>
          </section>
        ) : (
          <form onSubmit={join} noValidate className="grid gap-5 rounded-2xl border bg-card p-5 shadow-sm">
            {ticket && !entry && (
              <p className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">Your last place in line is no longer active. You can join again.</p>
            )}
            <div className="grid gap-1 text-sm font-medium">
              Guests
              <div className="flex items-center gap-3">
                <Button type="button" variant="outline" size="icon" aria-label="Fewer guests" onClick={() => setParty((p) => Math.max(1, p - 1))}><Minus /></Button>
                <span className="w-8 text-center text-lg tabular-nums" aria-live="polite">{party}</span>
                <Button type="button" variant="outline" size="icon" aria-label="More guests" onClick={() => setParty((p) => Math.min(10, p + 1))}><Plus /></Button>
              </div>
            </div>
            <StayPicker party={party} value={stay} onChange={setStay} />
            <p className="rounded-xl bg-muted p-3 text-sm" aria-live="polite">
              {ahead} {ahead === 1 ? 'party is' : 'parties are'} waiting. If you join now: you are <b>#{quote.position}</b>, wait <b>{waitText(quote.wait)}</b>
              {quote.wait ? <> (about {fmt12(now + quote.wait)})</> : null}.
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
            <Button type="submit" size="lg">Join the queue</Button>
          </form>
        )}
      </div>
    </div>
  )
}
