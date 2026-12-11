import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { Actions } from '@/lib/store'
import type { Reservation } from '@/lib/types'
import { fmt12, LATE, todayStr, toMin } from '@/lib/booking'

const TONE: Record<Reservation['status'], string> = {
  booked: 'bg-amber-100 text-amber-900',
  seated: 'bg-rose-100 text-rose-900',
  completed: 'bg-stone-200 text-stone-700',
  'no-show': 'bg-red-100 text-red-800',
  cancelled: 'bg-stone-100 text-stone-500',
}

interface Props { reservations: Reservation[]; now: number; actions: Actions }

export function TodayList({ reservations, now, actions }: Props) {
  const list = reservations
    .filter((r) => r.date === todayStr())
    .sort((a, b) => toMin(a.time) - toMin(b.time))

  if (!list.length)
    return <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">No reservations today yet. Add one in the Book tab.</p>

  return (
    <ul className="grid max-h-[520px] gap-2 overflow-y-auto pr-1">
      {list.map((r) => {
        const late = r.status === 'booked' && now - toMin(r.time) >= LATE
        return (
          <li key={r.id} className="flex items-center justify-between gap-2 rounded-xl border p-3">
            <div className="min-w-0">
              <p className="truncate font-medium">
                {fmt12(toMin(r.time))} · {r.name}
                <span className="text-muted-foreground"> · {r.partySize} · {r.tableIds.join('+')}</span>
              </p>
              <Badge className={`mt-1 ${TONE[r.status]}`}>{late ? 'late' : r.status}</Badge>
            </div>
            {r.status === 'booked' && (
              <div className="flex shrink-0 gap-1">
                {late && <Button size="sm" variant="destructive" onClick={() => { actions.noShow(r.id); toast('Marked no-show') }}>No-show</Button>}
                <Button size="sm" onClick={() => {
                  const res = actions.seat(r.id, now)
                  res.ok ? toast.success(`${r.name} seated`) : toast.error(res.error)
                }}>Seat</Button>
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
