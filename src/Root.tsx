import { lazy, Suspense, useEffect, useState } from 'react'
import App from './App'
import { GuestBooking } from '@/components/GuestBooking'
import { GuestWait } from '@/components/GuestWait'

// The 3D page pulls in three.js, so it only loads when a guest opens it.
const Guest3D = lazy(() => import('@/components/GuestRestaurant3D'))

type Route = 'host' | 'classic' | '3d' | 'wait'
const route = (): Route => {
  const h = window.location.hash
  if (h.startsWith('#/wait')) return 'wait'
  if (h.startsWith('#/book/3d')) return '3d'
  return h.startsWith('#/book') ? 'classic' : 'host'
}

/** Host screen by default; guests get the floor-plan view at #/book, the 3D walk-through at #/book/3d. */
export default function Root() {
  const [r, setR] = useState<Route>(route)
  useEffect(() => {
    const onHash = () => setR(route())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  if (r === 'classic') return <GuestBooking />
  if (r === 'wait') return <GuestWait />
  if (r === '3d') {
    return (
      <Suspense fallback={<div className="grid min-h-screen place-items-center text-muted-foreground">Opening the restaurant…</div>}>
        <Guest3D />
      </Suspense>
    )
  }
  return <App />
}
