import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { StayPicker } from '@/components/StayPicker'
import type { Actions } from '@/lib/store'
import type { AppState } from '@/lib/types'
import { fmt12, queueEstimates, quoteWait } from '@/lib/booking'

interface Props { state: AppState; now: number; actions: Actions }

const waitText = (m: number | null) => (m === null ? 'not tonight' : m === 0 ? 'table ready now' : `~${m} min`)

export function Waitlist({ state, now, actions }: Props) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [party, setParty] = useState(2)
  const [stay, setStay] = useState<number | undefined>(undefined)
  const waiting = state.waitlist.filter((w) => w.status === 'waiting')

  // Fair queue: each wait counts everyone ahead in line.
  const spots = queueEstimates(state.waitlist, now, state.tables, state.combos, state.reservations)
  const quote = quoteWait(state.waitlist, party, stay, now, state.tables, state.combos, state.reservations)

  function add(e: React.FormEvent) {
    e.preventDefault()
    actions.joinWaitlist(name, phone, party, now, { stay })
    toast.success(`${name.trim() || 'Guest'} added. #${quote.position} in line, wait ${waitText(quote.wait)}`)
    setName(''); setPhone('')
  }

  return (
    <div className="grid gap-4">
      <form onSubmit={add} className="grid gap-3">
        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-1 text-sm font-medium">Name
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Walk-in guest" />
          </label>
          <label className="grid gap-1 text-sm font-medium">Phone
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="optional" inputMode="tel" />
          </label>
        </div>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-medium">
            Party
            <Button type="button" variant="outline" size="sm" aria-label="Fewer guests" onClick={() => setParty((p) => Math.max(1, p - 1))}>−</Button>
            <span className="w-5 text-center tabular-nums">{party}</span>
            <Button type="button" variant="outline" size="sm" aria-label="More guests" onClick={() => setParty((p) => Math.min(10, p + 1))}>+</Button>
          </div>
          <p className="text-sm text-muted-foreground">Estimated wait: <b className="text-foreground">{waitText(quote.wait)}</b></p>
        </div>
        <StayPicker party={party} value={stay} onChange={setStay} />
        <Button type="submit" variant="outline">Add to waitlist</Button>
      </form>

      {waiting.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          No one waiting. Walk-ins who can't be seated will show here.
        </p>
      ) : (
        <ul className="grid gap-2">
          {waiting.map((w) => {
            const spot = spots.get(w.id)
            const m = spot?.wait ?? null
            return (
              <li key={w.id} className="flex items-center justify-between gap-2 rounded-xl border p-3">
                <div>
                  <p className="font-medium">
                    <span className="mr-1.5 text-primary tabular-nums">#{spot?.position}</span>{w.name}
                    <span className="text-muted-foreground"> · party of {w.partySize}</span>
                    {w.online && <span className="ml-1.5 rounded-full bg-primary/15 px-1.5 py-0.5 text-xs text-primary">online</span>}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Waiting {Math.max(0, now - w.addedAt)} min · {waitText(m)}{m !== null && m > 0 ? ` (about ${fmt12(now + m)})` : ''}
                    {w.stay ? ` · stays ${w.stay} min` : ''}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="ghost" onClick={() => actions.leaveWaitlist(w.id)}>Remove</Button>
                  <Button size="sm" disabled={m !== 0} onClick={() => {
                    const r = actions.seatFromWaitlist(w.id, now)
                    if (r.ok) toast.success(`${w.name} seated`)
                    else toast.error(r.error)
                  }}>Seat</Button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
