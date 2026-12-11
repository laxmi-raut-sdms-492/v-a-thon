import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { ArrowRight, Minus, Plus, Shuffle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { StayPicker } from '@/components/StayPicker'
import type { Actions } from '@/lib/store'
import type { AppState } from '@/lib/types'
import type { Preview } from '@/components/Timeline'
import { durationFor, fmt12, planMakeRoom, slotsFor, suggest, todayStr, toMin } from '@/lib/booking'

interface Props {
  state: AppState
  now: number
  actions: Actions
  onPreview: (p: Preview | null) => void
  onTime: (min: number) => void
  onBooked: (ids: string[]) => void
  pinned: string | null
  onUnpin: () => void
}

export function BookingForm({ state, now, actions, onPreview, onTime, onBooked, pinned, onUnpin }: Props) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [party, setParty] = useState(2)
  const [date, setDate] = useState(todayStr())
  const [time, setTime] = useState('')
  const [touched, setTouched] = useState(false)
  const [stay, setStay] = useState<number | undefined>(undefined)
  const dur = stay ?? durationFor(party)

  // A table picked in the room limits the search to that table only.
  const scope = useMemo(
    () => pinned
      ? { tables: state.tables.filter((t) => t.id === pinned), combos: [] as string[][] }
      : { tables: state.tables, combos: state.combos },
    [pinned, state.tables, state.combos],
  )
  const slots = useMemo(
    () => slotsFor(party, date, scope.tables, scope.combos, state.reservations, now, dur),
    [party, date, scope, state.reservations, now, dur],
  )
  const sug = useMemo(
    () => (time ? suggest(party, date, time, scope.tables, scope.combos, state.reservations, now, dur) : null),
    [party, date, time, scope, state.reservations, now, dur],
  )
  const plan = useMemo(
    () =>
      time && !sug
        ? planMakeRoom(party, date, time, scope.tables, scope.combos, state.reservations, now, dur)
        : null,
    [party, date, time, sug, scope, state.reservations, now, dur],
  )
  const target = sug ?? plan?.target ?? null
  const noSlots = slots.every((s) => !s.ok && !s.room)

  // Drop the chosen time if it stops being available (party size or date changed).
  useEffect(() => {
    const cur = slots.find((s) => s.time === time)
    if (time && !(cur?.ok || cur?.room)) setTime('')
  }, [slots, time])

  useEffect(() => {
    onPreview(
      target && time && date === todayStr()
        ? { ids: target.tableIds, start: toMin(time), dur, moves: plan?.moves ?? [] }
        : null,
    )
  }, [target, time, dur, date, plan, onPreview])
  useEffect(() => () => onPreview(null), [onPreview])

  const nameErr = touched && !name.trim() ? 'Enter a name' : ''
  const phoneErr = touched && phone.replace(/\D/g, '').length < 10 ? 'Enter a 10-digit phone number' : ''

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setTouched(true)
    if (!name.trim() || phone.replace(/\D/g, '').length < 10 || !time || !target) {
      if (!time) toast.error('Pick a time slot')
      return
    }
    const input = { name: name.trim(), phone, partySize: party, date, time, tableIds: target.tableIds, duration: dur }
    const res = plan ? actions.bookWithMoves(input, plan) : actions.addReservation(input)
    if (!res.ok) return void toast.error(res.error)
    toast.success(
      plan
        ? `Room made: moved ${plan.moves.length} booking${plan.moves.length > 1 ? 's' : ''}, booked ${target.tableIds.join(' + ')} for ${name.trim()}`
        : `Booked ${target.tableIds.join(' + ')} for ${name.trim()} at ${fmt12(toMin(time))}`,
    )
    onBooked([...target.tableIds, ...(plan?.moves.flatMap((m) => m.to) ?? [])])
    setName(''); setPhone(''); setTime(''); setTouched(false)
    onUnpin()
  }

  return (
    <form onSubmit={submit} className="grid gap-4" noValidate>
      {pinned && (
        <div className="flex items-center justify-between rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 text-sm text-primary">
          <span>Booking <b>Table {pinned}</b> only</span>
          <button type="button" onClick={onUnpin} className="underline underline-offset-2 hover:text-foreground">Any table</button>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <label className="grid gap-1 text-sm font-medium">
          Guest name
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ananya Iyer" aria-invalid={!!nameErr} />
          {nameErr && <span className="text-xs text-destructive">{nameErr}</span>}
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Phone
          <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98860 23019" inputMode="tel" aria-invalid={!!phoneErr} />
          {phoneErr && <span className="text-xs text-destructive">{phoneErr}</span>}
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-1 text-sm font-medium">
          Party size
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="icon" aria-label="Fewer guests" onClick={() => setParty((p) => Math.max(1, p - 1))}><Minus /></Button>
            <span className="w-8 text-center text-lg tabular-nums" aria-live="polite">{party}</span>
            <Button type="button" variant="outline" size="icon" aria-label="More guests" onClick={() => setParty((p) => Math.min(10, p + 1))}><Plus /></Button>
          </div>
        </div>
        <label className="grid gap-1 text-sm font-medium">
          Date
          <Input type="date" min={todayStr()} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
        </label>
      </div>

      <StayPicker party={party} value={stay} onChange={setStay} />

      <fieldset>
        <legend className="mb-2 text-sm font-medium">
          Time <span className="font-normal text-muted-foreground">· stay about {dur} min</span>
        </legend>
        {noSlots ? (
          <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
            {pinned ? `Table ${pinned} is not free for a party of ${party} on this date. Try another table or day.` : `No tables fit a party of ${party} on this date. Try fewer guests or another day, or join the waitlist.`}
          </p>
        ) : (
          <div className="grid grid-cols-4 gap-2">
            {slots.map((s) => (
              <button
                key={s.time} type="button" disabled={!s.ok && !s.room}
                title={s.room ? 'Full, but I can make room' : undefined}
                aria-pressed={time === s.time}
                onClick={() => { setTime(s.time); if (date === todayStr()) onTime(toMin(s.time)) }}
                className={`whitespace-nowrap rounded-lg border px-1 py-1.5 text-xs tabular-nums transition-all duration-150 active:scale-90 enabled:hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  time === s.time ? 'border-primary bg-primary text-primary-foreground'
                  : s.ok ? 'hover:bg-muted'
                  : s.room ? 'border-dashed border-primary/60 text-primary hover:bg-primary/10'
                  : 'cursor-not-allowed text-muted-foreground/50 line-through'}`}
              >
                {s.room && <Shuffle className="mr-1 inline size-3" aria-hidden />}
                {fmt12(toMin(s.time))}
              </button>
            ))}
          </div>
        )}
      </fieldset>

      <div key={`${target?.tableIds.join()}-${plan ? 'p' : 's'}`} className="tab-in min-h-14 rounded-xl bg-muted p-3 text-sm" aria-live="polite">
        {sug ? (
          <>
            <p className="font-semibold">
              {sug.kind === 'combined' ? `Tables ${sug.tableIds.join(' + ')} pushed together` : `Table ${sug.tableIds[0]}`} · {sug.seats} seats
            </p>
            <p className="text-muted-foreground">
              Best fit{sug.seats > party ? `, ${sug.seats - party} spare seat${sug.seats - party > 1 ? 's' : ''}` : ', a perfect fit'}. Highlighted on the floor plan.
            </p>
          </>
        ) : plan ? (
          <>
            <p className="flex items-center gap-1.5 font-semibold">
              <Shuffle className="size-4" aria-hidden /> Fully booked, but I can make room
            </p>
            <p className="mb-2 text-muted-foreground">
              {plan.moves.length} small swap{plan.moves.length > 1 ? 's' : ''} frees {plan.target.tableIds.join(' + ')}. Guest times stay the same.
            </p>
            <ul className="grid gap-1">
              {plan.moves.map((m) => (
                <li key={m.resId} className="flex flex-wrap items-center gap-1.5 rounded-lg bg-card px-2 py-1.5">
                  <span className="font-medium">{m.name}</span>
                  <span className="text-muted-foreground">({m.partySize}, {fmt12(toMin(m.time))})</span>
                  <span className="rounded bg-muted px-1.5 font-mono text-xs">{m.from.join('+')}</span>
                  <ArrowRight className="size-3.5" aria-hidden />
                  <span className="rounded bg-primary px-1.5 font-mono text-xs text-primary-foreground">{m.to.join('+')}</span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-muted-foreground">Pick a time to see the best table.</p>
        )}
      </div>

      <Button type="submit" size="lg" disabled={!target}>{plan ? 'Make room & book' : 'Confirm booking'}</Button>
    </form>
  )
}
