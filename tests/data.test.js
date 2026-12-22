// What you typed stays yours, and numbers come out right (journaldraft.js, creami.js, quickadd.js, sw.js)

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadApp, plain, ROOT } = require('./load.js');

// ---------- The journal: your words + the automatic text ----------

const { context: j, localStorage } = loadApp(['journaldraft.js']);
const AUTO = 'הייתי בחיפה עם דנה. עשיתי 5,000 צעדים.';
const LATER = 'הייתי בחיפה עם דנה. עשיתי 7,000 צעדים.';
const OWN = 'יום טוב.\nבערב סרט';

test('the text is added after what you wrote, and undo takes only it away', () => {
  const both = j.combineText(OWN, '', AUTO);
  assert.equal(both, `${OWN}\n\n${AUTO}`);
  assert.equal(j.uncombineText(`${both} ועוד משהו`, AUTO, ''), `${OWN} ועוד משהו`);
  assert.equal(j.combineText('', '', AUTO), AUTO);
  assert.equal(j.uncombineText(AUTO, AUTO, ''), '');
});

test('added once: no button, and no second copy', () => {
  assert.equal(j.combineState(`${OWN}\n\n${AUTO}`, AUTO, AUTO), '');
  assert.equal(j.combineText(`${OWN}\n\n${AUTO}`, AUTO, AUTO), `${OWN}\n\n${AUTO}`);
});

test('a later version of the day replaces only the added text, and can be undone', () => {
  const before = `לפני\n\n${AUTO}\nאחרי`;
  assert.equal(j.combineState(before, AUTO, LATER), 'update');
  const after = j.combineText(before, AUTO, LATER);
  assert.equal(after, `לפני\n\n${LATER}\nאחרי`);
  assert.equal(j.uncombineText(after, LATER, AUTO), before);
});

test('added text you changed by hand is yours: never replaced, not offered again', () => {
  const edited = `${OWN}\n\nהייתי בחיפה עם דנה. היה כיף!`;
  assert.equal(j.combineState(edited, AUTO, LATER), '');
  assert.equal(j.combineText(edited, AUTO, LATER), edited);
  assert.equal(j.combineState('עשיתי 5,000 צעדים וזה היה קשה.', 'עשיתי 5,000 צעדים.', 'עשיתי 7,000 צעדים.'), '');
  assert.equal(j.combineState(OWN, AUTO, LATER), 'add');   // you deleted all of it
});

test('signs like $& in the text are just text', () => {
  assert.equal(j.combineText(`א\n\n${AUTO}`, AUTO, 'קניתי ב-$& ו-$1.'), 'א\n\nקניתי ב-$& ו-$1.');
});

test("places: your own first, else the ones the phone knew", () => {
  localStorage.setItem('journal-drafts', JSON.stringify({ since: '2026-01-01', days: { '2026-01-02': { places: ['חיפה'] } } }));
  assert.deepEqual(plain(j.placesOf({ date: '2026-01-02' })), ['חיפה']);
  assert.deepEqual(plain(j.placesOf({ date: '2026-01-02', places: ['הים'] })), ['הים']);
  assert.deepEqual(plain(j.placesOf({ date: '2026-01-03', places: [] })), []);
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
