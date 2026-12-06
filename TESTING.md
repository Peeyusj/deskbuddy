# Manual test checklist

Build with `npm run build`. Then open `chrome://extensions`, turn on Developer mode, click **Load unpacked** and choose `.output/chrome-mv3`. Pin the icon (puzzle piece → pin).

**Tip:** Options → Schedule & reminders → turn on **Test mode**. Reminders start right away on any day and at any hour (work days and hours are ignored). Every interval becomes 1 minute, snooze becomes 1 minute, and a "Quick test" focus preset (2 min focus / 1 min break) appears. The first reminder comes within about 1–2 minutes (Chrome checks alarms every 30 s). Turn it off when you're done.

**Windows: check this first.** If no notifications ever appear, Windows is probably hiding Chrome's notifications. Go to Settings › System › Notifications and turn on **Google Chrome** (or Microsoft Edge), and make sure **Do not disturb** is off. Or set Options → How reminders reach you → **Small window**, which doesn't use notifications at all.

To inspect state: on `chrome://extensions`, click **service worker** under DeskBuddy, then Application → Storage → Extension storage.

## 1. Install and setup
- [ ] On install, the welcome page opens in a new tab with an animated figure.
- [ ] **Use recommended settings** jumps straight to the notification check. **Set up in 1 minute** walks through Workday (with days) → Reminders → Check. "Continue" is disabled if no work day is selected.
- [ ] Check step: **Send test reminder** shows a notification. Answer **No** and you get the fix steps and the **Use a small window instead** option.
- [ ] The permissions card lists what it can and can't do. (Unpacked installs never show a permission prompt. From the store, Chrome shows "Display notifications" on install.)
- [ ] Finish. "Try a break now" opens the guided break window.
- [ ] Options → Schedule & reminders shows what you picked.

## 2. Daily session
- [ ] Auto mode on a work day: move the mouse. The popup shows "Day started HH:MM · ends HH:MM".
- [ ] Weekend, or outside fixed hours: the popup says why, and **Start now** starts a 2-hour session.
- [ ] **End day** ends it. The popup says "You ended your day" and no reminders come.
- [ ] Optional: set the PC clock to the next day after 04:00 and use the computer. A new day starts.

## 3. Reminders (Test mode on)
- [ ] About 1 minute after the day starts, one notification appears. Move and Water come together, merged.
- [ ] **Start break** (notification button, or clicking the notification) opens the break window, centred over Chrome.
- [ ] The figure animates, the instruction line changes with it, and the timer counts down by itself. With Move + Water, the next item starts automatically ("Up next").
- [ ] At the end: "Break done · That's your Nth break today", then the window closes after 5 s (**Keep this open** stops that). History logs it.
- [ ] **I'm done** at any point skips to the same screen. **Pause** (or Space) freezes the figure and the timer. **Swap** shows a different exercise. **How to do it** shows the written steps.
- [ ] Turn on the speaker icon: instructions are read aloud. An eye exercise ends with a soft bell.
- [ ] Options → How reminders reach you → **Small window**: the next reminder opens a window with Start break / Snooze / Skip instead of a notification.
- [ ] Same setting, Test mode on, start the **Quick test** focus preset: after ~2 min a "Block 1 of 2 done" window opens (Start break / Skip break, keep focusing); when the break ends it closes and a small "Break is over" window opens and closes itself after 15 s. No notifications at all.
- [ ] **Snooze** brings it back 1 minute later (5 minutes outside Test mode).
- [ ] **Skip** three times in a row: the popup offers a longer interval. Accepting it changes the setting.
- [ ] Close the break window with the X: it counts as skipped.
- [ ] Ignore a notification for 10 minutes: it is logged as "Missed" and rescheduled.
- [ ] Two reminders are never shown at once.

## 4. Away detection
- [ ] Lock the PC (Win+L) for more than 2 minutes, then unlock. History shows "Away (counted as a break)", the move timer restarts, and nothing pops up for 2 minutes.
- [ ] Lock for under 2 minutes: nothing changes.
- [ ] Leave the PC unlocked and don't touch it for 3 minutes (e.g. read a page): timers do **not** restart. Only 5+ minutes untouched counts.

## 5. Pause and quiet times
- [ ] **Pause 1 hour**: the popup shows "Until HH:MM". No reminders come. **Resume now** restores them.
- [ ] Add a quiet time covering now: no reminders until it ends.

## 6. Focus sessions
- [ ] Popup → Focus session → Quick test. The countdown runs, and Pause/Resume works.
- [ ] No reminder notifications appear during the block.
- [ ] When the block ends: a notification ("Block 1 of 2 done") with **Open break** and **Skip break**. The break window shows the held exercise and its countdown.
- [ ] When the break ends: "Break is over". When the session ends: "Focus session complete", plus a summary card in the popup and an entry in History.
- [ ] **End session** early gives an "ended" summary showing the minutes so far.
- [ ] Options → Focus sessions: create, edit, delete and start a custom session.

## 6b. Posture
- [ ] Popup shows four chips: Move, Posture, Eyes, Water. With defaults, Posture shows the same time as Move (it joins the move break).
- [ ] Test mode on: the first reminder includes a posture item at the end ("Posture reset" or "Stand and reset"); the window heading for a posture-only break says "Posture check".
- [ ] Options → Schedule & reminders: set Move to 90 min. The posture check now comes on its own ("Posture check · 20 seconds…").
- [ ] Popup shows "Check your desk setup" until the check is done; X hides it.
- [ ] Options → Body & posture → Desk setup check: six steps, each with a highlighted picture; Back works. The summary lists fixes for every "Not yet". Reload: the summary is still there. **Check again** restarts.
- [ ] Evidence tab has a "Posture and desk setup" topic.

## 7. Service worker resilience
- [ ] Open `chrome://serviceworker-internals`, find DeskBuddy and click **Stop**. Reminders and focus sessions continue on schedule, because state is stored as timestamps.
- [ ] Restart Chrome. Alarms are re-created and the day session continues.

## 8. On-device AI
- [ ] Break window → "Something sore or tired?". Type "my neck is stiff" and you get neck exercises. Pick one and it replaces the current exercise.
- [ ] Setup → "Anything bother you?" (or Options → Your body). Type "my lower back aches by evening and my eyes get dry" → **Understand** ticks Back and Eyes, and offers to turn on eye reminders. "I code 10 hours a day" ticks nothing and says so.
- [ ] With Neck ticked, most breaks show neck/shoulder exercises (the popup's Neck tile has a green ring).
- [ ] "Break done" screen → **Not for me** on an exercise. It never comes up again and appears in Options → Your body, where you can undo it. **Good** makes it come up more often.
- [ ] History → "Your week" shows a two-sentence summary. On Mondays the popup shows it too, and it can be dismissed.

## 9. Look and feel
- [ ] The popup's theme button cycles System → Light → Dark. Popup, break window, onboarding and options all follow, and there's no flash of the wrong theme on open.
- [ ] Options → Appearance offers the same choice. On System, switching Windows to dark mode switches the extension.
- [ ] Popup → Stretch now → **Neck** opens a neck exercise, **Eyes** an eye exercise. Afterwards the Today card's body map highlights the area.
- [ ] Every dropdown, time picker, checkbox and dialog is custom-styled (no native grey widgets), and everything clickable shows a pointer cursor.
- [ ] Turn on Soft chime, then **Play sample**. Reminders play the chime.

## 10. Day 21 check (the real test)
Ask 5 colleagues: **"Is it still installed, and did you turn any reminder off?"**
