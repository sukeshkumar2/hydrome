# Hydrome — Changelog

> Session-by-session history. `CLAUDE.md` holds the durable spec and only a
> short "current status / next up" pointer; full detail lives here.

### 2026-06-11 — Session 1 (Phase 1 complete)
- Created `CLAUDE.md` with full spec, schema, phases, design system.
- Scaffolded Expo SDK 56 + TypeScript (React 19.2, RN 0.85) project in place.
- Installed full stack: expo-router, zustand, expo-sqlite, react-native-skia,
  reanimated 4 (+ worklets), nativewind 4 (+ tailwind 3), expo-haptics,
  expo-notifications, expo-background-fetch/task-manager, lottie, victory-native,
  expo-blur, Inter fonts.
- Configured Expo Router entry, `babel.config.js` (nativewind + worklets plugin),
  `metro.config.js` (withNativeWind), `tailwind.config.js`, `global.css`,
  `nativewind-env.d.ts`, `@/*` path alias, dark `app.json` with splash plugin.
- Built `constants/theme.ts`, `constants/drinks.ts`, `utils/calculations.ts`
  (goal, hydration %, pollution carry/decay, avatar state derivation, dates).
- Built `db/database.ts` (SQLite async: user, drink_logs, daily_stats,
  achievements + queries) and `store/useHydroStore.ts` (Zustand, persistence,
  overnight pollution carry-over, streak, selectors).
- Built components: `Avatar` (Skia silhouette + wavy water fill + drifting
  pollution particles + goal glow), `GulpButton` (haptic + spring/glow pulse),
  `QuickAdd`, `PollutionBar`, `GlassCard`, `WaveBackground`, `ComingSoon`.
- Built screens: `index` (Onboarding w/ live goal preview), `home` (avatar,
  hydration readout, purity, gulp, quick add), plus placeholder log/stats/
  achievements/settings routes and the root `_layout` (fonts, store init, splash,
  gesture-handler + safe-area providers).
- Verified: `tsc --noEmit` clean, `expo-doctor` 21/21, Metro `expo export`
  bundles for **iOS and Android**.

### 2026-06-11 — Session 2 (Phase 2 complete)
- Built `components/DrinkLogger.tsx` — Good/Bad tabs, drink grid, per-drink size
  chips and custom-ml entry; category-aware haptics; shows the pollution cost.
- Rebuilt `app/log.tsx` — full Log Drink screen with a compact **live avatar**
  that reacts instantly (water rises / murks), plus today's hydration %, gulp
  count, total ml and bad-drink tally.
- Built `utils/notifications.ts` — foreground handler, Android channel,
  permission flow, daily reminders across the wake/sleep window, morning kickoff
  (wake+5m), noon streak nudge, night summary (sleep−1h), and immediate
  goal-achieved / pollution alerts. Fully defensive (try/catch, web no-op).
- Built `utils/backgroundTasks.ts` — `expo-task-manager` + `expo-background-fetch`
  task running `runDailyRollover()` to materialise today's stats with carried,
  decayed pollution.
- Wired the store: `init`/`completeOnboarding`/`updateSettings` (re)schedule
  notifications and register the background task; `logDrink` detects goal-hit and
  3+ bad-drink transitions and fires immediate alerts. Bad-drink pollution now
  flows end-to-end into the avatar via the existing pollution math.
- Verified: `tsc --noEmit` clean; Metro `expo export` bundles for **iOS and
  Android** with the new native modules.

### 2026-06-11 — Session 3 (Phase 3 complete)
- Fixed a build blocker left mid-flight: the store called an undefined
  `evaluateAndUnlock`. Implemented it as an internal helper that builds the
  `AchievementContext` from DB aggregates (`countWaterLogs`, `getStreak`,
  `getPureStreakDays`, `getMaxBadDrinksDay`, `getFirstWaterLogTime`) plus the
  live "today" view (flood/detox/early-bird), runs `evaluateAchievements`,
  persists newly satisfied badges via `unlockAchievement`, and pushes them into
  `unlockedAchievements` + `justUnlocked`. Now invoked from `init` and after
  every `logDrink`.
- Built `app/stats.tsx` — four panels: **water intake** bars (last 14 days vs.
  per-day goal marker, colored by goal-hit), **purity trend** Skia area
  sparkline, **drink frequency** horizontal bars (bad red / neutral amber), and
  a **goal heatmap** (5-week grid, hit / missed / no-data legend). Loads on
  focus via `useFocusEffect`; graceful empty state.
- Built `app/achievements.tsx` — badge wall over all 8 definitions with
  unlocked/locked styling, a "N of 7 earned" progress bar (shame badge excluded
  from the tally), and warning styling for the Danger Zone shame badge.
- Wired navigation: added 📊 Stats and 🏆 Achievements chips to the Home header.
- **Charting note:** charts are built from the existing View + Skia design
  language rather than `victory-native` (XL). Custom charts stay perfectly
  on-brand, need no axis-font loading, and are bulletproof in a build we can't
  yet runtime-test. `victory-native` remains installed if a richer chart is
  wanted later.
- Verified: `tsc --noEmit` clean; Metro `expo export` bundles for **iOS and
  Android** (4.6 / 4.8 MB).

### 2026-06-11 — Session 4 (Settings screen)
- Built `app/settings.tsx`, replacing the placeholder. Sections:
  - **Profile** — name, weight, wake/sleep times as editable fields with a live
    daily-goal readout (recomputed from weight via `calcDailyGoalMl`). Committed
    together with a Save button that only enables when valid **and** changed;
    `updateSettings` reschedules notifications on save.
  - **Preferences** — gulp size (`GULP_SIZES` 30/40/50), reminder interval
    (1–4 hrs), and units (ml/oz) as single-select pill rows that apply
    immediately. Units conversion is shown in the goal readout (1 oz ≈ 29.57 ml).
  - **Appearance** — a Dark mode row rendered as an honest locked-on switch
    (no light theme yet); not a fake toggle.
  - **Danger zone** — "Reset all data" behind a native `Alert` confirm; on
    confirm wipes the DB via `store.reset()` and routes back to onboarding.
- Added a generic `ChipRow<T>` single-select control and reused the onboarding
  `Field` / `inputStyle` conventions for visual consistency.
- Verified: `tsc --noEmit` clean; Metro `expo export` bundles for **iOS and
  Android** (4.8 MB).

### 2026-06-11 — Session 5 (native time pickers)
- Installed `@react-native-community/datetimepicker@9.1.0` (`expo install`,
  reconciled with `--legacy-peer-deps`; config plugin auto-added).
- Built `components/TimeField.tsx` — a tappable time selector that emits/consumes
  "HH:MM" strings so it drops into the existing profile state. Platform split:
  Android opens the system clock dialog on tap (commits on "set", ignores
  "dismissed"); iOS presents a dark inline spinner in a bottom-sheet `Modal`
  with a Done button and live commits as the wheel turns. Shows a friendly
  12-hour label (e.g. "7:00 AM").
- Replaced the wake/sleep `HH:MM` `TextInput`s with `TimeField` in
  `app/index.tsx` (onboarding) and `app/settings.tsx`. Validation/`dirty`
  checks are unchanged — the picker only ever yields valid "HH:MM".
- Verified: `tsc --noEmit` clean; `expo-doctor` 21/21; Metro `expo export`
  bundles for **iOS and Android** (4.6 / 4.8 MB) with the new native module.

### 2026-06-12 — Session 6 (ml/oz display conversion)
- Built `utils/units.ts` — the single home for ml↔oz math. Volumes stay stored
  in millilitres everywhere; this converts only for display (`formatVolume`
  plain readouts; `formatVolumeShort` chips with litre abbreviation in ml mode)
  and back for input (`toMl`). Ounces show to 1 decimal, trailing ".0" dropped.
- Added a `selectUnits` store selector (`user.units`, default "ml").
- Threaded `units` through the UI so the preference is now honored everywhere:
  - `components/QuickAdd.tsx`, `components/GulpButton.tsx` — preset / gulp labels.
  - `components/DrinkLogger.tsx` — size chips, **and** the custom-amount input is
    now interpreted in the active unit (placeholder "Custom oz", typed oz →
    `toMl` before logging) so logging is correct, not just cosmetic.
  - `app/home.tsx` — goal/remaining readout; passes units to Gulp + QuickAdd.
  - `app/log.tsx` — "Total" stat; passes units to DrinkLogger.
  - `app/settings.tsx` — goal readout + gulp chips now use the shared
    `formatVolume` (removed the local copy).
- Verified: `tsc --noEmit` clean; Metro `expo export` bundles for **iOS and
  Android** (4.6 / 4.8 MB).

### 2026-06-12 — Session 7 (celebrations)
- Added a store-driven celebration system: `celebrationQueue: Celebration[]`
  (`{type:'goal'} | {type:'badge', id}`) with a `dequeueCelebration` action.
  `logDrink` enqueues a goal celebration on the goal-hit transition (alongside
  the existing notification); `evaluateAndUnlock` enqueues one per **newly**
  unlocked badge (so launch never replays already-earned badges). Queue clears
  on `reset`.
- Built `components/CelebrationOverlay.tsx` — a global overlay (mounted in
  `app/_layout.tsx` above the `Stack`) that consumes the queue front: a
  Reanimated confetti burst (28 randomized falling/spinning pieces) plus a
  spring-in message card, auto-dismissing after 2.6s or on tap, then popping the
  queue so multiple unlocks play in sequence. Shame badge (Danger Zone) flips to
  danger-red confetti + copy.
- **Celebration note:** built on Reanimated rather than `lottie-react-native` —
  no quality Lottie asset was available to bundle, and the in-house route stays
  on-brand and dependency-light (same rationale as the custom charts). Lottie
  remains installed if a designer drops in a `.json` later.
- Verified: `tsc --noEmit` clean; Metro `expo export` bundles for **iOS and
  Android** (4.6 / 4.8 MB).

### 2026-06-12 — Session 8 (avatar cracked-lines)
- Added the avatar "cracked lines" empty/low-hydration detail in
  `components/Avatar.tsx`. Module-level helpers `buildCrackSeeds(count)` (stable
  jagged polylines in normalized 0–1 coords, like the particle `SEEDS`) and
  `buildCracksPath(W, H)` (scales the seeds into one strokable `SkPath`);
  `CRACK_SEEDS` seeded once at module load for render stability.
- Wired into the render: `cracks` memoized per `W,H`; a `crackOpacity`
  `useDerivedValue` fades the cracks with fill —
  `Math.max(0, Math.min(1, (0.3 - fillSV.value) / 0.3)) * 0.6` (strongest when
  empty, gone by ~30% fill). Drawn as a stroked path in a
  `<Group clip={silhouette} opacity={crackOpacity}>` placed **between the base
  body path and the water group**, so rising water naturally covers cracks below
  the surface and they fade out as the user hydrates.
- Verified: `tsc --noEmit` clean; Metro `expo export` bundles for **iOS and
  Android** (4.6 / 4.8 MB).

### 2026-06-12 — Session 9 (App Store prep)
- `app.json`: added the build-required identifiers — iOS `bundleIdentifier` and
  Android `package` (`com.hydrome.app`) — plus `description`, `primaryColor`,
  `runtimeVersion` (appVersion policy), iOS
  `ITSAppUsesNonExemptEncryption: false` (skips the export-compliance prompt),
  and an explicit Android `permissions` allow-list (POST_NOTIFICATIONS, VIBRATE,
  RECEIVE_BOOT_COMPLETED, WAKE_LOCK) matching the features actually used.
- Added `eas.json` — `development` / `preview` / `production` build profiles with
  `appVersionSource: remote` (EAS manages build numbers; production
  auto-increments) and a `submit.production` block with iOS/Android placeholders.
- Added `STORE_LISTING.md` — listing copy (name/subtitle/keywords/description/
  promo), privacy + data-safety answers (app is fully local: "Data Not
  Collected" / Play "No data collected"), a ready-to-host privacy-policy text,
  required-asset checklist, and the `eas build` / `eas submit` steps.
- Git-ignored store secrets (`*-service-account.json`).
- Verified: `expo-doctor` 21/21 (validates the new `app.json` schema).
- **Not done (account-side, documented in `STORE_LISTING.md`):** confirm the
  placeholder name + permanent bundle id, capture device screenshots, host the
  privacy policy + add its URL, fill `eas.json` submit placeholders, run the
  builds/submissions.
