# Prompts used

Tool: Claude Code (Sonnet 5.5; no Fable). Problem given at event start: "Design a solution to improve restaurant table reservations and seating management."

| # | Goal | Prompt (summary of what I asked) | Outcome |
|---|------|----------------------------------|---------|
| 1 | Understand | Pasted the problem statement; asked for a plan in the playbook order | `docs/understanding.md`: scope, assumptions, success criteria |
| 2 | Setup | Scaffold React + Tailwind + shadcn using the setup I had tested earlier | App skeleton that builds |
| 3 | Rules | "Give me a system prompt that I'll use overall", then "make a final system prompt and do it" | `CLAUDE.md` with stack, features, logic rules, UI direction |
| 4 | Core build | "Start building the booking form and floor plan" | `booking.ts` logic (tested), floor plan, booking form, waitlist, dashboard |
| 5 | Unique idea | "The working logic should be so out of the box that it has not been implemented till now" | Chose Make Room re-packing; `docs/make-room.md` |
| 6 | Build + test | "Build make room, first make an overall plan" | `planMakeRoom`, store action, UI; unit tests |
| 7 | Verify | "Test" | Scripted click-through of dialog actions, waitlist, mobile; no page errors |

## What AI got wrong / I corrected
- Round tables rendered as ovals and a label overlapped a table; found from a screenshot and fixed.
- Chose to keep Make Room depth-limited after reasoning about cost vs. benefit.
| 8 | UI | Shared a restaurant-site reference (3D room with hotspots) and asked for the same feel with motion and pick-a-table | Dark warm theme, CSS 3D room (Room3D), pinned-table booking, timeline |
| 9 | Guest 3D | Asked for a real 3D guest experience: walk in from the street, explore with mouse and keyboard, pick a table in 3D, full screen | three.js scene (src/components/three), camera rig with intro flight, WASD, fly-to, table panel with time slots, classic form kept as fallback |
