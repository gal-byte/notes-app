// What you typed stays yours, and numbers come out right (journaltext.js, creami.js, quickadd.js, sw.js)

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadApp, plain, ROOT } = require('./load.js');

// ---------- The journal day's text: nothing you wrote is lost, moved or changed ----------

const { context: j } = loadApp(['journaltext.js']);
const AUTO = [['where', 'הייתי בחיפה עם דנה.'], ['steps', 'עשיתי 5,000 צעדים.'], ['pc', 'הייתי שעה מול המחשב.']];
const DAYS = ['', 'יום טוב', 'יום טוב.\nבערב סרט', ' יום. טוב!  ומשהו\n\nעוד\n', 'רצתי 3.5 ק״מ. היה כיף? כן…'];
const TYPED = ['דיברתי עם אחותי בערב.', 'דיברתי עם אחותי. היה כיף.', 'עלה $& או $1.'];
const refresh = (text, auto, latest) => plain(j.refreshAuto(text, auto, latest));

test('a new sentence only adds: every place, and undo gives back exactly what was there', () => {
  for (const text of DAYS) {
    for (const sentence of TYPED) {
      for (let after = 0; after <= j.daySentences(text).length; after++) {
        const longer = j.insertSentence(text, after, sentence);
        assert.equal(longer.split(sentence).length, 2);
        assert.equal(j.takeOut(longer, sentence), text);
        const kept = plain(j.daySentences(longer)).map(s => s.text);
        const added = plain(j.daySentences(sentence)).map(s => s.text);
        kept.splice(after, added.length);
        assert.deepEqual(kept, plain(j.daySentences(text)).map(s => s.text));   // same sentences, same order
      }
      assert.equal(j.takeOut(j.appendLine(text, sentence), sentence), text);
    }
  }
});

test('the day fills itself, and later data changes only the automatic sentence', () => {
  const day = refresh('', {}, AUTO);
  assert.equal(day.text, 'הייתי בחיפה עם דנה. עשיתי 5,000 צעדים. הייתי שעה מול המחשב.');
  const mine = j.insertSentence(day.text, 1, 'דיברתי עם אחותי.');
  const later = refresh(mine, day.auto, [AUTO[0], ['steps', 'עשיתי 7,000 צעדים.'], ['meals', 'אכלתי סלט.'], AUTO[2]]);
  assert.equal(later.text, 'הייתי בחיפה עם דנה. דיברתי עם אחותי. עשיתי 7,000 צעדים. אכלתי סלט. הייתי שעה מול המחשב.');
  assert.deepEqual(refresh(later.text, later.auto, []), later);   // the server didn't answer: nothing changes
});

test('an automatic sentence you changed or deleted stays the way you left it', () => {
  const auto = Object.fromEntries(AUTO);
  const latest = [AUTO[0], ['steps', 'עשיתי 7,000 צעדים.'], AUTO[2]];
  for (const text of ['הייתי בחיפה עם דנה. עשיתי 5,000 צעדים וזה היה קשה. הייתי שעה מול המחשב.', 'הייתי בחיפה עם דנה.', '']) {
    assert.equal(refresh(text, auto, latest).text, text);
  }
  const inside = 'גם עשיתי 5,000 צעדים.';   // the same words inside your own sentence
  assert.equal(refresh(inside, auto, latest).text, inside);
  assert.equal(j.takeOut(inside, 'עשיתי 5,000 צעדים.'), inside);
});

test('text written with no data yet stays, after the automatic sentences', () => {
  assert.equal(refresh('יום טוב', {}, AUTO.slice(0, 1)).text, 'הייתי בחיפה עם דנה. יום טוב');
});

test('two devices: what each one wrote is kept, old automatic numbers are not added twice', () => {
  const base = 'עשיתי 5,000 צעדים.';
  const merged = j.mergeDayText(base, 'עשיתי 7,000 צעדים. מהטאבלט.', 'עשיתי 6,000 צעדים. מהטלפון.',
    [{ steps: 'עשיתי 6,000 צעדים.' }, { steps: base }, { steps: 'עשיתי 7,000 צעדים.' }]);
  assert.equal(merged, 'עשיתי 7,000 צעדים. מהטאבלט.\nמהטלפון.');
});

test('entries from before stay as they are', () => {
  assert.equal(j.isAutoDay({ id: 'a', date: '2026-12-01', happened: 'ישן' }), false);
  assert.equal(j.isAutoDay({ id: 'a', date: '2026-12-01', score: 7 }), false);
  assert.equal(j.isAutoDay({ id: 'a', date: '2026-12-23', auto: {}, happened: 'חדש' }), true);
  assert.equal(j.isAutoDay({ date: '2026-12-23' }), true);
});

// ---------- The same day open on two devices ----------

const { context: k } = loadApp(['journaltext.js'], { autoGrow: () => {}, Event: class {} });
const screen = () => { const box = { value: '' }; return { box, querySelector: () => box, dispatchEvent: () => {} }; };

test('a screen where nothing was written takes the other device\'s text as it is', () => {
  const saved = { happened: 'היה כיף.\nדברתי עם אחותי', typed: [{ id: '1', text: 'דברתי עם אחותי' }] };
  const stored = { happened: 'דיברתי עם אחותי. היה ממש כיף.', typed: [{ id: '1', text: 'דיברתי עם אחותי.' }] };
  for (const refreshedText of [undefined, 'עשיתי 5 צעדים. היה כיף.\nדברתי עם אחותי']) {
    const editor = { saved: { ...saved }, draft: { ...saved, score: 7 }, refreshedText };
    if (refreshedText) editor.draft.happened = refreshedText;
    k.joinStoredDay(editor, stored, screen());
    assert.equal(editor.draft.happened, stored.happened);
  }
  const editor = { saved: { ...saved }, draft: { ...saved, happened: `${saved.happened}\nמכאן.` } };
  k.joinStoredDay(editor, stored, screen());
  for (const line of ['מכאן.', 'היה ממש כיף.', 'היה כיף.']) assert.ok(editor.draft.happened.includes(line));   // both wrote: nothing is lost
});

test('a new screen joins the entry that is already there: its photos, words and score stay', () => {
  const there = { id: 'a', date: '2026-12-23', photos: ['p1', 'p2'], people: ['דנה'], score: 8, happened: 'הייתי בים. נחמד.', auto: { where: 'הייתי בים.' } };
  const editor = { id: null, draft: { date: '2026-12-23', photos: ['p3'], happened: 'הייתי בים. עשיתי 5 צעדים.\nמכאן.',
    auto: { where: 'הייתי בים.', steps: 'עשיתי 5 צעדים.' }, typed: [{ id: 'x', text: 'מכאן.' }] } };
  k.joinExistingDay(editor, there, screen());
  assert.equal(editor.id, 'a');
  assert.deepEqual(plain(editor.draft), { ...there, photos: ['p1', 'p2', 'p3'], happened: 'הייתי בים. נחמד.\nמכאן.', typed: [{ id: 'x', text: 'מכאן.' }] });
});

test('an old entry that is joined gets no automatic sentences', () => {
  const editor = { id: null, draft: { date: '2026-12-01', photos: [], score: 6, happened: 'עשיתי 5 צעדים.', auto: { steps: 'עשיתי 5 צעדים.' } } };
  k.joinExistingDay(editor, { id: 'a', date: '2026-12-01', happened: 'ישן', photos: ['p'] }, screen());
  assert.deepEqual(plain(editor.draft), { date: '2026-12-01', photos: ['p'], score: 6, happened: 'ישן', id: 'a' });
});

test('people and places: your own first, else what the server knows', () => {
  const { context: d, localStorage } = loadApp(['journaldraft.js']);
  localStorage.setItem('journal-drafts', JSON.stringify({ since: '2026-01-01', days: { '2026-01-02': { places: ['חיפה'] } } }));
  const names = entry => plain(d.namesOf({ date: '2026-01-02', ...entry }, 'places'));
  assert.deepEqual(names({}), ['חיפה']);
  assert.deepEqual(names({ places: ['הים'], auto: {} }), ['הים']);
  assert.deepEqual(names({ places: [], auto: {} }), []);   // you removed it
  assert.deepEqual(names({ places: [] }), ['חיפה']);        // an older entry with nothing in it
});

test('saving a journal day writes only what changed on this screen', () => {
  const { context: e } = loadApp(['editor.js']);
  const saved = { id: 'a', happened: 'ישן', score: 5 };
  assert.deepEqual(plain(e.changedFields({ ...saved, score: 7 }, saved)), { score: 7 });
});

// ---------- Ninja Creami: the logged pint's numbers ----------

const { context: c } = loadApp(['mealpicker.js', 'creami.js'], {
  parseTags: tags => (tags || '').split(',').map(t => t.trim()).filter(Boolean), INGREDIENTS_MAX: 600,
});

test('a pint with typed numbers is logged by its portion, with nothing left to estimate', () => {
  const meal = c.creamiMeal({ title: 'וניל', calories: '400', protein: '50' }, null, 0.5, '');
  assert.match(meal.text, /≈ 200 קל׳ · 25 ג׳ חלבון$/);
});

test("a pint from products: the base's share plus the flavor's own", () => {
  const base = { title: 'בסיס', servings: '2', foodItems: [{ name: 'חלב', grams: 1000, per: { kcal: 50, protein: 4 }, ok: true }] };
  const flavor = { title: 'שוקו', ingredients: 'קקאו', foodItems: [{ name: 'קקאו', grams: 10, per: { kcal: 400, protein: 20 }, ok: true }] };
  assert.deepEqual(plain(c.creamiPerPint(flavor, base)), { kcal: 290, protein: 22 });
  assert.match(c.creamiMeal(flavor, base, 1, '').text, /≈ 290 קל׳ · 22 ג׳ חלבון$/);
});

test('with mix-ins the pint stays exact and only they are left to estimate', () => {
  const meal = c.creamiMeal({ title: 'וניל', calories: '400', protein: '50' }, null, 1, 'עוגייה');
  assert.match(meal.text, /400/);
  assert.match(meal.text, /תוספות: עוגייה/);
  assert.doesNotMatch(meal.text, /≈/);
});

// ---------- Quick add ----------

test('quick add: date, time and group come out of the text, the rest is the title', () => {
  const { context: q } = loadApp(['quickadd.js'], {
    customGroups: () => [], mealsGroup: () => null, homePlaceIn: () => null, BUILT_IN_GROUPS: [], GROUPS: [],
  });
  const found = plain(q.analyzeQuickAdd('רופא מחר 10:00', null, new Date(2026, 0, 5, 9)));
  assert.equal(found.group, 'reminders');
  assert.deepEqual([found.fields.title, found.fields.date, found.fields.time], ['רופא', '2026-01-06', '10:00']);
});

// ---------- Offline ----------

test('every file index.html loads is in the offline copy (sw.js), and exists', () => {
  const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
  const used = [...read('index.html').matchAll(/<(?:script src|link rel="stylesheet" href)="([^"]+)"/g)].map(m => m[1]);
  const saved = [...read('sw.js').match(/APP_FILES = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  assert.ok(used.length > 25);
  assert.deepEqual(used.filter(file => !saved.includes(file)), []);
  assert.deepEqual(saved.filter(file => !fs.existsSync(path.join(ROOT, file))), []);
});
