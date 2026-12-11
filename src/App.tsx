import { useCallback, useEffect, useState } from 'react'
import { Toaster } from '@/components/ui/sonner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { BookingForm } from '@/components/BookingForm'
import { FloorPlan } from '@/components/FloorPlan'
import { StatTiles } from '@/components/StatTiles'
import { TableDialog } from '@/components/TableDialog'
import { TodayList } from '@/components/TodayList'
import { Waitlist } from '@/components/Waitlist'
import { useStore } from '@/lib/store'
import { nowMin, tableInfo, todayStr } from '@/lib/booking'

export default function App() {
  const { state, actions } = useStore()
  const [now, setNow] = useState(nowMin)
  const [view, setView] = useState(nowMin)
  const [picked, setPicked] = useState<string | null>(null)
  const [highlight, setHighlight] = useState<string[]>([])
  const [flash, setFlash] = useState<string[]>([])
  const date = todayStr()

  useEffect(() => {
    const id = setInterval(() => setNow(nowMin()), 30_000)
    return () => clearInterval(id)
  }, [])

  const onBooked = useCallback((ids: string[]) => {
    setFlash(ids)
    setTimeout(() => setFlash([]), 2600)
  }, [])
  const onSuggest = useCallback((ids: string[]) => setHighlight(ids), [])
  const table = state.tables.find((t) => t.id === picked) ?? null
  const info = table ? tableInfo(table.id, date, now, now, state.reservations, state.cleaning) : null

  return (
    <div className="min-h-screen">
      <header className="border-b bg-card/70 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <div>
            <h1 className="font-heading text-2xl font-semibold tracking-tight">
              Mezban<span className="text-[var(--clay)]">.</span>
            </h1>
            <p className="text-xs text-muted-foreground">Reservations and seating</p>
          </div>
          <button
            type="button" onClick={() => { actions.reset(); setView(nowMin()) }}
            className="rounded-md border px-3 py-1.5 text-sm hover:bg-muted"
          >
            Reset demo data
          </button>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-4 px-4 py-5">
        <StatTiles state={state} now={now} />
        <div className="grid items-start gap-4 lg:grid-cols-[1.45fr_1fr]">
          <FloorPlan
            tables={state.tables} reservations={state.reservations} cleaning={state.cleaning}
            date={date} view={view} now={now} highlight={highlight} flash={flash}
            onView={setView} onPick={setPicked}
          />
          <section className="anim-rise rounded-2xl border bg-card p-4 shadow-sm" style={{ animationDelay: '200ms' }}>
            <Tabs defaultValue="book">
              <TabsList className="mb-4 w-full">
                <TabsTrigger value="book">Book</TabsTrigger>
                <TabsTrigger value="waitlist">Waitlist</TabsTrigger>
                <TabsTrigger value="today">Today</TabsTrigger>
              </TabsList>
              <TabsContent value="book" className="tab-in">
                <BookingForm state={state} now={now} actions={actions} onSuggest={onSuggest} onTime={setView} onBooked={onBooked} />
              </TabsContent>
              <TabsContent value="waitlist" className="tab-in"><Waitlist state={state} now={now} actions={actions} /></TabsContent>
              <TabsContent value="today" className="tab-in"><TodayList reservations={state.reservations} now={now} actions={actions} /></TabsContent>
            </Tabs>
          </section>
        </div>
      </main>

      <TableDialog table={table} info={info} now={now} actions={actions} onClose={() => setPicked(null)} />
      <Toaster position="bottom-right" />
    </div>
  )
}
