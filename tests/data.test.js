// What you typed stays yours, and numbers come out right (journaltext.js, creami.js, quickadd.js, sw.js)

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadApp, plain, ROOT } = require('./load.js');

// ---------- The journal day's text: nothing you wrote is lost, moved or changed ----------

const { context: j } = loadApp(['journaltext.js']);
const DAYS = ['', 'יום טוב', 'יום טוב.\nבערב סרט', ' יום. טוב!  ומשהו\n\nעוד\n', 'רצתי 3.5 ק״מ. היה כיף? כן…'];
const TYPED = ['דיברתי עם אחותי בערב.', 'דיברתי עם אחותי. היה כיף.', 'עלה $& או $1.'];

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

test('what you typed is all there, with the story or without it', () => {
  const typed = [{ id: '1', raw: 'הלכתי לים', text: 'הלכתי לים' }, { id: '2', raw: 'היה קר', text: 'היה קר', q: 'איך היה?' }];
  const day = { id: 'a', date: '2026-12-23', typed };
  assert.equal(j.dayText(day, undefined), 'הלכתי לים\nהיה קר');                                     // no answer from the server
  assert.equal(j.dayText(day, { text: 'סיפור.', lines: ['1'] }), 'סיפור.\nהיה קר');               // a line it doesn't have yet
  assert.equal(j.dayText(day, { text: 'סיפור.', lines: ['1', '2'] }), 'סיפור.');
  assert.equal(j.storyWaits(day, { text: 'סיפור.', lines: ['1'] }), true);
  assert.equal(j.storyWaits(day, { text: 'סיפור.', lines: ['1', '2'] }), false);
  assert.deepEqual(plain(j.ownLines(day)), [{ id: '1', text: 'הלכתי לים' }, { id: '2', text: 'היה קר', question: 'איך היה?' }]);
});

test('a text you changed by hand, and days from before, are shown as they are', () => {
  const story = { text: 'סיפור.', lines: [] };
  const mine = { id: 'a', date: '2026-12-23', mine: true, edited: 'שלי.', typed: [{ id: '1', raw: 'הלכתי לים', text: 'הלכתי לים.' }] };
  assert.equal(j.dayText(mine, story), 'שלי.\nהלכתי לים');                                         // not in it yet: under it
  assert.equal(j.dayText({ ...mine, typed: [{ ...mine.typed[0], placed: 'edited' }] }, story), 'שלי.');   // you took it out of the text
  assert.equal(plain(j.ownLines(mine))[0].text, 'הלכתי לים');
  const old = { id: 'a', date: '2026-12-01', happened: 'ישן. מאוד' };
  assert.equal(j.dayText(old, story), 'ישן. מאוד');
  assert.equal(j.dayText({ ...old, rewrite: true }, story), 'סיפור.');                              // you asked for one
  assert.deepEqual(plain(j.ownLines({ ...old, rewrite: true })), [{ text: 'ישן. מאוד' }]);          // your text is still there
});

test('the main photo you chose comes first, also when the server no longer picks it', () => {
  const { context: d } = loadApp(['journaldraft.js']);
  const draft = { photos: ['a', 'b', 'c'], best: 'c' };
  const order = entry => plain(d.dayPhotos(entry, draft)).map(photo => Object.entries(photo)[0].join(' '));
  assert.deepEqual(order({}), ['found c', 'found a', 'found b']);
  assert.deepEqual(order({ cover: 'b' }), ['found b', 'found c', 'found a']);
  assert.deepEqual(order({ photos: ['x', 'y'], cover: 'y' }), ['own y', 'own x', 'found c', 'found a', 'found b']);
  assert.deepEqual(order({ cover: 'z' }), ['found z', 'found c', 'found a', 'found b']);
});

test('automatic sentences from the first version are not taken for your words', () => {
  const day = { id: 'a', date: '2026-12-22', happened: 'הייתי בחיפה. רצתי. היה כיף.', auto: { where: 'הייתי בחיפה.' },
    typed: [{ id: '1', raw: 'רצתי', text: 'רצתי.' }] };
  assert.deepEqual(plain(j.ownLines(day)).map(line => line.text), ['היה כיף.', 'רצתי']);
});

test('a line added to the story is still seen after going back to your own text or an older date', () => {
  const typed = [{ id: '1', raw: 'היה קר', text: 'היה קר' }];
  assert.equal(j.dayText({ date: '2026-12-01', happened: 'ישן.', rewrite: false, typed }), 'ישן.\nהיה קר');
  assert.equal(j.dayText({ date: '2026-12-01', typed }), 'היה קר');
});

// ---------- The same day open on two devices ----------

const { context: k } = loadApp(['journaltext.js'], { Event: class {} });
const screen = { dispatchEvent: () => {} };

test('a screen where nothing was written takes the other device\'s text as it is; two texts are both kept', () => {
  for (const key of ['happened', 'edited']) {
    const saved = { [key]: 'היה כיף.', typed: [{ id: '1' }] };
    const stored = { [key]: 'היה ממש כיף.', typed: [{ id: '1' }, { id: '2' }] };
    const quiet = { saved: { ...saved }, draft: { ...saved, score: 7 } };
    k.joinStoredDay(quiet, stored, screen);
    assert.equal(quiet.draft[key], 'היה ממש כיף.');
    const wrote = { saved: { ...saved }, draft: { ...saved, [key]: 'היה כיף.\nמכאן.', typed: [{ id: '1' }, { id: '3' }] } };
    k.joinStoredDay(wrote, stored, screen);
    assert.equal(wrote.draft[key], 'היה כיף.\nמכאן.\nהיה ממש כיף.');
    assert.deepEqual(plain(wrote.draft.typed).map(line => line.id), ['1', '2', '3']);
    const removed = { saved: { ...saved }, draft: { ...saved, typed: [] } };
    k.joinStoredDay(removed, stored, screen);
    assert.deepEqual(plain(removed.draft.typed).map(line => line.id), ['2']);                              // only the one you took out
  }
});

test('a day changed by hand on the other device is shown that way here too', () => {
  const editor = { saved: { date: '2026-12-23' }, draft: { date: '2026-12-23', score: 7 } };
  k.joinStoredDay(editor, { date: '2026-12-23', mine: true, edited: 'שלי.' }, screen);
  assert.equal(k.dayText(editor.draft, { text: 'סיפור.' }), 'שלי.');
  const back = { saved: { mine: true, edited: 'שלי.' }, draft: { mine: false, edited: 'שלי.' } };       // changed here: stays
  k.joinStoredDay(back, { mine: true, edited: 'שלי.' }, screen);
  assert.equal(back.draft.mine, false);
});

test('a photo you take off the day stays off, yours or the server\'s, and undo has what it needs', () => {
  const { context: d } = loadApp(['journaldraft.js']);
  const draft = { photos: ['a', 'b', 'c'], best: 'c' };
  const ids = entry => plain(d.dayPhotos(entry, draft)).map(photo => photo.own || photo.found);
  const off = (entry, id) => ({ ...entry, ...plain(d.withoutPhoto(entry, id)) });
  assert.deepEqual(ids(off({}, 'c')), ['a', 'b']);
  assert.deepEqual(ids(off(off({}, 'c'), 'a')), ['b']);
  assert.deepEqual(off({ cover: 'b' }, 'b'), { cover: null, hiddenPhotos: ['b'] });     // the main one, found by the server
  assert.deepEqual(off({ photos: ['x', 'y'], cover: 'y' }, 'y'), { photos: ['x'], cover: null });
  assert.deepEqual(off({ photos: ['x'], cover: 'b' }, 'x'), { photos: [], cover: 'b' });   // another one's choice stays
  assert.deepEqual(off({ photos: ['x'], video: 'v' }, 'v'), { photos: ['x'], video: '' });
});

test('a new screen joins the entry that is already there: its photos, words and score stay', () => {
  const there = { id: 'a', date: '2026-12-23', photos: ['p1', 'p2'], people: ['דנה'], score: 8, mine: true, edited: 'נחמד.', typed: [{ id: 'y' }] };
  const editor = { id: null, draft: { date: '2026-12-23', photos: ['p3'], typed: [{ id: 'x' }] } };
  k.joinExistingDay(editor, there, screen);
  assert.equal(editor.id, 'a');
  assert.deepEqual(plain(editor.draft), { ...there, photos: ['p1', 'p2', 'p3'], typed: [{ id: 'y' }, { id: 'x' }] });
});

test('people and places: your own first, else what the server knows', () => {
  const { context: d, localStorage } = loadApp(['journaltext.js', 'journaldraft.js']);
  localStorage.setItem('journal-drafts', JSON.stringify({ since: '2026-01-01', days: { '2026-01-02': { places: ['חיפה'] } } }));
  const names = entry => plain(d.namesOf({ date: '2026-01-02', ...entry }, 'places'));
  const now = entry => plain(d.namesOf({ date: '2026-12-23', ...entry }, 'places', { places: ['חיפה'] }));
  assert.deepEqual(names({}), ['חיפה']);
  assert.deepEqual(now({ places: ['הים'] }), ['הים']);
  assert.deepEqual(now({ places: [] }), []);   // you removed it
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

// ---------- The shopping list: items by shop (food.js) ----------

test('shopping list: items with @shop sit under that shop, the rest first, ticked ones last', () => {
  const { context: f } = loadApp(['food.js'], { escapeHtml: s => s });
  assert.deepEqual(plain(f.splitShop('חימר @הום סנטר')), { name: 'חימר', shop: 'הום סנטר' });
  assert.deepEqual(plain(f.splitShop('חלב (עד 10 ₪)')), { name: 'חלב (עד 10 ₪)', shop: '' });
  const html = f.shopListInner('חימר @דרור\nחלב\n✓ דבק @דרור\nחוט @הום סנטר\nמכחול @דרור');
  const order = [...html.matchAll(/data-shop-line="(\d)"/g)].map(m => Number(m[1]));
  assert.deepEqual(order, [1, 0, 4, 3, 2]);              // each box still points at its own line
  assert.equal(html.split('shop-name').length - 1, 2);
  assert.ok(!html.includes('@'));
});

// ---------- A note without a title is still saved (editor.js) ----------

test('a note without a title is called by its first line; an empty one has no name', () => {
  const { context: e } = loadApp(['editor.js'], {
    fieldsFor: () => [{ key: 'title', type: 'title' }, { key: 'text', type: 'textarea' }],
  });
  assert.equal(e.titleFromContent('inbox', { text: '\n  - רעיון ראשון\nעוד אחד' }), 'רעיון ראשון');
  assert.equal(e.titleFromContent('inbox', { text: ' \n' }), '');
  assert.equal(e.titleFromContent('inbox', {}), '');
  assert.ok(e.titleFromContent('inbox', { text: 'א'.repeat(100) }).length <= 41);
});
