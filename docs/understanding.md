# Problem understanding

**Problem:** Design a solution to improve restaurant table reservations and seating management.

**In my words:** Restaurants lose money and goodwill when bookings are on paper/phone, tables sit empty while guests wait, double-bookings happen, and no-shows go unplanned. The host needs one live view of the floor and a smart way to assign tables.

**Users:**
- Host / manager (main user): books, seats, clears tables, manages walk-ins.
- Guest: books a table (simulated through the same booking form).

**In scope (MVP):**
1. Live floor plan, tables colour-coded: free / reserved / occupied / cleaning. Click to seat or clear.
2. Reservation form (name, phone, party size, date, time) with automatic best-fit table suggestion and clash prevention.
3. Walk-in waitlist with estimated wait time.
4. Today dashboard: covers, table utilisation, upcoming arrivals, no-shows.

**Smart part (my approach):** best-fit seating (smallest table that fits, so big tables stay free), time-slot overlap check using estimated dining duration by party size, and combining adjacent tables for large parties.

**Out of scope (and why):** payments, login, real SMS/email, multi-branch. Not needed to prove the idea in 90 minutes.

**Assumptions:** one restaurant, ~12 tables; dining time 2 guests=60m, 4=90m, 6+=120m; 30-minute slots; data saved in the browser (localStorage) with seeded sample data.

**Success criteria:**
1. No double-booking is possible.
2. A host can book and seat a party in under 30 seconds.
3. The floor view shows the right status at any time.

**Options considered:**
| Option | Pros | Cons | Chosen |
|---|---|---|---|
| Frontend only + localStorage | fast, zero setup risk | single device | Yes |
| Backend + database | multi-device | slower, more to break | No (next step) |

**Biggest risk:** time. Mitigation: build the working booking + floor view first, then add waitlist and dashboard.
