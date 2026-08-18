# 별빛 이야기 정원 · Starlight Story Garden

A self-contained Korean-first bilingual PWA for children ages 3–6. A child picks an original friend, a color world, and a place, then builds a three-scene story with stickers, shape tracing, counting, and a kind cause-and-effect choice. Everything stays on this device.

Open `index.html` from a local static server (or install the PWA). There is no build step, package manager, CDN, or network API.

## Child-safety boundary

- No ads, purchases, accounts, chat, or social features.
- No external links, telemetry, analytics, or hidden tracking.
- No location, camera, microphone capture, or personal profile.
- No child name, photo, or identifier is collected or stored.
- Speech and tones start only after a tap or key. Nothing is uploaded.
- Parent settings sit behind a long-press (about 2 seconds) plus a simple adult sum.
- Export and print stay local. Reset does not keep a child id.

## Storage keys

| Key | Purpose |
| --- | --- |
| `starlight-story-garden:v1:session` | Story state (seed, choices, scenes, stars, progress) |
| `starlight-story-garden:v1:settings` | Mute, calm motion, language order |

Clearing site data for this origin removes the garden. `RESET` writes a fresh session with the same seed and no child identifier.

## Offline behavior

`service-worker.js` keeps a bounded cache (`ssg-cache-v1`) of the local app files only: `./`, `index.html`, `styles.css`, `app.js`, `manifest.webmanifest`. Old cache names are deleted on activate. Extra cached responses are refused once the cache already holds a small set of entries. After the first load over HTTP(S), reload works offline. `file://` skips registration and still runs as a local page.

## State API

After the page script loads:

```js
window.StoryGarden.createSession(seed) // -> state
window.StoryGarden.apply(state, action) // -> nextState
window.StoryGarden.catalog
```

`createSession` and `apply` are deterministic and side-effect free. The same seed and action list always produce the same state. `apply` never mutates the input. Unknown or malformed actions return the original state object.

### Actions

| `type` | Fields | Notes |
| --- | --- | --- |
| `SELECT_CHARACTER` | `characterId` | `luna` · `pip` · `nuri` · `momo` |
| `SELECT_COLOR` | `paletteId` | Also accepts `SELECT_PALETTE`. Worlds: `twilight-berry`, `meadow-honey`, `ocean-moon`, `peach-dawn` |
| `SELECT_SETTING` | `settingId` | `moon-garden` · `star-brook` · `cloud-hill` |
| `PLACE_STICKER` | `stickerId`, `x`, `y` | `x`,`y` in `[0,1]`. Max 8 stickers on the current scene |
| `COMPLETE_COLOR` | `colorId` | Completes the color learning moment when it matches the seeded prompt |
| `COMPLETE_TRACING` | `shapeId` | Completes shapes when it matches the seeded target |
| `COMPLETE_SEQUENCE` | `order` | `["1","2","3"]` finishes the path stones |
| `COMPLETE_COUNTING` | `count` | Integer 1–5. Completes counting only when it equals `countTarget` |
| `MAKE_CHOICE` | `choiceId` | `water` · `song` · `moonlight` (all kind; none are “wrong”) |
| `ADVANCE_SCENE` | — | Moves one scene forward only if that scene’s required moments are done |
| `FINISH_STORY` | — | Allowed only after three scenes and three learning moments |
| `RESET` | — | Fresh valid session, same seed, no child identifier |

Progress, stars, and activity counts are finite non-negative integers. Scenes cannot skip. A story cannot be complete before scenes 0–2 and the color, shape, and counting moments are done.

`catalog` lists only original, age-appropriate friends and assets. There is no existing media IP.

## Manual checks

1. **Journey** — Choose a friend, a palette, and a place. Place a sticker, match the named color, advance. Trace the dashed shape (or use “따라 그렸어요”), tap stones 1-2-3, advance. Count the asked seeds (1–5), help the sprout, open the story card.
2. **Resume** — Reload. Welcome offers 이어하기. Progress matches the last scene.
3. **Export** — JSON downloads locally. Print shows a small story card and no app chrome.
4. **Parent** — Long-press 어른, answer 7+5. Confirm only local stats and settings. Reset returns to a fresh welcome.
5. **Access** — Tab through controls (56px or larger). Focus rings appear. Mute, Replay, and calm motion work. `prefers-reduced-motion` is honored. Color names and text sit beside swatches; sound is never the only cue.
6. **Viewports** — 390×844 phone frame and 1440×900 desktop theater. No page overflow.
7. **Install / offline** — Manifest is standalone Korean. Service worker caches the five local assets. Airplane mode still opens the garden after a first HTTP load.
8. **API** — In the console: `StoryGarden.createSession(7)` twice is deeply equal. A bad action returns the same object reference. `FINISH_STORY` before three scenes leaves `storyComplete` false.

## Files

- `index.html` — shell, live region, parent overlay
- `styles.css` — night-garden layout, 390 and 1440, print, reduced motion
- `app.js` — state API plus the touch-first journey
- `manifest.webmanifest` — install metadata
- `service-worker.js` — bounded offline cache
- `README.md` — this guide
