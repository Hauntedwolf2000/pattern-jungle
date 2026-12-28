# Pattern Jungle: Grade 6, Chapter 1 (Patterns in Mathematics)

Open `index.html` in Chrome or Edge (landscape).

- Preview mode: add `?review=1` to the address. It keeps separate progress and shows a "Reset preview" button. The header's Restart button clears the whole course, including submitted classes, and returns to the map (in a one-class package, to the start of that class).
- Classes: Base Camp (Introduction), Vine Bridge (Number Patterns), Totem Temple (Picture Patterns), Stone Gate (Look Back), Treasure Peak (Final Challenge). In code and packages they keep the ids Ci, C1, C2, Cc and ASMT.
- Play: tap a piece to place it, or drag it. A hand shows the gesture the first time.
- Introduction: one idea per slide. Number and Picture Patterns: each idea is explained inside a working simulation (the voice explains, the child changes something, the simulation reacts, then one quick question), followed by Solve (three tries, stars). Solve screens show the working (jumps, counts, limits); the Final Challenge uses the textbook questions with fewer helpers.
- Hint swaps the progress bar for one short clue; a second press points at where to look (not in the assessment).
- The main button (Check, Submit, Next, Finish) stays locked until the answer is complete. A right answer goes straight to the next screen.
- The footer shows numbered steps; Hint swaps them for the next step (and lights it up) until the activity is used again; asking again adds a clue.
- The Sound icon switches the voice and the background music together.
- XP: 10, 7 or 5 for solving on the first, second or third try, 5 for each assessment lock, introduction, recap and self-check. Paid once, cleared by Restart. It is separate from the marks sent to the LMS. Each idea also wins its own charm.
- Map: the five stops open in order; each unlocks when the one before is complete, and the parrot flies to it.
- Locking: a checked answer cannot be changed. A submitted class opens as a summary or report only; the only way to answer it again is to restart the whole course.
- Screen: title, Hint, Sound and Restart icons and logo on top; play area; Back, hint or progress bar, and Check or Next below.
- Voice: every screen has a spoken guide, `assets/audio/<id>.mp3` (VoiceStudio voice "Mohitha"). It never repeats the text on screen and never comments on answers. The words are in `assets/js/guides.js`; after changing one, start VoiceStudio and run `node tools/make_voice.js "<VO_Studio folder>" Mohitha` (only changed lines are made again).

```
index.html
assets/  css/  js/  img/  audio/  fonts/
docs/    ASK_CHECKLIST.md, content_sheet.csv
tools/   test.js (answers and variants), build.js (audio script, content sheet), make_voice.js (voice clips), package.py (five class packages)
dist/    the five class packages
```
