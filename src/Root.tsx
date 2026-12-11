import { lazy, Suspense, useEffect, useState } from 'react'
import App from './App'
import { GuestBooking } from '@/components/GuestBooking'

// The 3D page pulls in three.js, so it only loads when a guest opens it.
const Guest3D = lazy(() => import('@/components/GuestRestaurant3D'))

type Route = 'host' | 'classic' | '3d'
const route = (): Route => {
  const h = window.location.hash
  if (h.startsWith('#/book/classic')) return 'classic'
  return h.startsWith('#/book') ? '3d' : 'host'
}

/** Host screen by default; guests get the 3D restaurant at #/book, a plain form at #/book/classic. */
export default function Root() {
  const [r, setR] = useState<Route>(route)
  useEffect(() => {
    const onHash = () => setR(route())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  if (r === 'classic') return <GuestBooking />
  if (r === '3d') {
    return (
      <Suspense fallback={<div className="grid min-h-screen place-items-center text-muted-foreground">Opening the restaurant…</div>}>
        <Guest3D />
      </Suspense>
    )
  }
  return <App />
}
