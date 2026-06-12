# Build & Run — What the Terms Mean and the Exact Flow

This explains the vocabulary we kept using ("build", "run", "bundle", "Metro",
"dev client") and the precise sequence of what happens after what. If you've ever
wondered *why* there are two different commands and what each one actually does,
this is the doc.

Companion docs: `HOW_APP_WAS_BUILT.md` (the app's architecture) and
`deploying_app_locally.txt` (device-specific deployment notes).

---

## 1. The single most important idea

A React Native app is **two separate things**:

1. **The native binary** — compiled machine code (Objective-C / Swift / C++).
   This is your app's iOS shell plus every native module (SQLite, Skia,
   Reanimated, Notifications). It includes the JavaScript *engine* (Hermes) but,
   during development, **not your JavaScript code**.

2. **The JavaScript bundle** — all your app code (`app/`, `components/`,
   `store/`, `utils/`…) packed into one big `.js` file.

> **BUILD** produces thing #1 (the native binary).
> **RUN / serve** produces thing #2 (the JS bundle) and feeds it to the binary.

Keeping these separate is what lets you edit JavaScript and see changes in
seconds without recompiling native code (which takes minutes).

---

## 2. Definitions (the vocabulary)

- **Build** — compiling source code into an installable native app
  (`Hydrome.app`). Slow (minutes). Tool: `xcodebuild`. You only rebuild when
  **native** things change (a native module, a config plugin, an icon, signing).

- **Bundle** — Metro reads your JS/TS, transforms it (Babel), and concatenates
  it into one JavaScript file the engine can run. Fast (seconds).

- **Metro** — React Native's JavaScript bundler + dev server. It listens on port
  **8081** and serves the bundle on demand. It also pushes Fast Refresh updates.

- **Run / serve** — starting Metro so a device can fetch the bundle. In dev, the
  app is "running" against a live Metro server.

- **Dev client (development build)** — a debug native binary that includes a
  launcher UI and knows how to fetch JS from any Metro URL (including a tunnel).
  This project's installed app is a dev client.

- **Prebuild** — generating the native project (`ios/`, `android/`) from
  `app.json` + config plugins. The "managed → native" step.

- **Tunnel** — a public relay (ngrok / `exp.direct`) that exposes your local
  Metro to the internet, so the phone can reach it without being on the same
  LAN.

---

## 3. BUILD — the exact flow of `npx expo run:ios`

This one command chains several tools. Step by step, what happens after what:

```
npx expo run:ios --device <udid>
   │
   ├─(1) PREBUILD
   │     Reads app.json + runs config plugins. Generates the native ios/ project:
   │     Info.plist, entitlements, AppDelegate, Podfile, asset catalogs.
   │     (Only runs if ios/ is missing or config changed.)
   │
   ├─(2) POD INSTALL  (CocoaPods)
   │     Resolves & integrates all native dependencies (here: 115 pods —
   │     React Native core, Skia, Reanimated, Expo modules). Produces an
   │     .xcworkspace.
   │
   ├─(3) SIGNING
   │     Resolves the development certificate + provisioning profile for your
   │     Apple team and the target device's UDID.
   │
   ├─(4) XCODEBUILD   ← this is "the build" proper
   │     Compiles Obj-C/Swift/C++ → object files → links → signs.
   │     Output: Hydrome.app  (a folder containing the native binary +
   │     resources). THIS is the artifact.
   │
   ├─(5) INSTALL
   │     Copies Hydrome.app onto the connected iPhone (via devicectl).
   │
   └─(6) LAUNCH + auto-start METRO
         Opens the app and starts a Metro dev server so it can fetch JS.
```

After step 5 the native app physically exists on the phone. After step 6 it's
trying to load the JavaScript.

**You repeat BUILD only when native things change** (new native module, changed
config plugin, new icon/splash, or — with a free Apple team — when the ~7-day
signing cert expires).

---

## 4. RUN — the exact flow of `npx expo start`

```
npx expo start --tunnel --dev-client
   │
   ├─(1) Start METRO on port 8081.
   │
   ├─(2) Open a TUNNEL (ngrok) → public URL https://<sub>.exp.direct
   │     (so the phone can reach Metro without LAN access).
   │
   ├─(3) Print a QR / dev-client deep link:
   │     hydrome://expo-development-client/?url=https://<sub>.exp.direct
   │
   ▼
On the phone you open the dev client (Hydrome), which:
   ├─(4) connects to that Metro URL,
   ├─(5) requests the JS bundle  → Metro bundles on demand (a few seconds),
   ├─(6) downloads it, hands it to Hermes, and renders the app,
   └─(7) keeps a live channel open for Fast Refresh.
```

`--tunnel` = reachability over the public internet (needed here because the LAN
is isolated). `--dev-client` = produce a dev-client link instead of an Expo Go
link.

---

## 5. The whole lifecycle, end to end

```
                    ONE TIME (or when native changes)
   source code ──BUILD (run:ios)──► Hydrome.app ──INSTALL──► on the iPhone
                                                                   │
                    EVERY DAY (JS/UI work)                         │
   edit a .ts/.tsx file                                            │
        │                                                          ▼
   Metro re-bundles ──serve via tunnel──► dev client fetches ──► app reloads
        ▲                                                          │
        └──────────────── shake → Reload / Fast Refresh ──────────┘
```

So:
- **Change JavaScript?** → just **RUN** (Metro reloads). No rebuild. Seconds.
- **Change native (module/plugin/signing)?** → **BUILD** again, then run.

---

## 6. "Why two steps?" — the practical payoff

If JS were compiled into the binary every time (like a normal iOS app), every
text tweak would mean a multi-minute Xcode build. By splitting native (built
rarely) from JS (bundled on demand), you get near-instant iteration. The cost is
that during development the app needs a reachable Metro server — which is exactly
why the tunnel matters here.

---

## 7. How production differs (for later)

In a **release/App Store** build there is no Metro and no tunnel:

- `eas build -p ios --profile production` builds the native binary **with the JS
  bundle embedded inside it**.
- The app loads JS from inside its own package — fully self-contained, offline,
  no dev server.
- `eas submit` uploads that build to App Store Connect.

That's the same "build" concept (compile native), but now the "run" half (the JS
bundle) is baked in at build time instead of served live. See `STORE_LISTING.md`.
