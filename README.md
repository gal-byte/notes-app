# notes-app

A personal notes app (installable PWA) in Hebrew: reminders, songs, movies, recipes and custom groups.
Plain HTML, CSS and JavaScript. Notes are kept on each device and synced through the home server; hosted free on GitHub Pages.

## Sync and notifications (2026-11-13)
- Notes are kept on each device **and** on the home server (`~/notify` on the server, `store.py`).
  `sync.js` syncs when the app opens, after every change and every minute; newer change wins,
  deletions spread. Works offline and catches up later. Needs Tailscale to reach the server.
- Reminders arrive as the app's own notifications (Web Push, `push.js` + `sw.js`), with
  "תזכיר בעוד שעה". Turn them on once per device in הגדרות וגיבוי. ntfy is only the fallback.
- Testing: set `localStorage.testServer` to a test sync server so tests don't touch real notes.

## Notes without a title (2026-12-29)
A new note used to be saved only once it had a title; text without one was silently dropped. Now its first line becomes the title
(and follows it until you write your own). A failed save shows a message and no longer blocks the next ones (`editor.js`).
The add box keeps text that wasn't added yet (`addDraft:` in localStorage, one per box) when you change screens or the app closes; it used to be wiped.
A link shared from another app only fills the box; if an earlier one still waits there, that one is saved first instead of being replaced.

## The look: pixel + cassette (2026-12-31, `pixel.css`)
Dark brown, 70s stripes, pixel icons, corners cut in steps. Always dark, also when the phone is in light mode.
- `pixel.css` loads last and holds colors, letters and shapes; `style.css`, `journal.css` and `food.css` still hold the layout.
  To see the old look, take its line out of `index.html` (the icons stay pixel).
- Fonts, saved in `fonts/`: **Handjet** (pixel letters) for titles, names and numbers, **Assistant** for anything long.
- Icons (`icons.js`) are 16x16 squares in one path. The big groups have a colored 14x14 picture in `icons/groups/`; a new
  picture also goes into `GROUP_PICTURES` and the file list in `sw.js`.
- Avoid here: round corners, shadows, glow, gradients that fade, pills, one accent color on black.

## Tests (2026-12-22, `tests/`)
`node --test tests/*.test.js` (Node only, nothing to install): merging and syncing notes, the journal day's text (nothing you wrote is lost or moved), a Creami
pint's numbers, quick add, and that every file in `index.html` is in the offline copy. Made-up notes, no network.
CSS: `style.css` (shared), then `journal.css`, `food.css` and `pixel.css` (the look); the order in `index.html` matters.

## The journal's day page (2026-12-22, `journal.js`, `journaltext.js`, `journaldraft.js`)
- Top to bottom: the date and a score badge (tap: 1-10), the best photo (the others open from it), a short **story**, at most
  one unusual thing, then: **להוסיף משהו** (anything about the day), the **question of the day** in a card (goes once answered) and
  a small **ציטוט** button that opens a line for a quote and who said it (saved as you type; not part of the story). Folded under **פרטי היום**: the plain facts, your own words as
  typed, and **עוד** (date, photos, video, people, places, recordings, workouts, food, movies, share, delete).
- A line from the first two boxes is saved as typed (`typed`) and never changed; the home server then writes
  the story again with it (notify `docs/journal.md`). **ביטול** takes the line out and brings the story before back.
- The story comes from the server and isn't in the entry. No connection: a line it doesn't have yet shows under it as typed, and
  goes in later by itself. Written in the evening (23:00; the hour is in settings),
  after you add something, and once more after midnight if something came late. Opened earlier, today shows what is known "עד עכשיו".
- **The main photo** (2026-12-23): open the photos and tap **להפוך לתמונה הראשית** (`cover` in the entry: one of yours or one the
  server found). It is also the day's picture in the list and the calendar. Until you choose: your first, else the server's pick.
- **Taking a photo off a day** (2026-12-27): open the photos, **להסיר מהיום** on the photo, with undo. One the server found is only
  hidden from the day (`hiddenPhotos` in the entry) and stays in the gallery.
- **Changed by hand** (just type in the story) = yours (`mine`, `edited`): from then on new lines are only added to it. Under עוד:
  write it again, the version before, or back to the automatic one (what you wrote by hand becomes one of your lines).
- Days before 2026-12-22 keep their own text. One that has old automatic sentences in it offers a story by button (`rewrite`), and back.
- **What goes to Anthropic** (automatically, from the server): that day's words, places, people, workouts, what you
  watched and mostly did on the PC. Never photos, positions, or numbers like steps and calories.
- Two devices: typed lines from both are kept; your own text is the newer one plus every sentence that is new in the other.
- A day becomes an entry when you add something, a score or a photo. The last days are kept on the device for offline.

## Recipe table (2026-11-24)
A recipe with a `table` field shows a "Cooking for Engineers" style table on top (`recipetable.js`):
ingredients down the first column, each step a cell spanning what it combines. The text is under
"עריכת הטבלה", one step per line: `1, 2 | מערבבים` (ingredient line numbers), `ש1` / `s1` = what
step 1 made. Claude's connector fills it; the servings scaler also scales the amounts in it.
Zoom (2026-11-25): − / + next to the title shrink or grow the table (45%–130%), ⤢ shrinks it to fit
the screen width. The zoom is kept on the device (localStorage `recipeTableZoom`) for all recipes.

## Food (2026-11-24, `food.js`)
- Meals go in your group **ארוחות**. The home server (notify `autofill`) adds a line
  "≈ 650 קל׳ · 28 ג׳ חלבון (הערכה)" to each meal note; the group shows today's total on top
  ("היום: 1,450 קל׳ · 82 ג׳ חלבון", and how many still wait for an estimate) and each row its numbers.
- The journal (יומן) entry shows that day's meals under "אוכל": "🍽 1,450 קל׳ · 82 ג׳ חלבון · 3 ארוחות"
  (meals by creation date; the daily target bars too, if set). Tap it to open ארוחות (2026-11-26, `mealsDayHtml`).
- Long-press the app icon → **מה אכלתי 📷** (`#/meal`): a new meal with the photo button highlighted
  (phones only open the camera after a tap). A meal that is only a photo is saved as "ארוחה 13:05".
- The note **🛒 רשימת קניות** (לא ממוין, written by Claude) shows its lines as checkboxes. Ticking moves an
  item to the bottom as "✓ חלב" in the text; the server's `shopping_list` ignores ✓ lines and drops them on
  its next change. The plain text is under "עריכת הרשימה".
  A line ending in "@shop" ("חימר @דרור") is shown under a heading with that shop (2026-12-28).

## Food hub (2026-11-25, `food.js`, `#/food`)
- Home shows one **אוכל** row (where מתכונים was) instead of separate מתכונים and ארוחות rows. Inside: today's
  total, "מה אכלתי?" (the box at the bottom adds a meal to ארוחות; **צילום ארוחה** opens `#/meal`), then rows for
  ארוחות, מתכונים and 🍳 מה יש במטבח (the note stays in לא ממוין; a row shows only if it exists).
  Back from ארוחות / מתכונים goes to the hub. Nothing is moved or renamed.
- Anywhere, typing "אכלתי שקשוקה" in the quick-add box saves a meal "שקשוקה" in ארוחות.
- Recipes filter by fixed categories instead of every tag: ארוחת בוקר, קינוחים, מרקים, סלטים, מאפים ולחמים,
  תוספות, עיקריות, אחר. Worked out from the tags and title (`RECIPE_CATEGORIES`); a tag that is exactly a
  category name wins, then keywords in the tags, then in the title. עיקריות is checked before תוספות (so
  "עוף עם אורז" is a main dish). To fix a recipe in the wrong category, give it a tag with the category's
  name. The tags themselves are unchanged.

## Meal picker (2026-11-26, `mealpicker.js`)
- A meal note has **מה אכלתי**: products with amounts, like a calorie-tracker app. Type "קוטג" → your own
  products first (a copy on the device, `localStorage` `myProducts`), then צמרת / Open Food Facts from the
  server (notify `foodapi`, README "Food"). Amount in grams or a serving ("2 × פרוסה"); **ברקוד** (camera on
  Android Chrome, else type the digits), **צילום תווית** (the server reads it once) or **מוצר חדש**.
- The list is the note's `foodItems`; the "≈" line follows its total. Items the server split from free text
  show "?" until **אישור**. Picked products teach the server your usual brand and amount for that word.

## A meal from a recipe (2026-11-26, `food.js`)
- Each row in מתכונים has a **+** (only when the group ארוחות exists). It opens a small form under the row:
  **כמה מנות אכלתי** (1 by default; 0.5 = חצי מנה) and **שינויים** (optional, e.g. "חצי מהשיבולת שועל, ובמקומה
  חצי בננה"). **הוספה** saves a meal with the recipe's title in ארוחות; its text says the portion, the changes and
  the recipe's servings and ingredients, so the server's estimate (notify `autofill`) counts the dish as changed.
  The message has **ביטול** (deletes the new meal). A second tap on + or ביטול closes the form.

## Ninja Creami (2026-12-02, `creami.js`, `#/creami`)
- The **קרימי** row in the food hub opens a grid of big flavor tiles (two to a row, about four on a phone
  screen; color by name, the photo if there is one), then the bases as chips. None of them show in מתכונים.
- A **base** is a recipe tagged "קרימי, בסיס" (its ingredients; **מנות** = pints it makes, empty = 1).
  A **flavor** is a recipe tagged קרימי with `creamiBase` (the base's id) and only its extras as ingredients.
- Adding: the "+ טעם חדש" tile → name, tap a saved base (the last one used is chosen), the extras. "+ בסיס חדש"
  under the grid. "קרימי: שם" (also "נינג׳ה:") in any quick-add box makes a flavor without a base.
- A flavor's page shows chips to change its base and **כל המצרכים** (the base's lines then its own), with
  "פיינט: … קל׳ · … ג׳ חלבון". Bases and flavors have the product picker (saved as `foodItems`): a pint = the
  base's products ÷ its pints + the flavor's. "(חלקי)" = the extras have no products yet.
- **אכלתי** on a tile: ¼ / ½ / ¾ / פיינט (the last choice remembered on the device) and **תוספות** ("2 פתי בר").
  Mix-ins used before show as chips, read from the "תוספות:" lines of past 🍦 meals in ארוחות.
  The meal is "🍦 שם · חצי פיינט". Fully counted and no mix-ins: saved already counted (scaled `foodItems` +
  "≈" line, no AI). Counted with mix-ins: the pint's numbers are written in, so the server keeps them and
  estimates only the mix-ins. Not counted: the base and the extras go in as text for the server's estimate.

## Confirming estimates (2026-11-26, `food.js`)
- A meal whose ≈ line still says "(הערכה)" has a small **✓** at the end of its row (no other row does). A tap =
  "the estimate is right": its `foodItems` become ok (an item with no productId is first saved as your own
  product via `/food/product`, or an own product of the same name is reused; if that fails, e.g. offline, nothing changes and a message says to try later),
  and "(הערכה)" is dropped; the numbers stay. The server then counts those products as your foods. No AI call.
  The message has **ביטול** (puts the note back). Wrong numbers: open the meal and fix them in the picker.
- `#/meals-check`: every estimated meal of the last 14 days, each with its ✓. The server (notify `autofill`)
  sends one notification opening it when meals wait 3+ days.

## Food: quick logging (2026-11-25, `food.js`)
- Hub layout (2026-11-26, decluttered): target bars (tap to edit; plain total when no target), then one row of two
  chips — **"N ארוחות היום"** (opens ארוחות, which has no hub row any more) and **צילום ארוחה** — then
  מתכונים / מטבח. The "שוב?" repeat chips were removed (clutter); recipes' + still adds a meal.
- **צילום ארוחה** opens the camera directly and saves "ארוחה 13:05" with the photo, staying on the hub (no
  editor). `#/meal` (app icon shortcut) is unchanged.
- The home **אוכל** row shows today's "1,450 קל׳ · 82 ג׳" (or "2 ארוחות היום" while waiting for estimates),
  and the item count when nothing is logged today.
- Daily target (2026-11-25): **🎯 יעד יומי** under today's total on the hub opens two boxes (calories, protein;
  empty = no target). Today's total, on the hub and in ארוחות, then shows two thin bars: "קל׳ 1,450 / 2,000 · עוד 550",
  "חלבון 82 / 120 ג׳ · עוד 38 ג׳". Calories over the target turn amber ("250 מעל"), protein reached shows ✓.
  Since 2026-11-26 it is the note "🎯 יעד יומי" in לא ממוין ("קלוריות: 2300" / "חלבון: 120"), so it syncs to every
  device and Claude can set it (connector tool `set_food_target`); editing the note by hand works too.
  localStorage `foodTarget` keeps a copy so the bars draw at once (and an older device-only target counts until a note exists).

## Home rows (2026-12-22)
Not on home: סדרות (a tab at the top of סרטים; still its own group, the TV hub reads it), ציטוטים (a tab in the journal) and
מתנות (comes back by itself if something is added to it). Quick add and the group lists still have all of them.
🛒 **רשימת קניות** has its own row after אוכל (2026-12-31, was inside the food hub), with how many things are left to buy.

## Studio (2026-12-31, `studio.js`, `#/studio`, `#/project/<id>`, `#/findings`)
Making projects as pixel pictures on shelves (the more color, the further along), and a cassette that opens a search over what
was learned. A tap on a project opens its page: photo, stage and one short next step, nothing else (the notes are Claude's). Things that were tried look warm, things only read or guessed are quiet. Read only, from notify's `GET /shelf`
(tailnet only), which gets it from the PC; see notify's `docs/health.md`. The last copy stays on the phone (`localStorage.shelf`).
**This repo is public: project names, pictures and findings never go in it.** A project without a picture is a closed box.

## Discover (2026-12-31, `discover.js`, `#/discover`, from the studio)
**לגלות**: six random works from the archives saved in רילס, other ones each time it opens (or with the button at the top). A tap
opens the archive at that work; a heart saves it in רעיונות with its picture and link, another tap takes it back. The home server
picks about 30 a day (`GET /discover`, notify's `docs/discover.md`); pictures load from the archives, without a referrer.
Nothing is kept except which of today's works were already shown (`localStorage.discoverSeen`).

## Server screen (2026-11-25, `dashboard.js`, `#/server`)
The shield at the top of home opens **שרת**: whether the home server's apps answer (and stopped containers,
TV hub, memory, disk), Claude on the server (last and next run of the קלוד to-do list, its result, changes
waiting for your OK with a **לפרוס** button), the קלוד list itself, today's Claude API spend, and the last
notifications and server alerts. Buttons: run the to-do list now, restart an app. Data comes from notify's
`GET /dashboard` (tailnet only, nothing kept offline); buttons `POST /dashboard/action` with an allowlisted
name only, and a host helper on the server runs them (see notify's README, "Claude Code on the server").
Layout (calm by default): one card (all good or the problems, Claude's next run, today's spend in shekels),
then only what needs you: a card per change waiting for approval (Claude's short Hebrew summary, the files,
אישור / דחייה), failing apps, the open קלוד items and the ones the server Claude finished on its own
(not ones done in a session with Gal). The rest is folded under פרטים and פעולות.

**"Claude now" bar** (top of home, `dashboard.js` `startClaudeNow`): one slim line with what Claude is doing:
idle (with the last run's result, a waiting question or a failure from the last 36 hours) / working on
"<note>" since <time> / a change waiting for your approval / Claude in a chat changing notes (last 15 minutes).
It polls notify's light `GET /dashboard/now` every 45 s while home is open and the app is in front, and is
hidden when the server doesn't answer. Tapping it opens `#/server`.
When the server Claude asked a question (an open קלוד note, not טופל / בעבודה, whose last line starts
"— Claude"; found in the app's own notes, so it works offline too, oldest first), the bar shows
"קלוד שואל: <question>" (it ranks below working and a waiting change, above chat and idle). Tapping it
opens a small panel instead: the note, the question, a box, and "שליחה" / "שליחה והרצה עכשיו". Sending
appends "— תשובה (date): <answer>" to the note (synced as usual); the second button also asks the server
to run the to-do list now (`run-todo`). The next run reads the answer and continues the request.

**"קלוד" button** (note page, next to שיתוף; `editor.js` `askClaude`): in the group קלוד it is a clear
"▶ הרצה עכשיו" pill right under the title instead (same action); it saves and syncs
the note, then asks the server to run the to-do list now (`run-todo`); the runner still takes the oldest open
note first, so the toast says how many are ahead. A note tagged בעבודה / טופל is not re-run (remove טופל to
run it again). In any other group it opens a new Claude chat (`https://claude.ai/new?q=…`, or the Claude app
if it takes the link) with the note's text (cut at 6000 characters).
