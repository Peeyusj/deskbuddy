# Chrome Web Store listing

**Name:** DeskBuddy: move, rest your eyes, drink water

**Summary (132 chars max):**
Quiet reminders to move, rest your eyes and drink water, with a one-minute exercise each time. On-device only. No account.

**Category:** Productivity → Well-being (or "Lifestyle")

**Description:**

DeskBuddy gives you small, quiet reminders through your workday to stand up and stretch, reset your posture, rest your eyes, and drink water. Every break shows one specific exercise with a short timer, like chin tucks or a standing hip stretch, so you know exactly what to do.

What makes it different:
• It doesn't nag. It waits for a natural pause, merges reminders, never stacks them, and counts time away from your desk as a break.
• It follows your day. Your workday can start when you first use your computer, or run on fixed hours. Set work days and quiet times like lunch.
• Focus sessions. Pomodoro, deep work, study blocks, or your own. Reminders wait for your breaks.
• Posture, honestly. A 20-second guided posture reset joins your breaks, and a 2-minute desk setup check shows what to fix (screen height, distance, elbows, wrists, back, feet), each with a cheap fix. No camera, no "sit up straight" nagging.
• Picked for your body. Say what bothers you, like "stiff neck and dry eyes". A small AI model running on your computer understands it, and every break focuses there. Rate exercises with one tap and the ones you don't like never come back.
• Private. No account, no server, no analytics. Settings and history stay in your browser.
• Honest. Breaks reduce tiredness and discomfort a little. They don't make you more productive, and DeskBuddy won't pretend otherwise. The Evidence page shows the studies.

Permissions: alarms, storage, notifications, idle, offscreen. No access to the websites you visit.

## Privacy practices tab

- **Single purpose:** Reminds the user to take short movement, posture, eye-rest and water breaks during their workday, and runs optional focus sessions.
- **Permission justifications:**
  - `alarms`: wakes the extension every 30 seconds to check whether a reminder is due.
  - `storage`: saves the user's settings and local break history.
  - `notifications`: shows the reminder notification.
  - `idle`: detects when the user has stepped away, so the absence counts as a break and no reminder appears on return.
  - `offscreen`: plays an optional chime; service workers cannot play audio.
- **Remote code:** No, I am not using remote code. (The AI model and WebAssembly runtime are bundled in the package.)
- **Data usage:** Collects no user data. Tick nothing in the data categories.
- Certify: not sold to third parties; not used for unrelated purposes; not used for creditworthiness.

## Assets to prepare
- Icon 128×128: `public/icons/128.png` (512 px master in `store/icon-512.png`)
- Screenshots 1280×800: popup with the next break, the break window, a focus session, Options → Your body, the Evidence page
- Small promo tile 440×280 (optional)
