# Prompts used

Tool: Claude Code (Sonnet 5.5; no Fable). One continuous session.
Problem given at event start: "Design a solution to improve restaurant table reservations and seating management."

These are my actual prompts, in order, copied as typed (typos left in). Short notes say what each one produced.

## 1. Plan and rules

| # | Prompt (as typed) | What it produced |
|---|-------------------|------------------|
| 1 | `Design a solution to improve restaurant table reservations and seating management this is our problem statemnt` | `docs/understanding.md`: scope, assumptions, success criteria |
| 2 | `firstly give me a sytem prompt that ill make overall` | First system prompt |
| 3 | `do oe think make a final system prompt and do it` | `CLAUDE.md`: stack, features, logic rules, UI direction |
| 4 | `start building the booking form and floor plan` | Booking form, floor plan, waitlist, stat tiles |
| 5 | `yes write the booking logic` | `src/lib/booking.ts`: best fit, clash check, combined tables, wait estimate (unit tested) |

## 2. The unique idea

| # | Prompt (as typed) | What it produced |
|---|-------------------|------------------|
| 6 | `see the working logic should be so out off box that it has nt been implemented till now it should be unique` | Chose **Make Room**: re-pack bookings to fit a new party. `docs/make-room.md` |
| 7 | `yes build make room / first take a minute and make a overall plan` | `planMakeRoom` (max 3 moves, depth 2), store action, preview UI, tests |
| 8 | `test` | Scripted click-through: bookings, walk-in, no-show, make room. No page errors |

## 3. UI

| # | Prompt (as typed) | What it produced |
|---|-------------------|------------------|
| 9 | `like see i wanted treding websitethat are interactive` | Moved away from the plain look |
| 10 | `no i dont like the ui part lookfor website and take it from there` | Dark warm host-stand theme, timeline |
| 11 | `i want a intertactive motion effects on ui make it fast ad tell then give me overall vieew of project` | Motion: rise, pop, glow, count-up tiles |
| 12 | (two screenshots of a 3D restaurant site) `look for this ui part i want something like this and it there will be motion and it will intertractive if i get to there the table should be picked and all such things` | CSS 3D room with hover and click-to-pick tables |
| 13 | `make the 3d of it i can give you '.../restaurant-floor-plan-with-outdoor-garden-3d-illustration_730902-8828.avif'` | Room built from the floor-plan picture, 20 tables placed on it |
| 14 | `dont show the green circle show seating entites and for reserved on that able sho that its reservedd` | One dot per seat, "Reserved" tag on taken tables |

## 4. Guest side

| # | Prompt (as typed) | What it produced |
|---|-------------------|------------------|
| 15 | `see gueest page should also have the overall view of hotel` | Room view on the guest page |
| 16 | `firstly show the overall view as hotel and make it more like im vsiting it and going and on it there will be a pop up of please enter guees size then based on guesssize the table will be visible to them` | Walk-in view, guest-size popup, only tables that fit |
| 17 | The long 3D brief (below) | `src/components/three/`: real three.js restaurant |
| 18 | `add a custom timing too How long will you stay? in it` | Stay-length picker; booking holds the table for that long |
| 19 | `see he overall page ui is moving like siso do you underatns waht i meant by it` | Removed the swaying camera, softened the room tilt |

### Prompt 17 (full text)

```
I want to completely upgrade the GUEST BOOKING SIDE of my restaurant reservation application.
Currently, guests see a restaurant floor plan from a top-down perspective with table labels such as T1, T2, T3, TAKEN, etc.
I want to transform this into a premium, immersive, realistic 3D restaurant experience.
IMPORTANT: This is not just a UI redesign. I want genuine interactive 3D functionality.

1. Main experience: Enter the restaurant
- Show a beautiful, realistic 3D restaurant entrance.
- The guest should feel like they are entering an actual restaurant.
- Smooth camera movement from the entrance into the restaurant.
- Show the interior, furniture, tables, chairs, lighting, decorations, windows and surroundings.

2. Interactive 3D restaurant exploration
- Explore using mouse and keyboard. Smooth camera movement, rotation, zooming and navigation.
- Move around and inspect different seating areas.
- Interactive visual feedback when hovering over selectable tables.
- Support full-screen exploration.

3. Actual 3D table selection
When a guest approaches or clicks a table: highlight it, show its number, seating capacity,
availability and the available time slots, with a clear Select Table action.
The guest can rotate the camera around the table. Do not use flat HTML labels over a static image.

4. Full-screen restaurant experience
- Restaurant is the main full-screen experience, minimal booking controls, a clear way to exit,
  and booking information that does not cover the restaurant.
```

## What the AI got wrong and I corrected
- Round tables drew as ovals and a label sat on a table. Found from a screenshot and fixed.
- The page was wider than a phone screen. Fixed after checking at 390 px.
- The first 3D camera focus ended up inside a booth or outside the wall. Fixed with a fixed side, a higher angle and clamping to the room.
- The roof beams blocked the overview. They now hide when the camera is above the ceiling.
- Kept Make Room limited to 3 moves after weighing cost against benefit.

## How I checked the work
- Unit tests of the booking and Make Room logic (16 passing).
- Scripted browser run of the host screen and of the full 3D guest booking.
- `npm run build` after each feature.
