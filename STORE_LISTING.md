# Hydrome — Store Listing & Submission

Everything needed to publish to the **App Store** and **Google Play**. Copy the
text blocks straight into App Store Connect / Play Console. Build/submit config
lives in `eas.json`; identifiers in `app.json`.

> ⚠️ **Confirm before first publish — these are permanent:**
> - App name **"Hydrome"** is a placeholder (per `CLAUDE.md`). Picking the final
>   name now avoids a rename later.
> - Bundle ID `com.hydrome.app` (iOS) and package `com.hydrome.app` (Android)
>   are set in `app.json`. **They cannot be changed after the first store
>   release.**

---

## Listing copy

**Name:** Hydrome
**Subtitle / short description (≤30 / ≤80 chars):** Hydration with a living avatar
**Category:** Health & Fitness

**Keywords (iOS, ≤100 chars):**
`water,hydration,drink,tracker,reminder,health,habit,wellness,daily,goal`

**Promotional text (≤170 chars):**
Drink up and watch your avatar fill with clear blue water — or turn murky when
you reach for soda. Hydration you can actually feel.

**Description:**
```
Hydrome makes drinking water feel alive.

At the center of the app is a living avatar — a figure that fills with clear blue
water as you hydrate, and grows murky and polluted when you reach for soda or
energy drinks. Good choices reward you; bad ones carry a visible penalty that
lingers across days, so your streaks actually matter.

• Reactive avatar that fills feet-to-head as you drink
• One-tap Gulp logging, quick-add presets, or a custom amount
• Log any drink — water, tea, coffee, juice, soda — each with its own effect
• A pollution & recovery system: hit your goal to clear yesterday's murk
• Stats: water intake, purity trend, drink frequency, and a goal heatmap
• 8 achievements to chase (and one shame badge to avoid)
• Smart reminders across your waking hours
• Beautiful dark, water-themed design

Your data never leaves your device. No account, no tracking, no network — just
you and your hydration.
```

**Support URL:** _TODO — a contact page or email link._
**Marketing URL (optional):** _TODO._

---

## Privacy & data safety

Hydrome collects **nothing**. All data (profile, drink logs, stats, achievements)
lives in a local SQLite database on the device. There is no network code, no
analytics, no ads, no accounts.

**iOS — App Privacy ("nutrition label"):** select **Data Not Collected**.

**Google Play — Data safety form:**
- Does your app collect or share user data? **No.**
- Is data encrypted in transit? N/A (no data leaves the device).
- Can users request data deletion? Yes — **Settings → Reset all data** wipes
  everything locally.

**Permissions used (and why):**
- Notifications (`POST_NOTIFICATIONS`) — hydration reminders & alerts.
- Vibrate (`VIBRATE`) — haptic feedback on logging.
- `RECEIVE_BOOT_COMPLETED` / `WAKE_LOCK` — background pollution decay task.
- iOS background mode `fetch` — same background decay.

**Privacy policy URL:** ⚠️ **Required by both stores even though we collect no
data.** Host the text below (e.g. GitHub Pages) and paste the URL into both
consoles:

```
Hydrome Privacy Policy

Hydrome does not collect, transmit, or share any personal data. All information
you enter — your name, weight, schedule, and drink history — is stored only on
your device and is never sent anywhere. The app contains no analytics, no
advertising, and makes no network requests. Deleting the app, or using
"Reset all data" in Settings, permanently removes all of your data.

Contact: <your-email>
```

---

## Required assets

- **App icon** — ✅ `assets/icon.png` (1024×1024) + Android adaptive icons.
- **Screenshots** — ⚠️ **TODO, must be captured on a device/simulator** (not
  possible in this build env). Minimum sets:
  - iOS: 6.7" iPhone (1290×2796) and 6.5" — at least 3 each.
  - Android: phone screenshots (min 2), plus a 1024×500 feature graphic.
  - Suggested shots: Home (avatar mid-fill), Log screen, Stats, Achievements.
- **Age rating:** 4+ / Everyone (no objectionable content).

---

## Build & submit (run locally — needs your Expo + store accounts)

```bash
# one-time
npm i -g eas-cli
eas login
eas init                 # creates the EAS project + writes extra.eas.projectId

# production builds (remote build numbers auto-increment per eas.json)
eas build --platform ios --profile production
eas build --platform android --profile production

# submit
eas submit --platform ios --profile production
eas submit --platform android --profile production
```

Before `eas submit` works, fill the placeholders in `eas.json` → `submit.production`:
- iOS: `ascAppId` (App Store Connect app ID), `appleTeamId`.
- Android: a Play **service-account JSON** at `./google-play-service-account.json`
  (git-ignored). Created in Play Console → Setup → API access.

Tip: validate config anytime with `npx expo-doctor` and
`npx expo export --platform ios --platform android`.
