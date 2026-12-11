# Mezban: restaurant reservations and seating

A single-screen tool for a restaurant host: see the whole floor, book guests, seat walk-ins, and never double-book a table.
Built in a 90-minute solo hackathon.

## Problem (my understanding)
Restaurants lose money when bookings live on paper and phone calls: tables sit empty while guests wait, double-bookings happen,
no-shows go unnoticed, and a "fully booked" answer is often wrong. The host needs one live picture of the floor and
help deciding where each party should sit.

## Approach
1. **A 3D room you can look around.** The dining room is drawn in CSS 3D: move the mouse to look around, hover a table for a tooltip, click to zoom the camera to it. A side card shows seats, status and when it is free. "Reserve this table" locks the booking form to that table. Tables glow free / reserved / occupied / cleaning, and a time slider shows the room at any time of the evening.
2. **Smart booking.** Pick party size, date and a time chip. The app suggests the best-fit table (smallest that fits, so big tables stay open), pushes adjacent tables together for big parties, and blocks clashes using dining time (60/90/120 min by party size) plus a 10-minute reset gap.
3. **Make Room (the unique part).** When a time is "fully booked", the app searches for the fewest table swaps among not-yet-arrived bookings that free a table, shows them as "Rohan T6 → T8", and applies them with the new booking in one step. Guest times never change. Details: [docs/make-room.md](docs/make-room.md).
4. **Walk-ins and a fair queue.** Parties are served in the order they joined. Each party's wait counts everyone ahead of them (a table is held in the search for each person in line). One-click seat when it is their turn. Walk-ins only get a table that is free for their whole stay, not one booked in 40 minutes.
5. **Today at a glance.** Covers, seat utilisation, arrivals list, a table-by-time timeline where Make Room swaps glide between rows, waitlist, no-shows, and a busy-times chart (how full the floor is each half hour, busiest and quietest slot).
6. **Guest side.** Guests book themselves at `#/book` (full-screen floor plan, pinch / wheel / drag zoom, only tables that fit their party) and the host sees an "online" tag and a toast. `#/book/3d` is a 3D walk-through of the restaurant. `#/wait` lets a guest join the queue and watch their place and wait time update live.
7. **Stay length.** Anyone booking can say how long they will stay (usual, 1.5, 2 or 3 hours). The table is held for that long, so clash checks and wait estimates use the real stay.

Full reasoning: [docs/understanding.md](docs/understanding.md).

## Trade-offs and assumptions
- Single restaurant, 20 tables, no login, no payments, no real SMS. Out of scope for 90 minutes.
- Data lives in the browser (localStorage) with seeded sample data built around the current time. A real system needs a backend for multiple devices (next step).
- Make Room uses a depth-limited greedy search (max 3 moves), not full optimisation: fast and explainable at this size.
- Guests are not notified when their table changes.

## Run it
```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check and production build
```
Pages (hash routes, so any static host works): `/` host screen, `/#/book` guest booking, `/#/book/3d` 3D walk-through, `/#/wait` guest queue.
Use "Reset demo data" in the header to restore the sample evening.

## Project layout
- `src/lib/booking.ts`: pure logic (best fit, clashes, fair-queue wait, table status, Make Room, busy times)
- `src/lib/store.ts`: state, localStorage, all actions
- `src/lib/seed.ts`: sample data
- `src/components/`: Room3D (floor plan, shared by host and guest), Timeline, BusyChart, BookingForm, Waitlist, TodayList, TableDialog, StatTiles, StayPicker; guest pages GuestBooking, GuestWait, GuestRestaurant3D

## How AI was used
Claude Code was used to plan the scope, write the logic and UI, and test it. I wrote the project rules
(`CLAUDE.md`), chose the feature scope and the "Make Room" idea, and reviewed and tested the results
(logic unit tests plus scripted click-through tests of booking, seating, clearing, no-show, waitlist and mobile).
Prompts are in [PROMPTS.md](PROMPTS.md).

## Next steps
Backend and multi-device sync, SMS/WhatsApp confirmations and table-change notices, no-show risk scoring with safe overbooking,
learning real dining times from completed parties, drag-and-drop table moves.


## Folders

- `frontend/` : the React app (host screen, guest 3D booking). Run: `cd frontend && npm install && npm run dev`.
  It saves data in the browser, so it works on its own.
- `backend/` : a small Node booking API that uses the same booking rules (no double booking, best fit, Make Room preview).
  Run: `cd backend && npm install && npm run dev` (port 4000). Data goes to `backend/data/db.json`.
  Endpoints: `GET /api/tables`, `GET /api/availability`, `GET/POST /api/reservations`, `PATCH /api/reservations/:id`, `POST /api/make-room`, `GET /api/busy`, `POST /api/reset`.
  The app is not connected to it yet. That is the next step.
