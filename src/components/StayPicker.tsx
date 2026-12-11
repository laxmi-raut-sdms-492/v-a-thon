import { STAYS, durationFor, stayLabel } from '@/lib/booking'

interface Props {
  party: number
  value: number | undefined
  onChange: (v: number | undefined) => void
}

/** "How long will you stay?" Empty means the usual time for the party size. */
export function StayPicker({ party, value, onChange }: Props) {
  const chip = (on: boolean) =>
    `rounded-lg border px-2.5 py-1.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
      on ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-muted'}`
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">How long will you stay?</legend>
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={value === undefined} onClick={() => onChange(undefined)} className={chip(value === undefined)}>
          Usual · {durationFor(party)} min
        </button>
        {STAYS.filter((m) => m !== durationFor(party)).map((m) => (
          <button key={m} type="button" aria-pressed={value === m} onClick={() => onChange(m)} className={chip(value === m)}>
            {stayLabel(m)}
          </button>
        ))}
      </div>
    </fieldset>
  )
}
