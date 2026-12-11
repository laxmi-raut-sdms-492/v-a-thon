# Feature: Make Room (smart re-packing)

**Problem it solves:** most booking systems say "fully booked" even when guests could be seated if a few
not-yet-arrived bookings were moved to other tables. Hosts do this in their heads, badly, under pressure.

**Idea:** when no table is free for a party, search for the smallest set of table swaps that opens one.

## Rules
- Only bookings that have not arrived (status `booked`) and hold a single table can move.
- Seated parties never move. Guest times never change, only the table.
- A moved booking must land on a table big enough for its party and free for its whole stay.
- Chains up to 2 levels deep (A moves onto B's table, B moves elsewhere). At most 3 moves in total.
- Choose the plan with the fewest moves; tie-break by the smallest target table (keep big tables open).

## Algorithm
1. For each target (single table or combo that fits the party), list the bookings blocking the time window.
2. Try to relocate every blocker (recursive, depth-limited, never onto the target).
3. Keep the plan with the fewest moves.

## Why it is safe
- Plan is recomputed from live state, then re-validated inside the store before anything is saved.
- Everything applies in one state update: all moves and the new booking, or nothing.

## Trade-offs
- Guests are not notified of table changes (out of scope); a real system would message them.
- Greedy + depth limit instead of full optimisation: fast, explainable, good enough for ~12 tables.
