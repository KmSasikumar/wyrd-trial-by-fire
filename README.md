# All work, triaged — my Trial by Fire

**K. Sasikumar Yadav** · Frontend Developer Intern assignment, Wyrd Media Labs

**Live:** https://kmsasikumar.github.io/wyrd-trial-by-fire/
**Repo:** https://github.com/KmSasikumar/wyrd-trial-by-fire
**Run locally:** `python3 -m http.server 8000` in this folder, then open http://localhost:8000

## My 3 questions at 10 am

1. **What is on fire?** — overdue or blocked work that needs a human first.
2. **What must ship today?** — due today/tomorrow, plus what waits in client review.
3. **Where is the load concentrated?** — which client carries the most open work,
   so I spot the next fire before it starts.

My fuller thinking, written before I touched pixels, is in [NOTES.md](NOTES.md).
The screen answers all three in the strip at the top — **13 on fire, 11 to ship,
41 open** — and clicking any answer filters the list to exactly that slice.

## What I removed, grouped and moved — and why

**Removed**
- The flat 9-column table. Every row had the same weight, so a job 4 days
  overdue looked identical to one due next week. That was the whole problem.
- Nothing else. Every field — id, title, client, brand, type, status,
  priority, owners, due date — is still on every row. Owners now show names
  and roles on hover instead of bare initials.

**Grouped**
- By urgency, in the order I would act: 🔥 On fire (overdue/blocked) →
  📅 Due today & tomorrow → 👀 Waiting on client → ▶ In motion → ✓ Done.
  Within a group: priority first, then due date.
- Client review gets its own group because the action is different —
  chasing, not building. Mixing it into "in progress" hides it.
- Done work (9 jobs) is grouped and collapsed behind a click. It is
  information I might need, but it was taking the same space as the fires.

**Moved**
- The answers moved to the top as three big numbers, because a person at
  10 am should not have to count rows to know how bad the morning is.
- Due dates moved from raw `2026-11-17` to relative language — "3d overdue",
  "due today" — because urgency is relative to today, and the raw date is
  still there on hover.
- Priority moved from a text cell to a coloured edge on the row, so the
  urgent work is visible in peripheral vision while scrolling.
- Client filtering moved from sidebar links alone to chips with live open
  counts (the sidebar links still work and set the same filter).

## The requirements, checked

- **Laptop + phone:** responsive layout, verified at 1280px and 390px.
- **Light + dark:** toggle in the sidebar, respects system preference first,
  remembers your choice.
- **Real data, working filters:** client chips, status, owner and search all
  filter the actual `data/` JSON. Answer-strip numbers always reflect the
  full dataset so they stay true while you explore.
- **Three states:** Normal / Empty / 5× load switcher in the toolbar. Empty
  shows a designed zero state (also what you get when filters match nothing).
  5× clones the real data to 250 rows; per-group caps with "show all" keep it
  fast instead of rendering 250 cards at once.
- **No fields added** to the data. I derived urgency from `due` vs `today`
  and `status`, which is all the design needed.

## How I used AI tools

As invited, honestly: I used an AI assistant (Muse) as a pair throughout —
to pressure-test my three questions against the data (it caught that my
answer-strip sub-counts did not add up, and that three clients tie for
heaviest load), to generate a design direction in Google Stitch that I
compared against the starter's warm-paper identity, and to write and
screenshot-verify the implementation across desktop, phone, light and dark.
The questions, the grouping logic, and every keep/cut decision are mine;
the commit history shows the order I made them in.
