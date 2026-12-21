# Pattern Jungle: Grade 6, Chapter 1 (Patterns in Mathematics)

Open `index.html` in Chrome or Edge (landscape).

- Preview mode: add `?review=1` to the address. It keeps separate progress and shows a "Reset preview" button. The header's Restart button clears the whole course, including submitted classes, and returns to the map (in a one-class package, to the start of that class).
- Story: a jungle trail to find the Sun Stone. Base Camp (Ci), Vine Bridge (C1), Totem Temple (C2), Stone Gate (Cc), Treasure Peak (Assessment).
- Play: drag a piece into a space, or tap the piece and then the space. A hand shows the gesture the first time.
- Each class moves from noticing a pattern, to solving with the guide's questions, to solving alone (three tries, stars). No solving method is shown up front.
- Hint swaps the progress bar for one short clue; a second press points at where to look (not in the assessment).
- The main button (Check, Submit, Next, Finish) stays locked until the answer is complete. A right answer goes straight to the next screen.
- The footer shows numbered steps; Hint swaps them for the next step (and lights it up) until the activity is used again; asking again adds a clue.
- The Sound icon switches the voice and the background music together.
- XP: 10, 7 or 5 for solving an activity on the first, second or third try, 2 for each guiding question, 5 for taking part in an assessment lock, the make task and the self-check. Paid once, cleared by Restart. It is separate from the marks sent to the LMS.
- Map: the five stops open in order; each unlocks when the one before is complete, and the parrot flies to it.
- Locking: a checked answer cannot be changed. A submitted class opens as a summary or report only; the only way to answer it again is to restart the whole course.
- Screen: title, Hint, Sound and Restart icons and logo on top; play area; Back, hint or progress bar, and Check or Next below.
- Voice: the device voice reads instructions, questions and hints after the first tap; the sound icon turns it off. To use recordings, follow `assets/audio/audio_script.txt`.

```
index.html
assets/  css/  js/  img/  audio/  fonts/
docs/    ASK_CHECKLIST.md, content_sheet.csv
tools/   test.js (answers and variants), build.js (audio script, content sheet), package.py (five class packages)
dist/    the five class packages
```
