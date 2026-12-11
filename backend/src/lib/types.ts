export type ResStatus = 'booked' | 'seated' | 'completed' | 'no-show' | 'cancelled'
export type TableStatus = 'free' | 'reserved' | 'occupied' | 'cleaning'

export interface Table {
  id: string
  seats: number
  zone: string
  /** box on the room picture, in percent of its width and height */
  x: number
  y: number
  w: number
  h: number
  shape: 'round' | 'rect'
}

export interface Reservation {
  id: string
  name: string
  phone: string
  partySize: number
  date: string // YYYY-MM-DD
  time: string // HH:MM
  duration: number // minutes
  tableIds: string[]
  status: ResStatus
  source: 'booking' | 'walk-in' | 'online'
}

export interface WaitEntry {
  id: string
  name: string
  phone: string
  partySize: number
  addedAt: number // minutes since midnight
  status: 'waiting' | 'seated' | 'left'
  /** how long the party says they will stay, in minutes (usual time for their size if empty) */
  stay?: number
  /** joined from the guest queue page */
  online?: boolean
}

export interface AppState {
  tables: Table[]
  /** groups of adjacent tables that can be pushed together for big parties */
  combos: string[][]
  reservations: Reservation[]
  waitlist: WaitEntry[]
  cleaning: string[]
}

export interface Suggestion {
  tableIds: string[]
  seats: number
  kind: 'single' | 'combined'
}

export interface TableInfo {
  status: TableStatus
  res?: Reservation
  next?: Reservation
}
