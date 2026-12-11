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
4. **Walk-ins.** Waitlist with an estimated wait computed from real bookings. One-click seat when a table opens. Walk-ins only get a table that is free for their whole stay, not one booked in 40 minutes.
5. **Today at a glance.** Covers, seat utilisation, arrivals list, a table-by-time timeline where Make Room swaps glide between rows, waitlist, no-shows.

Full reasoning: [docs/understanding.md](docs/understanding.md).

## Trade-offs and assumptions
- Single restaurant, 12 tables, no login, no payments, no real SMS. Out of scope for 90 minutes.
- Data lives in the browser (localStorage) with seeded sample data built around the current time. A real system needs a backend for multiple devices (next step).
- Make Room uses a depth-limited greedy search (max 3 moves), not full optimisation: fast and explainable at this size.
- Guests are not notified when their table changes.

## Run it
```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check and production build
```
Use "Reset demo data" in the header to restore the sample evening.

## Project layout
- `src/lib/booking.ts`: pure logic (best fit, clashes, wait estimate, table status, Make Room)
- `src/lib/store.ts`: state, localStorage, all actions
- `src/lib/seed.ts`: sample data
- `src/components/`: Room3D, Timeline, BookingForm, Waitlist, TodayList, TableDialog, StatTiles

## How AI was used
Claude Code was used to plan the scope, write the logic and UI, and test it. I wrote the project rules
(`CLAUDE.md`), chose the feature scope and the "Make Room" idea, and reviewed and tested the results
(logic unit tests plus scripted click-through tests of booking, seating, clearing, no-show, waitlist and mobile).
Prompts are in [PROMPTS.md](PROMPTS.md).

## Next steps
Backend and multi-device sync, SMS/WhatsApp confirmations and table-change notices, no-show risk scoring with safe overbooking,
learning real dining times from completed parties, drag-and-drop table moves.
