import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { StayPicker } from '@/components/StayPicker'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import type { Actions } from '@/lib/store'
import type { Table, TableInfo } from '@/lib/types'
import { fmt12, LATE, toMin } from '@/lib/booking'

interface Props {
  table: Table | null
  info: TableInfo | null
  now: number
  actions: Actions
  onClose: () => void
}

const TITLE = { free: 'Free', reserved: 'Reserved', occupied: 'Occupied', cleaning: 'Cleaning' }

export function TableDialog({ table, info, now, actions, onClose }: Props) {
  const [party, setParty] = useState(2)
  const [stay, setStay] = useState<number | undefined>(undefined)
  const [name, setName] = useState('')

  if (!table || !info) return null
  const r = info.res
  const done = (msg: string) => { toast.success(msg); onClose() }
  const run = (res: { ok: boolean; error?: string }, msg: string) =>
    res.ok ? done(msg) : toast.error(res.error ?? 'Could not do that')
  const late = r && r.status === 'booked' && now - toMin(r.time) >= LATE

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Table {table.id} · {table.seats} seats · {TITLE[info.status]}</DialogTitle>
          <DialogDescription>
            {r
              ? `${r.name}, party of ${r.partySize}, ${fmt12(toMin(r.time))}${r.phone ? ` · ${r.phone}` : ''} · stays ${r.duration} min`
              : info.status === 'cleaning' ? 'Reset the table, then mark it ready.'
              : info.next ? `Next booking ${fmt12(toMin(info.next.time))} (${info.next.name}).` : 'No more bookings today.'}
          </DialogDescription>
        </DialogHeader>

        {info.status === 'free' && (
          <div className="grid gap-3">
            <label className="grid gap-1 text-sm font-medium">
              Walk-in name (optional)
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Walk-in" />
            </label>
            <div className="flex items-center gap-3 text-sm font-medium">
              Party size
              <Button type="button" variant="outline" size="sm" aria-label="Fewer guests"
                onClick={() => setParty((p) => Math.max(1, p - 1))}>−</Button>
              <span className="w-6 text-center text-base tabular-nums">{party}</span>
              <Button type="button" variant="outline" size="sm" aria-label="More guests"
                onClick={() => setParty((p) => Math.min(table.seats, p + 1))}>+</Button>
            </div>
            <StayPicker party={party} value={stay} onChange={setStay} />
          </div>
        )}

        <DialogFooter>
          {info.status === 'free' && (
            <Button onClick={() => run(actions.walkIn([table.id], party, name, now, stay), `Seated at ${table.id}`)}>
              Seat walk-in now
            </Button>
          )}
          {info.status === 'reserved' && r && (
            <>
              {late && (
                <Button variant="destructive" onClick={() => { actions.noShow(r.id); done('Marked no-show, table freed') }}>
                  No-show
                </Button>
              )}
              <Button variant="outline" onClick={() => { actions.cancel(r.id); done('Booking cancelled') }}>
                Cancel booking
              </Button>
              <Button onClick={() => run(actions.seat(r.id, now), `${r.name} seated`)}>Guests arrived, seat</Button>
            </>
          )}
          {info.status === 'occupied' && (
            <Button onClick={() => { actions.clear(table.id, now); done(`${table.id} cleared, being reset`) }}>
              Guests left, clear table
            </Button>
          )}
          {info.status === 'cleaning' && (
            <Button onClick={() => { actions.ready(table.id); done(`${table.id} is ready`) }}>Mark ready</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
