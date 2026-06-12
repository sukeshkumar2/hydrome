# How Hydrome Was Built — Technical Overview

A step-by-step technical account of how this app is architected and how it was
assembled. This is the "what the codebase is and why" companion to
`BUILD_AND_RUN_FLOW.md` (which explains the build/run mechanics) and
`deploying_app_locally.txt` (which explains getting it onto a phone).

> Hydrome is a gamified water-intake tracker: you log drinks, an avatar fills
> with water as you hydrate and turns murky when you drink badly, and you earn
> achievements. All data is local to the device.

---

## 1. Foundations & tech choices

| Concern | Choice | Why |
|---|---|---|
| Framework | React Native + **Expo SDK 56** (TypeScript) | Cross-platform, managed native modules, OTA-capable |
| Navigation | **Expo Router** (file-based) | Each file in `app/` is a screen/route; no manual nav config |
| State | **Zustand** | Tiny, hook-based global store; no boilerplate |
| Persistence | **Expo SQLite** (async) | Relational local DB; survives restarts; fully offline |
| Graphics | **React Native Skia** | GPU-drawn avatar + custom charts |
| Animation | **Reanimated 4** (+ `react-native-worklets`) | 60fps UI-thread animations (avatar waves, transitions) |
| Styling | **NativeWind 4 / Tailwind 3** + a theme token file | Utility classes + a single source of truth for design |
| Platform APIs | Expo Notifications, Haptics, Background Fetch / Task Manager | Local reminders, tactile feedback, off-app decay |

The app is **dark-mode-first** and offline-first: there is no backend. Everything
the user sees is computed from local SQLite + in-memory state.

---

## 2. The architecture in layers

Data and control flow through five clear layers. Higher layers depend on lower
ones, never the reverse:

```
┌─────────────────────────────────────────────────────────┐
│ UI / Screens          app/*.tsx   (Expo Router routes)   │  what you see
├─────────────────────────────────────────────────────────┤
│ Components            components/*.tsx (Avatar, Gulp...)  │  reusable views
├─────────────────────────────────────────────────────────┤
│ State (store)         store/useHydroStore.ts (Zustand)    │  live "today" view
├─────────────────────────────────────────────────────────┤
│ Domain logic          utils/*.ts (pure functions)        │  rules & math
├─────────────────────────────────────────────────────────┤
│ Persistence           db/database.ts (SQLite)            │  source of truth
└─────────────────────────────────────────────────────────┘
            ▲ constants/*  (theme, drinks, achievements) feed every layer
```

- **`constants/`** holds declarative data that defines the product: the design
  tokens (`theme.ts`), the drink catalog (`drinks.ts`), and the badge
  definitions (`achievements.ts`). These are imported everywhere and changing
  them changes behavior without touching logic.
- **`utils/`** is pure, testable logic with no UI: hydration/pollution math,
  unit conversion, achievement predicates, notification scheduling, background
  tasks.
- **`store/`** is the single in-memory hub the UI subscribes to. It reads/writes
  the DB and exposes selectors + actions.
- **`db/`** is the durable source of truth on the device.

---

## 3. The data model (SQLite — `db/database.ts`)

Four tables, all on-device:

- **`user`** — single row (id=1). Settings/profile: `wake_time`, `sleep_time`,
  `daily_goal_ml`, `gulp_size_ml`, `units` ("ml"|"oz"). Created at onboarding.
- **`drink_logs`** — one row per logged drink (what, how much, when).
- **`daily_stats`** — per-calendar-day rollup (total ml, goal, goal_hit,
  pollution carried) so history/stats don't recompute from raw logs each time.
- **`achievements`** — which badges have been unlocked.

The DB is opened once (`SQLite.openDatabaseAsync`) and all reads/writes go
through query functions in this file. Schema is created with
`CREATE TABLE IF NOT EXISTS` on first launch.

---

## 4. State flow — what happens when you log water

This is the core loop the whole app revolves around:

```
User taps Gulp / Quick Add / logs a drink
        │
        ▼
store action (useHydroStore)
        │  1. write a row to drink_logs (db)
        │  2. update daily_stats (db)
        │  3. recompute the live "today" view in memory
        │  4. evaluateAndUnlock() → check achievement predicates
        │  5. push any unlocks to celebrationQueue
        ▼
Zustand notifies subscribers
        │
        ▼
Screens & Avatar re-render from derived state
        │
        ▼
utils/calculations.ts derives avatar visuals
   (hydrationState, pollutionState, particleCount …)
        ▼
Avatar (Skia + Reanimated) animates the new fill / particles
```

The key idea: **components never compute rules themselves.** They read the
store and call helpers in `utils/`. This keeps the avatar, stats, and
achievements all consistent because they derive from the same numbers.

---

## 5. Subsystem deep-dives

### Avatar (`components/Avatar.tsx`)
A Skia human silhouette that fills feet→head with water as a % of the daily
goal. Bad drinks inject drifting dark particles; pollution carries to the next
day. Reanimated shared values drive a continuous wave phase + the fill
transition. Visual state is bucketed by helpers in `utils/calculations.ts`
(e.g. 0–25% empty/cracked, 76–99% nearly full + edge glow, 100% celebration).

### Drinks & hydration math (`constants/drinks.ts` + `utils/calculations.ts`)
Every drink has a category (`good`/`neutral`/`bad`), a hydration factor, a
pollution %, a "clears in N days" lifespan, sizes, and a tint. Logging a drink
contributes `volume × hydration factor` toward the goal. Bad drinks also add
pollution.

### Pollution & recovery (`utils/calculations.ts`)
Pollution is the "shame" mechanic. Hitting the daily goal removes −10% pollution
the next day; missing it leaves it; bad drinks compound; each unit has a max
lifespan. Carry-over is applied both on every app open AND via the background
task, so decay stays correct even if the app isn't opened.

### Achievements (`constants/achievements.ts` + `utils/achievements.ts`)
8 badges. Unlock predicates are pure functions evaluated after every store
change (`evaluateAndUnlock`); new unlocks surface through `celebrationQueue`.
Includes one "shame" badge (Danger Zone, 5+ bad drinks/day).

### Units (`utils/units.ts`)
**All volumes are stored in ml.** Conversion to/from oz happens only at the
display edge and in the custom-amount input, so the data model stays single-unit
and unambiguous.

### Notifications (`utils/notifications.ts`)
Schedules local notifications across the wake/sleep window: morning kickoff
(wake+5m), noon streak nudge, night summary (sleep−1h), plus immediate goal-hit
and pollution alerts. (These need a dev build — Expo Go can't run them.)

### Background decay (`utils/backgroundTasks.ts`)
Uses Expo Background Fetch / Task Manager to apply pollution carry-over while the
app is closed. The OS controls cadence (`minimumInterval` is only a hint), which
is why carry-over is ALSO applied on every app open as a safety net.

---

## 6. How it was assembled (build order, Phases 1–4)

The app was built in four phases (full history is in `CHANGELOG.md`):

1. **Phase 1 — skeleton + core loop.** Onboarding screen, Home, the Avatar, the
   Gulp button, Quick Add, and the Zustand store. Established the
   store→db→derived-state pattern everything else plugs into.
2. **Phase 2 — the "bad" side.** Bad-drink logging, the pollution system, and
   local notifications.
3. **Phase 3 — insight + reward.** Stats screen with custom charts and the
   achievements system.
4. **Phase 4 — polish + store prep.** Time pickers, ml/oz toggle, celebration
   overlays, the cracked-lines avatar state, and App Store configuration
   (`app.json`, `eas.json`, `STORE_LISTING.md`).

Each phase kept the verification gate green: `tsc --noEmit` clean, `expo-doctor`
21/21, and `npx expo export` bundling both platforms.

---

## 7. Conventions that keep the codebase coherent

- **`constants/theme.ts` is the only place colors/spacing/fonts are defined.**
  Use tokens, never literals. Surfaces use `GlassCard`; shadows use the `glow()`
  helper (glowing blue, never grey).
- **`@/*` path alias** maps to the repo root for clean imports.
- **Domain rules live in `utils/`, not components.** UI reads the store and
  calls helpers.
- **New packages:** `npx expo install <pkg>` then `npm install --legacy-peer-deps`
  (SDK 56 has a react/react-dom peer skew that otherwise trips ERESOLVE).
- **Reanimated 4** uses the `react-native-worklets/plugin` babel plugin.
- **Native-module utils** wrap calls in try/catch and no-op on web.

For how this source actually becomes a running app on a device, see
`BUILD_AND_RUN_FLOW.md`.
