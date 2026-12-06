# DeskBuddy

A Chrome/Edge extension that reminds desk workers to move, rest their eyes and drink water, then **guides them through a short stretch with an animated figure**: one line of instruction at a time, an automatic timer, optional voice, and a window that logs the break and closes itself. It also runs focus sessions.

- **No account, no server, no data leaves the machine.**
- **Personal breaks, with a small on-device AI model:** describe what bothers you in your own words ("my lower back aches by evening and my eyes get dry"). A 23 MB sentence model bundled in the extension turns that into body areas on any CPU, and every break then favours exercises for them. One-tap "Good / Not for me" ratings after each break tune it further. No LLM, no download, no server.
- **Five permissions:** `alarms`, `storage`, `notifications`, `idle`, `offscreen`. No host permissions, no content scripts, no tabs access.
- **Honest:** it reduces tiredness and discomfort a little. It does not make you more productive, and the in-app Evidence page shows the studies and their real effect sizes.

## Features

| | |
|---|---|
| Reminders | Move (40 min, on), Posture check (30 min, on), Look away (20 min, off: evidence contested), Water (75 min, on). Each has its own interval. A posture check due within 10 min of a move break waits and joins it, so you're not interrupted twice. |
| Posture | A 20-second guided **posture reset** at an animated desk (hips back, feet flat, sit tall, shoulders down, chin level) or **stand and reset**. A one-time **desk setup check** (Options → Body & posture) walks through screen height, screen distance, elbows, wrists, back support and feet, with a picture and a cheap fix for each. Honest framing: there's no single correct posture; a comfortable setup and changing position matter most. |
| Workday | Asked once at setup. **Auto** starts when you first use the computer each day and runs for a set length (optional latest end), or **Fixed** hours. Work days, quiet times (e.g. lunch). Days roll over at 04:00. |
| Guided breaks | A small popup window (not injected into pages). An animated figure demonstrates each exercise (24 hand-keyed animations: head tilts, chin tucks, twists, lunges, wrist stretches, eye exercises) and highlights the body area being worked. The current instruction updates in sync with the animation. The timer runs by itself, the next item (move → eyes → water → posture) follows automatically, and at the end the break is logged and the window closes. Pause, Swap, written steps on demand, optional voice guidance (OS speech, no network), a soft bell when an eye break ends. "Something sore?" picks a better exercise with the on-device model. |
| Stretch on demand | The popup has one-tap "Stretch now" tiles (Neck, Back, Legs, Wrists, Eyes, or Surprise me) and a body map of today's stretched areas. |
| Reminder style | A quiet notification (default), or a small window with Start / Snooze / Skip for computers where Focus Assist or Do Not Disturb hides notifications. Setup sends a test notification and offers the switch if it wasn't seen. |
| Look | Light, dark or follow the system, switchable from the popup. Radix-based controls (selects, time picker, switches, dialogs), lucide icons, Inter. |
| Away = break | Screen locked 2+ minutes, or no keyboard/mouse for 5+ minutes (you might just be reading), restarts the move and eye timers, and nothing pops up for 2 minutes after you return. A long absence late in the day ends the day. |
| Anti-nag | Waits for a natural pause (15 s without input, max 3 min wait), merges reminders due within 5 min, never stacks, marks ignored ones "missed" after 10 min, suggests a longer interval after 3 skips in a row. Neutral wording, silent by default. |
| Focus sessions | Pomodoro 25/5 ×4, Deep work 50/10, Study 90/15, or your own. Reminders are held during blocks and folded into the next break. Pause, skip break, end early, summary at the end. |
| Pause | One click pauses reminders for 1 hour. |
| History | Local only, 90 days, 14-day chart, weekly summary. |

## Build and run

```bash
npm install
npm run dev        # Chrome with hot reload (downloads the model on first run)
npm test           # 70 unit tests for the scheduling engine, sessions, focus and AI validation
npm run build      # production build in .output/chrome-mv3
npm run zip        # store-ready zip in .output/
npm run build:edge # Edge build
```

To load it by hand, open `chrome://extensions`, turn on Developer mode, click **Load unpacked** and pick `.output/chrome-mv3`. See [TESTING.md](TESTING.md) for a manual test checklist.

## How it works

The MV3 service worker is killed whenever it is idle, so it **keeps no state in memory**:

- `src/core/reducer.ts` is the whole engine as a pure function: `(settings, runtime, now, idleState) + event → new runtime + effects`. It is unit-tested with simulated time.
- `src/core/engine.ts` is the thin impure shell. For every event it loads from `chrome.storage`, reduces, saves, and performs the effects (notifications, windows, history). Events run one at a time through a promise chain.
- Schedules are **timestamps** (`nextDueAt`), never countdowns. A `chrome.alarms` tick every 30 s only asks "is anything due?". The alarm is re-created on every worker start.
- UIs compute countdowns locally from the stored timestamps and send events to the worker with `chrome.runtime.sendMessage`.

```
entrypoints/   background · popup · options (6 tabs) · break window · onboarding · offscreen (chime)
src/ui/        components (Radix + Tailwind), theme, sound (Web Audio bell + speechSynthesis), figure/ (2D rig, keyframes, SVG scenes)
src/core/      types, defaults, reducer, engine, session, focus, schedule, stats, storage, settings (zod)
src/ai/        matcher (Transformers.js + MiniLM, WASM), concerns (free text → body areas)
src/content/   exercises (16 move, 5 eyes, water), evidence (citations checked against PubMed)
scripts/       make-assets (icons + chime drawn in code), fetch-model (downloads MiniLM into public/)
```

### Exercise animations

`src/ui/figure/rig.ts` is a small 2D skeleton (angles per joint, forward kinematics) with a keyframe timeline that eases between poses and carries a short cue per keyframe. `animations.ts` holds one keyframed clip per exercise. Upper-body exercises use a zoomed desk view, eye exercises a face scene, water a filling glass. Everything is SVG drawn in theme colours, so it works in light and dark mode and weighs a few KB.

### On-device AI details

- **Matcher.** `Xenova/all-MiniLM-L6-v2` (quantized ONNX) runs through Transformers.js on ONNX Runtime's CPU/WASM build. The model and the `.wasm` ship inside the package. The CDN fallback URL is stripped at build time, so no remote code exists (Chrome Web Store MV3 policy). Scores are cosine similarity plus a small boost when the text names a tagged body area. It only *chooses* from the curated library and never generates advice.
- **"What bothers you?"** (`src/ai/concerns.ts`). The text is split into clauses, and each clause is compared with short example phrases per body area. A clause counts only if its best area scores ≥ 0.5 and beats the runner-up by ≥ 0.05, so vague text gives no area instead of a wrong guess. Thresholds were tuned on the bundled model. The person sees and corrects the detected areas, and only those are stored, never the text.
- **Picking.** `pickPersonal` weights exercises: focus area ×3, liked ×2, "not for me" never, recent ones avoided.
- **Why not an LLM.** Chrome's Gemini Nano needs a multi-GB model download and capable hardware, and nothing here needs generated text. The weekly summary is built from the numbers in code.

## Privacy

Settings live in `chrome.storage.sync` and history in `chrome.storage.local`, pruned after 90 days. Text typed into the AI boxes is processed on the device and not stored. There are no network requests at runtime. The only download is the one-time model fetch at build time.
