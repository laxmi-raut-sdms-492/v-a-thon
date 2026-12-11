import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { Actions } from '@/lib/store'
import type { Reservation } from '@/lib/types'
import { fmt12, LATE, todayStr, toMin } from '@/lib/booking'

const TONE: Record<Reservation['status'], string> = {
  booked: 'bg-amber-400/15 text-amber-200',
  seated: 'bg-rose-500/20 text-rose-200',
  completed: 'bg-slate-500/20 text-slate-300',
  'no-show': 'bg-red-500/20 text-red-300',
  cancelled: 'bg-slate-500/10 text-slate-400',
}

interface Props { reservations: Reservation[]; now: number; actions: Actions; onSelect?: (tableId: string) => void }

export function TodayList({ reservations, now, actions, onSelect }: Props) {
  const list = reservations
    .filter((r) => r.date === todayStr())
    .sort((a, b) => toMin(a.time) - toMin(b.time))

  if (!list.length)
    return <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">No reservations today yet. Add one in the Book tab.</p>

  return (
    <ul className="grid max-h-[640px] grid-cols-[minmax(0,1fr)] gap-2 overflow-y-auto pr-1">
      {list.map((r) => {
        const late = r.status === 'booked' && now - toMin(r.time) >= LATE
        return (
          <li
            key={r.id}
            onClick={() => onSelect?.(r.tableIds[0])}
            className="grid cursor-pointer gap-2 rounded-xl border p-3 transition-colors hover:border-primary/50 hover:bg-muted"
          >
            <div className="min-w-0">
              <p className="truncate font-medium">
                <span className="tabular-nums">{fmt12(toMin(r.time))}</span> · {r.name}
              </p>
              <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                {r.partySize} guests · {r.tableIds.join('+')}
                <Badge className={TONE[r.status]}>{late ? 'late' : r.status}</Badge>
                {r.source === 'online' && <Badge className="bg-primary/15 text-primary">online</Badge>}
              </p>
            </div>
            {r.status === 'booked' && (
              <div className="flex gap-1.5" onClick={(e) => e.stopPropagation()}>
                {late && <Button size="sm" variant="destructive" onClick={() => { actions.noShow(r.id); toast('Marked no-show') }}>No-show</Button>}
                <Button size="sm" onClick={() => {
                  const res = actions.seat(r.id, now)
                  if (res.ok) toast.success(`${r.name} seated`)
                  else toast.error(res.error)
                }}>Seat</Button>
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
