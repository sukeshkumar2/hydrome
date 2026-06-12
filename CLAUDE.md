# Hydrome — Water Intake Tracker

> Placeholder name. A premium, gamified water-tracking mobile app with a
> reactive avatar that hydrates or pollutes based on what you drink.
> **Theme:** water — deep navy, blue, aqua, white. **Dark mode first.**

Session-by-session history lives in **`CHANGELOG.md`** (not here). This file is
the durable spec + conventions and a short status pointer. Keep it lean.

---

## Current status & next up

| Phase | Scope | Status |
|---|---|---|
| 1 | Onboarding + Home + Avatar + Gulp + Quick Add + Zustand | ✅ |
| 2 | Bad-drink logging + Pollution + Notifications | ✅ |
| 3 | Stats + Charts + Achievements | ✅ |
| 4 | Polish (time pickers ✅, ml/oz ✅, celebrations ✅, cracked-lines avatar ✅) + App Store prep ✅ | ✅ |

**Engineering scope is complete and the app runs on a physical device.** Verified
on an iPhone 15 Pro via a local dev build (see "Running on a device" below). Store
config is in place: `app.json` has iOS bundle id / Android package
(`com.hydrome.app`), permissions, and export-compliance flag; `eas.json` has
dev/preview/production profiles (+ `development-device`); `STORE_LISTING.md` holds
the listing copy, privacy/data-safety answers, and build/submit steps.

**Next up: App Store deployment.** Remaining work is mostly account-side (see
`STORE_LISTING.md`): confirm the placeholder app name + bundle id, capture device
screenshots, host the privacy-policy text and add its URL, fill `eas.json` submit
placeholders, then `eas build` / `eas submit`. A **paid Apple Developer account**
is required for TestFlight / App Store — the on-device dev build uses a free
personal team, which can't do remote push or store distribution.

**Verification gate (run every change):** `tsc --noEmit` clean · `expo-doctor`
21/21 · `npx expo export --platform ios --platform android` bundles both. On-device
runtime is now exercised on a real iPhone (dev build + tunnel); no iOS simulator
in this env.

---

## Tech stack

React Native + Expo SDK 56 (TypeScript) · Expo Router (file-based) · Zustand ·
Expo SQLite · React Native Skia (avatar + charts) · **Reanimated 4** (+
`react-native-worklets`) · NativeWind 4 / Tailwind 3 · Expo Notifications ·
Expo Haptics · Expo Background Fetch / Task Manager · `@react-native-community/
datetimepicker` · Inter font.

Installed but **currently unused** (deliberate — see CHANGELOG rationale): charts
are custom View+Skia, not `victory-native`; celebrations are Reanimated, not
`lottie-react-native`. Both remain available if richer versions are wanted.

---

## Design system — `constants/theme.ts` is the source of truth

| Token | Hex | Use |
|---|---|---|
| `primary` | `#0077B6` | Deep Ocean Blue — buttons, primary |
| `secondary` | `#00B4D8` | Sky Blue — accents, active states |
| `accent` | `#90E0EF` | Aqua Glow — highlights, glows |
| `background` | `#03045E` | Deep Dark Navy — app background |
| `surface` / `surfaceAlt` | `#0A1170` / `#111A85` | Frosted cards / elevated |
| `text` | `#CAF0F8` | Pure White — text |
| `muted` | `#7A8CC4` | Dimmed text |
| `pollution` | `#1A1A2E` | Murky water / empty track |
| `danger` / `success` | `#FF5C7A` / `#3DF5C3` | Shame & warnings / goal glow |

**Style language:** dark-mode-first, frosted glass cards (`GlassCard` / expo-blur),
glowing blue buttons (`glow()` helper — never grey shadows), ambient
`WaveBackground`, fluid wave-like screen transitions, Inter font. Theme also
exports `spacing`, `radius`, `fonts`, `fontSizes` — use these tokens, not literals.

---

## Avatar system (`components/Avatar.tsx`)

Skia human silhouette fills feet→head with water as the user hydrates; bad drinks
add drifting dark particles; pollution carries into the next day. Driven by
Reanimated shared values (wave phase + fill transition).

**Hydration states (% of goal):** 0–25 empty/pale/cracked · 26–50 lower half ·
51–75 over half · 76–99 nearly full + edge glow · 100 full glow + celebration.

**Pollution states (bad-drink count):** 1 specks · 2–3 murky swirl · 4+ polluted
+ warning · next-day carry starts with slight murk.

Derivation helpers (`hydrationState`, `pollutionState`, `particleCount`, etc.)
live in `utils/calculations.ts`.

---

## Domain logic

**Drinks** — `constants/drinks.ts` is the source of truth (id, category, hydration
factor, pollution %, clears-in days, sizes, tint/particle). Categories: `good`
(water/tea/milk) · `neutral` (black coffee +5%, natural juice +10%) · `bad`
(soda +25% / energy +35% / sugary juice +15% / sweetened coffee +10%).

**Pollution & recovery** (`utils/calculations.ts`) — hitting the daily goal removes
−10% pollution the next day; missing it leaves pollution; bad drinks compound;
each has a max "clears in N days" lifespan. Carry-over is applied both on every
app open and via the background task.

**Water input** — Gulp (1 tap = `gulp_size_ml`, default 40, configurable 30/40/50)
· Quick Add (150/250/500/1000 ml) · custom amount · bad-drink logger. **All
volumes are stored in ml**; `utils/units.ts` converts to/from oz for display +
the custom input only.

**Achievements** — 8 badges defined in `constants/achievements.ts`; unlock
predicates in `utils/achievements.ts`; evaluated after every change in the store
(`evaluateAndUnlock`) and surfaced via `celebrationQueue`. Includes one shame
badge (Danger Zone, 5+ bad drinks/day).

**Notifications** (`utils/notifications.ts`) — hydration reminders across the
wake/sleep window, morning kickoff (wake+5m), noon streak nudge, night summary
(sleep−1h), immediate goal-hit + pollution alerts.

---

## Database (`db/database.ts` is the source of truth)

SQLite (async), four tables: `user` (single row id=1), `drink_logs` (one row per
log), `daily_stats` (per-calendar-day rollup), `achievements` (unlocked badges).
Read the file for exact columns before changing schema.

---

## Structure & conventions

```
app/        index(onboarding) home log stats achievements settings + _layout
components/ Avatar GulpButton QuickAdd DrinkLogger PollutionBar GlassCard
            WaveBackground TimeField CelebrationOverlay ComingSoon(unused now)
store/      useHydroStore.ts   — Zustand; owns live "today" view + selectors
db/         database.ts        — SQLite setup + queries
utils/      calculations units notifications backgroundTasks achievements
constants/  theme drinks achievements
```

- `@/*` path alias maps to repo root.
- New packages: `npx expo install <pkg>` then reconcile with
  `npm install --legacy-peer-deps` (SDK 56 has a react/react-dom peer skew that
  trips ERESOLVE otherwise).
- Reanimated 4 babel plugin is `react-native-worklets/plugin` (in
  `babel.config.js`); `babel-preset-expo` is listed explicitly.
- Match surrounding style: theme tokens over literals, `GlassCard` for surfaces,
  `glow()` for shadows, defensive try/catch + web no-ops in native-module utils.

---

## Running on a device (iOS dev build)

Expo Go can't run this (SDK 56 is newer than the App Store's Expo Go, and the app
needs native notifications/background). Use a local dev build on a physical iPhone:

1. `npx expo run:ios --device <udid>` — builds + installs the dev client (iPhone
   plugged in; needs Developer Mode on + the dev cert trusted on-device).
2. `npx expo start --tunnel --dev-client` — serves JS. Open the app and connect.
   For JS/UI changes just **reload** (no rebuild). Replug + rebuild **only** for
   native module / config-plugin changes.

Constraints baked into config so the build succeeds:
- **Path must have no spaces** — broke iOS build scripts, so the repo lives at
  `…/Projects/Hydrome` (renamed from `Project Water`).
- **`buildReactNativeFromSource: true`** (`expo-build-properties` in `app.json`) —
  RN 0.85's prebuilt `React-Core-prebuilt` pod is broken; build core from source.
- **`plugins/withNoPushEntitlement.js`** strips `aps-environment` — free personal
  teams can't use Push Notifications (app only uses local notifications). NOTE: it
  doesn't win plugin ordering vs `expo-notifications`, so after a `prebuild
  --clean` also delete `aps-environment` from `ios/Hydrome/Hydrome.entitlements`
  before building.
- Free-team signing certs **expire ~weekly** → re-run `expo run:ios`.
- The dev Wi-Fi isolates LAN (Mac often self-assigns `169.254.x.x`), so the device
  reaches Metro **only via `--tunnel`**, never the LAN IP.
- `ios/` + `android/` are git-ignored (regenerated by prebuild); durable native
  config lives in `app.json` / `plugins/`, not in those folders.

---

## Known gotchas

- **Notifications / background need a dev build.** Expo Go on recent SDKs limits
  local notifications and won't run background fetch. `expo-background-fetch`
  cadence is OS-controlled (`minimumInterval` is a hint) — the store also applies
  pollution carry-over on every app open, so decay is correct regardless.
- The noon streak reminder fires daily even if water was already logged (a
  scheduled local notification can't read live state). Consider cancelling it on
  first log of the day in a future pass.
- **Dark mode** is the only theme; the Settings toggle is an honest locked-on
  switch until a light theme exists.
