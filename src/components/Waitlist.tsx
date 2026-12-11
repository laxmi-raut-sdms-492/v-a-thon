import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { Actions } from '@/lib/store'
import type { AppState } from '@/lib/types'
import { estimateWait } from '@/lib/booking'

interface Props { state: AppState; now: number; actions: Actions }

export function Waitlist({ state, now, actions }: Props) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [party, setParty] = useState(2)
  const waiting = state.waitlist.filter((w) => w.status === 'waiting')

  const wait = (p: number) => estimateWait(p, now, state.tables, state.combos, state.reservations)
  const waitText = (m: number | null) => (m === null ? '4h+' : m === 0 ? 'table ready now' : `~${m} min`)

  function add(e: React.FormEvent) {
    e.preventDefault()
    actions.joinWaitlist(name, phone, party, now)
    toast.success(`${name.trim() || 'Guest'} added. Wait ${waitText(wait(party))}`)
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
          <p className="text-sm text-muted-foreground">Estimated wait: <b className="text-foreground">{waitText(wait(party))}</b></p>
        </div>
        <Button type="submit" variant="outline">Add to waitlist</Button>
      </form>

      {waiting.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          No one waiting. Walk-ins who can't be seated will show here.
        </p>
      ) : (
        <ul className="grid gap-2">
          {waiting.map((w) => {
            const m = wait(w.partySize)
            return (
              <li key={w.id} className="flex items-center justify-between gap-2 rounded-xl border p-3">
                <div>
                  <p className="font-medium">{w.name} <span className="text-muted-foreground">· party of {w.partySize}</span></p>
                  <p className="text-xs text-muted-foreground">Waiting {Math.max(0, now - w.addedAt)} min · {waitText(m)}</p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="ghost" onClick={() => actions.leaveWaitlist(w.id)}>Remove</Button>
                  <Button size="sm" disabled={m !== 0} onClick={() => {
                    const r = actions.seatFromWaitlist(w.id, now)
                    r.ok ? toast.success(`${w.name} seated`) : toast.error(r.error)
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
