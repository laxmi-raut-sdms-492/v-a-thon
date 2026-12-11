import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Toaster } from '@/components/ui/sonner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { BookingForm } from '@/components/BookingForm'
import { BusyChart } from '@/components/BusyChart'
import { Room3D } from '@/components/Room3D'
import { StatTiles } from '@/components/StatTiles'
import { TableDialog } from '@/components/TableDialog'
import { Timeline, type Preview } from '@/components/Timeline'
import { TodayList } from '@/components/TodayList'
import { Waitlist } from '@/components/Waitlist'
import { useStore } from '@/lib/store'
import { fmt12, nowMin, tableInfo, todayStr, toMin } from '@/lib/booking'

export default function App() {
  const { state, actions } = useStore()
  const [now, setNow] = useState(nowMin)
  const [view, setView] = useState(nowMin)
  const [selected, setSelected] = useState<string | null>(null)
  const [managing, setManaging] = useState<string | null>(null)
  const [pinned, setPinned] = useState<string | null>(null)
  const [tab, setTab] = useState('book')
  const [preview, setPreview] = useState<Preview | null>(null)
  const [flash, setFlash] = useState<string[]>([])
  const [dateLabel] = useState(() => new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }))
  const date = todayStr()

  useEffect(() => {
    const id = setInterval(() => setNow(nowMin()), 30_000)
    return () => clearInterval(id)
  }, [])

  // Tell the host when a guest books from the guest page (it may be open in another tab).
  const seen = useRef(new Set(state.reservations.map((r) => r.id)))
  useEffect(() => {
    for (const r of state.reservations) {
      if (seen.current.has(r.id)) continue
      seen.current.add(r.id)
      if (r.source === 'online')
        toast(`New online booking: ${r.name}, ${r.partySize} guests at ${fmt12(toMin(r.time))}`, {
          description: `Table ${r.tableIds.join(' + ')}`,
        })
    }
  }, [state.reservations])

  const seenWait = useRef(new Set(state.waitlist.map((w) => w.id)))
  useEffect(() => {
    for (const w of state.waitlist) {
      if (seenWait.current.has(w.id)) continue
      seenWait.current.add(w.id)
      if (w.online) toast(`New in the queue: ${w.name}, ${w.partySize} guests`)
    }
  }, [state.waitlist])

  const onBooked = useCallback((ids: string[]) => {
    setFlash(ids)
    setTimeout(() => setFlash([]), 2600)
  }, [])
  const onPreview = useCallback((p: Preview | null) => setPreview(p), [])
  const onUnpin = useCallback(() => setPinned(null), [])
  const reserve = (id: string) => {
    setPinned(id)
    setTab('book')
    toast(`Booking Table ${id}. Pick a time.`)
    document.getElementById('book-panel')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }

  const table = state.tables.find((t) => t.id === managing) ?? null
  const info = table ? tableInfo(table.id, date, now, now, state.reservations, state.cleaning) : null

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b bg-card/80 backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3">
          <h1 className="text-xl font-semibold tracking-tight">
            Mezban<span className="text-primary">.</span>
            <span className="ml-2 hidden text-xs font-normal text-muted-foreground sm:inline">Reservations and seating</span>
          </h1>
          <div className="flex items-center gap-2 text-sm">
            <span className="rounded-full border px-3 py-1 text-muted-foreground">{dateLabel}</span>
            <span className="rounded-full bg-primary/15 px-3 py-1 font-medium text-primary">Dinner service</span>
            <span className="w-20 text-right font-medium tabular-nums">{fmt12(now)}</span>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="#/book" target="_blank" rel="noreferrer"
              className="rounded-md border px-3 py-1.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              Guest booking page
            </a>
            <a
              href="#/wait" target="_blank" rel="noreferrer"
              className="rounded-md border px-3 py-1.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              Guest queue page
            </a>
            <button
              type="button" onClick={() => { actions.reset(); setView(nowMin()) }}
              className="rounded-md border px-3 py-1.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              Reset demo data
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1600px] grid-cols-[minmax(0,1fr)] gap-4 px-4 py-4">
        <Room3D
          tables={state.tables} reservations={state.reservations} cleaning={state.cleaning}
          date={date} view={view} now={now} glowing={preview?.ids ?? []} flash={flash}
          selected={selected} onSelect={setSelected} onManage={setManaging} onReserve={reserve}
          onView={setView}
        />
        <StatTiles state={state} now={now} />
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 xl:grid-cols-[260px_minmax(0,1fr)_340px]">
          <aside className="anim-rise order-3 rounded-2xl border bg-card p-4 shadow-sm xl:order-1" style={{ animationDelay: '150ms' }}>
            <h2 className="mb-3 text-lg font-semibold tracking-tight">Arrivals</h2>
            <TodayList reservations={state.reservations} now={now} actions={actions} onSelect={setSelected} />
          </aside>

          <div className="order-1 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 xl:order-2">
            <Timeline
              tables={state.tables} reservations={state.reservations} date={date}
              now={now} view={view} preview={preview} onView={setView} onPick={setSelected}
            />
            <BusyChart tables={state.tables} reservations={state.reservations} date={date} now={now} />
          </div>

          <section id="book-panel" className="anim-rise order-2 rounded-2xl border bg-card p-4 shadow-sm xl:order-3" style={{ animationDelay: '200ms' }}>
            <Tabs value={tab} onValueChange={(v) => setTab(String(v))}>
              <TabsList className="mb-4 w-full">
                <TabsTrigger value="book">Book</TabsTrigger>
                <TabsTrigger value="waitlist">Waitlist</TabsTrigger>
              </TabsList>
              <TabsContent value="book" className="tab-in">
                <BookingForm state={state} now={now} actions={actions} onPreview={onPreview} onTime={setView} onBooked={onBooked} pinned={pinned} onUnpin={onUnpin} />
              </TabsContent>
              <TabsContent value="waitlist" className="tab-in"><Waitlist state={state} now={now} actions={actions} /></TabsContent>
            </Tabs>
          </section>
        </div>
      </main>

      <TableDialog table={table} info={info} now={now} actions={actions} onClose={() => setManaging(null)} />
      <Toaster theme="dark" position="bottom-right" />
    </div>
  )
}
