# ChromaSense

![ChromaSense banner: a dot-plate test with red dots on gray, color-weakness gauges, and a results card](./assets/chromasense-banner.png)

**See the colors others miss.** ChromaSense is a fast, private color vision game that finds the faintest red, green, and blue differences your eyes can read.

- **Play online:** https://drnx64.github.io/chromasense/
- **Single-file build:** [`chromasense-single.html`](chromasense-single.html)
- **Modular entry point:** [`index.html`](index.html)

> ChromaSense is a screening game, not a medical test. Only a qualified eye care professional can diagnose color blindness.

---

## What it does

ChromaSense shows you adaptive dot plates: a number made from colored dots on a gray field, with random brightness noise so the number cannot be read from contrast alone. Each plate probes one of three cone-response directions:

| Channel | Weakness tracked | Color family |
| --- | --- | --- |
| Protan | Red weakness | L-cone direction |
| Deutan | Green weakness | M-cone direction |
| Tritan | Blue weakness | S-cone direction |

The test starts with an easy check plate, then adjusts the color difference on every plate. It aims to find the faintest difference you can still read in each channel. By default the adaptive run takes **20–44 plates, about 2–3 minutes**.

### Features

- **Adaptive testing** — a Bayesian (QUEST-style) staircase narrows each channel's threshold quickly instead of asking every user the same fixed plates.
- **Red, green, and blue weakness scores** — colored rings and percentages show each channel on a 0–100 weakness scale.
- **Clear likely type** — results always show a likely type, including **Normal trichromacy — no color blindness detected** for typical results, plus subtype details and example color pairs when a weakness is indicated.
- **Shareable color fingerprint** — generates a square 1200 x 1200 PNG/SVG image with your likely type, colored weakness percentages, ChromaSense branding, and a link for friends to test themselves.
- **Challenge links** — a link like `#beat=8-9-5` lets a friend compare their faintness scores with yours.
- **Typing and response tracking** — response time, typing duration, typing speed, edits, fast misses, and slow misses are tracked locally so you can see how you answered. Slow, incorrect answers are separated from quick slips.
- **Private by design** — no accounts, no cookies, no analytics, no tracking pixels, and no typing content sent to a server. See [Privacy](#privacy-and-tracking).
- **Fast loading** — the base page paints first. Fonts, history, and the first plate are prepared behind a loader when you press **Start test**, **Retake**, or **Resume**.
- **Works offline, from `file://`, and as one HTML file** — the modular app bundles to a plain deferred script, and the single-file build embeds its CSS and fonts.
- **Accessible controls** — keyboard support, focus states, reduced-motion support, high-contrast light/dark themes, and print-friendly reports.
- **SVG icon set** - Settings, undo, finish, download, image, link, print, and other controls use crisp inline SVG icons.
- **Local history** — past runs and a small threshold chart are saved in this browser only; JSON and CSV exports let you keep or move your data.

---

## Take the test

1. Open the [hosted app](https://drnx64.github.io/chromasense/) or `index.html`.
2. Press **Start test**. Adjust screen brightness and turn night mode off in the quick screen-check dialog.
3. Type the number you see on each plate.

| Input | Action |
| --- | --- |
| `0`–`9` | Type a digit |
| `Enter` | Submit a typed number |
| `Backspace` | Clear the current entry |
| `U` | Unsure / cannot tell |
| `N` | See nothing |
| Number pad | Tap digits, Clear, Enter, Unsure, or Nothing |

In **Mixed** digit mode, one- and two-digit answers are both used; press Enter to submit. **One** and **Two** modes submit automatically once the expected number of digits is entered. Settings also let you choose fixed plate counts (20, 32, 44), a time limit (5, 10, 20 seconds, or none), dot density, and whether the live timer is shown.

If a run is interrupted, ChromaSense keeps the unfinished run locally and offers **Resume test** on the home screen. **Undo** restores the previous plate and session state.

---

## Results

Each run produces:

- **Likely type** at the top of the results page and on the share image, with a subtype when relevant.
- **RGB weakness circles** for red, green, and blue. Weakness runs from 0 (typical) to 100 (could not read the strongest difference in that channel); lower is better.
- **Trichromacy status** directly under the weakness area: *Normal trichromacy — no color blindness detected* or *Normal trichromacy not indicated*.
- **Type details** with a short explanation and example color pairs for the indicated type.
- **Color fingerprint card** with a live preview and **Save PNG** / **Save SVG** buttons. The image always includes the likely type, RGB weakness percentages, the ChromaSense logo, and `Test yours at drnx64.github.io/chromasense`.
- **Scores and answer details** inside the expandable panel: quantitative thresholds, typing/response stats, speed on correct answers, misread numbers, overall stats, a table of every answer, and JSON/CSV/print export.

---

## Privacy and tracking

ChromaSense is built to be useful without becoming a tracker.

- **No account, email, or personal profile is required.**
- **The app sends no analytics or telemetry.** Running a test, scoring it, saving history, and generating the fingerprint image all happen in your browser.
- An **anonymous local profile ID** (a random UUID stored in `localStorage` under `chromasense_profile_id`) lets runs saved in this browser belong together. It is never transmitted by the app.
- **Typing metrics are stored with the run in local IndexedDB** and included in JSON/CSV exports. Tracked values include: first-key delay, last-key delay, typing duration, key count, input method (keyboard or on-screen keypad), edit/clear count, and whether the answer was a fast slip or a slow miss. The actual content you type is only the answer submitted for that plate; no background keystrokes are recorded.
- **Timing is local-only.** There are no third-party scripts, advertisements, or remote fonts. Fonts are served from the same project.
- **Challenge links** encode only the three weakness percentages, for example `#beat=8-9-5`. They contain no identity or history.
- **Unfinished runs** are kept in `localStorage` so you can resume after a reload.
- If you play the hosted version, GitHub Pages may receive standard web-server request information as part of hosting. The ChromaSense application itself makes no tracking requests.

You can clear all saved data at any time by clearing site data for the page, or by using a private browsing window.

---

## Run and build locally

The modular app works directly from `file://` because `index.html` loads the prebuilt `js/app.bundle.js`. No dev server is required.

```powershell
# Run the simulated-player test suite
npm test

# Rebuild js/app.bundle.js and chromasense-single.html from js/ and css/
npm run build
```

Requirements: Node.js (the build script uses only built-in Node modules; Node 18+ is recommended).

### Files to know

| Path | Purpose |
| --- | --- |
| `index.html` | Modular page; loads `css/*.css` and the generated `js/app.bundle.js` |
| `chromasense-single.html` | Generated standalone page with CSS, fonts, and JS inlined |
| `js/main.js` | App flow: screen setup, preparing/resuming runs, answers, results |
| `js/core/` | Generator, packing, color math, staircase, analysis, storage, timer, export |
| `js/ui/` | Views for home teaser, plate, keypad, results, fingerprint image, history, settings, icons |
| `assets/fonts/` | WOFF2 subsets of Google Sans Rounded and its OFL license |
| `css/` | Tokens, base, layout, home, plate, controls, results, and motion styles |
| `build.mjs` | Bundles ES modules into `js/app.bundle.js` and inlines the single-file build |
| `tests/accuracy.test.js` | Simulated-player accuracy checks |
| `sw.js` | Offline service worker for the hosted modular app |
| `CHANGELOG.md` | Versioned change history |

> Edit source files under `js/` and `css/`, then run `npm run build`. Do not edit `js/app.bundle.js` or `chromasense-single.html` directly. Single-file and modular builds share the same source, so animations, transitions, icons, and layout stay in parity.

---

## How the test works

1. **Dot plates** — dots are packed without looking at the hidden digit, so gaps and sizes do not reveal the answer. Each dot gets random brightness noise, and the digit differs from the gray background only along a single cone-response color direction.
2. **Color math** — linear sRGB is converted to LMS cone space with the Viénot, Brettel, and Mollon (1999) matrix. Per-channel color directions are scaled to the screen's gamut with headroom for noise.
3. **Adaptive staircase** — each channel keeps a probability distribution over possible thresholds from 3% to 100% difference (plus an unreadable state). Correct and incorrect answers update the distribution, and the next plate targets the current estimate. A control plate appears at the start and again mid-run; missing a control plate invalidates the result.
4. **Classification** — thresholds below 25% are treated as typical. Raised red/green channels are compared with a margin to avoid overcalling one when both are similar; tritan weakness is reported separately. Subtypes use Mild, Moderate, Strong, or Not readable grades.
5. **Weakness percentage** — shown as `min(100, round(threshold × 100))`. This is a gameplay screening estimate, not a clinical severity score.

### Limitations

- ChromaSense is **not calibrated against clinical tests** (such as Ishihara, D-15, or anomaloscope testing).
- Screen brightness, night mode, display gamut, viewing angle, and ambient light affect plates.
- A single missed control plate withholds a result rather than guessing.
- Color blindness can be acquired or progressive; only an eye care professional can diagnose it.

---

## Font credits

ChromaSense uses **Google Sans Rounded [Flex]** by [tiwa244](https://github.com/tiwa244/Google-Sans-Rounded).

Per the upstream project README:

- **Google Sans Rounded [Flex]** is a rounded font based on **Google Sans Flex**, made by tweaking its **roundness to 100**.
- It is licensed under the **SIL Open Font License 1.1 (OFL-1.1)** and can be used **everywhere, anywhere**.
- The project is **open source and released under the OFL**.
- The author recommends it for **apps and GUI projects**.
- **Base font original owner:** `opensource@google.com`
- **Font editor:** `@Lozerodev@gmail.com`
- The author notes that they do **not own Google's font or assets**; credit for the underlying typeface and assets belongs to Google and its designers.
- Upstream repository: https://github.com/tiwa244/Google-Sans-Rounded
- OFL reference: https://scripts.sil.org/OFL

This repository includes local WOFF2 subsets of the font (`assets/fonts/`) for fast loading and offline use. The font remains under the SIL Open Font License 1.1; the subsetting changes do not alter the license. The upstream copyright and license text is included at [`assets/fonts/LICENSE`](assets/fonts/LICENSE).

---

## Author

Made by [@drnx64](https://github.com/drnx64). See [CHANGELOG.md](CHANGELOG.md) for version history.
