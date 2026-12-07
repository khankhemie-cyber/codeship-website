# Ship It! Arcade ledger

Every game in the Ship It! Arcade (`/ship-it/`), the program and semester it
teaches, and when it was added. The weekly arcade job reads this first so it
never repeats a game or a concept angle, and so new games rotate fairly across
programs (Explorers, Builders, Developers, Engineers) and semesters (1–4).

Rules that every game follows (see `src/components/games/level-lock.tsx`):

- Levels 1–5 are free. Levels 6+ unlock with the program's class password and
  their data lives only on the server (`src/lib/games/paid/<game>.ts`, served by
  `src/app/api/arcade/levels/route.ts`).
- Student code runs only in a Web Worker with a step cap and a timeout
  (`src/lib/games/sandbox.ts`, or the game's own runner).
- Children's pages: no analytics, ads, accounts or network calls besides the
  class-password check. Progress stays in localStorage.
- Level tests: `npm run test:arcade` (new games) plus the older per-game suites.

## Games

| Slug | Title | Program | Semester | Play type | Concepts | Levels (free) | Added |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `rover-rescue` | Rover Rescue | Developers (Gr 4–5, also played by 6–8) | 1 | Grid puzzle, typed JS | Sequencing, loops, functions, if, while, variables, debugging | 10 (5) | before ledger |
| `bot-trainer` | Bot Trainer | Engineers (Gr 6–8) | 2 | Python warm-ups + AI training | Python basics, training data, AI bias, if/elif/else | 3 + 3 + 8 (rules: 5) | before ledger |
| `app-studio` | App Studio | Developers (Gr 4–8) | 1 | App builder | Events, variables, lists, input, conditions | 7 missions (all free) | before ledger |
| `prompt-pilot` | Prompt Pilot | Builders + Developers (ages 7–10) | AI strand | Chat with an AI copilot | Clear prompts, sources, fact-checking AI | 10 (5) | before ledger |
| `bus-buddies` | Bus Buddies Road Trip | Explorers (ages 4–6) | 1 | Picture blocks, no reading | Sequencing, debugging, waiting, loops | 20 (10) | before ledger |
| `port-codeship` | Port CODEship | Developers/Engineers (Gr 4–8) | mixed | 3D open world, Python or JS | Loops, functions, dictionaries, while, if/elif | 6 areas (0) | before ledger |
| `focus-lab` | Focus Lab | Developers (Gr 4–5) | 1 | Gadget builder (live buttons) | Variables, functions, events, parameters, return values, debugging | 10 (5) | 2026-12-07 |
| `snack-detective` | Snack Detective | Developers (Gr 4–5) | 2 | Rules + test cases, hidden "mystery" cases | if, if/else, else if, &&, \|\|, helper functions, nested ifs, debugging order | 10 (5) | 2026-12-07 |
| `fact-or-fake-feed` | Fact or Fake Feed | Developers (Gr 4–5) | 3 | Feed scanner + human judgement | Array indexes, for loops, string checks, includes(), counting, nested loops, off-by-one, media literacy | 10 (5) | 2026-12-07 |
| `budget-quest` | Budget Quest | Developers (Gr 4–5) | 4 | Week-by-week money simulation | for/while loops, if, %, needs vs wants, saving goals, price comparison, debugging overdrafts | 10 (5) | 2026-12-07 |
| `style-station` | Style Station | Builders (Gr 2–3) | 2 | Match-the-plan CSS builder (tap to code) | color, background-color, font-size, text-align, ul/li lists, border, list-style-type, padding, debugging CSS | 10 (5) | 2026-12-07 |

## Coverage (program × semester)

Count of games whose main focus is that semester. Pick the emptiest cells next.

| Program | S1 | S2 | S3 | S4 |
| --- | --- | --- | --- | --- |
| Explorers (K–Gr 1, picture/blocks, pre-readers) | 1 (Bus Buddies) | 0 | 0 | 0 |
| Builders (Gr 2–3, HTML & CSS) | 0 | 1 (Style Station) | 0 | 0 |
| Developers (Gr 4–5, JavaScript) | 3 (Rover, App Studio, Focus Lab) | 1 (Snack Detective) | 1 (Fact or Fake Feed) | 1 (Budget Quest) |
| Engineers (Gr 6–8, Python + AI + cyber) | 0 | 1 (Bot Trainer) | 0 | 0 |

Cross-program: Prompt Pilot (AI literacy, Builders + Developers), Port CODEship
(open world, Developers + Engineers).

Suggested next run: Explorers S2/S3/S4 (kindness online, if-then sorting,
neighbourhood map — picture based), Builders S1/S3/S4 (tags & structure,
links, persuasive pages), Engineers S1/S3/S4 (password strength logic,
responsible chatbots, data analysis).
