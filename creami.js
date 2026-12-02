// ============================================================
// NINJA CREAMI (#/creami, 2026-12-02)
// Flavors as big tiles (two to a row, about four on a screen). Each flavor is
// a recipe tagged קרימי that points to a saved base (its creamiBase field) and
// lists only what it adds; its page shows everything together: base + extras.
// Bases are recipes tagged "קרימי, בסיס". None of them show in מתכונים.
//
//   - Adding a flavor: the "+" tile → name, tap a saved base, the extras. Quick.
//     "קרימי: שם" in any quick-add box makes a flavor without a base.
//   - Numbers: each base's and flavor's page has the product picker
//     (mealpicker.js, saved as foodItems). A pint = the base's products
//     (divided by the base's מנות = pints it makes, empty = 1) + the flavor's.
//   - "אכלתי" on a tile: how much of the pint, plus mix-ins ("2 פתי בר"). Fully
//     counted and no mix-ins: saved already counted (no AI). Otherwise the known
//     numbers are written in, so the server estimates only what's missing.
//   - Mix-ins used before show as chips (from the "תוספות:" lines of past 🍦
//     meals in ארוחות, so they're the same on every device).
// ============================================================

const CREAMI_TAG = 'קרימי';
const CREAMI_BASE_TAG = 'בסיס';
const CREAMI_MEAL_MARK = '🍦';
const CREAMI_PORTIONS = [0.25, 0.5, 0.75, 1];
const CREAMI_MIXIN_CHIPS = 8;
const CREAMI_TINTS = ['pink', 'amber', 'violet', 'teal', 'orange', 'sky', 'green', 'rose'];
const CREAMI_WORDS = {
  title: 'קרימי',
  pickTitle: 'מה יש בפיינט (לחישוב קלוריות)',
  pickBase: 'מה יש בבסיס (לחישוב קלוריות)',
  pickExtras: 'מה הטעם מוסיף (לחישוב קלוריות)',
  ate: 'אכלתי',
  howMuch: 'כמה אכלתי',
  portion: p => ({ 0.25: 'רבע פיינט', 0.5: 'חצי פיינט', 0.75: '¾ פיינט', 1: 'פיינט שלם' }[p] || `${p} פיינט`),
  portionChip: p => ({ 0.25: '¼', 0.5: '½', 0.75: '¾', 1: 'פיינט' }[p] || String(p)),
  mixins: 'תוספות (לא חובה)',
  mixinsHint: 'למשל: 2 פתי בר, כף חמאת בוטנים',
  mixinsLine: text => `תוספות: ${text}`,
  saveMeal: 'הוספה לארוחות',
  cancel: 'ביטול',
  numbers: (kcal, protein) => `${kcal} קל׳ · ${protein} ג׳`,
  perPint: (kcal, protein) => `פיינט: ${kcal} קל׳ · ${protein} ג׳ חלבון`,
  baseLine: (portion, title, kcal, protein) => `${portion} ${title}: ${kcal} קל׳ · ${protein} ג׳ חלבון`,
  fromRecipe: (portion, title) => `${portion} קרימי "${title}"`,
  ingredients: 'מצרכים לפיינט',
  newFlavor: 'טעם חדש',
  newBase: 'בסיס חדש',
  bases: 'בסיסים',
  name: 'שם',
  flavorHint: 'למשל: שוקולד בוטנים',
  baseHint: 'למשל: בסיס חלבון',
  base: 'הבסיס',
  noBase: 'בלי בסיס',
  extras: 'מה עוד נכנס',
  extrasHint: 'מצרך בכל שורה, למשל: 2 כפות קקאו',
  baseIngredients: 'המצרכים',
  baseIngredientsHint: 'מצרך בכל שורה, למשל: 400 מ״ל חלב',
  allIngredients: 'מצרכים',
  change: 'החלפה',
  more: 'מוצרים, תמונה ועוד',
  pints: 'כמה פיינטים יוצא',
  kcalWord: 'קל׳',
  proteinWord: 'ג׳ חלבון',
  perPintWord: 'לפיינט',
  fromBase: name => `מהבסיס "${name}"`,
  baseGone: 'הבסיס נמחק',
  save: 'שמירה',
  saved: name => `נשמר: ${escapeHtml(name)}`,
  noBasesYet: 'עוד אין בסיסים. אפשר להוסיף אחד כאן, או לשמור בלי.',
  logged: title => `נוסף לארוחות: ${escapeHtml(title)}`,
  failed: 'לא נשמר. אפשר לנסות שוב.',
};

// ---------- What is what ----------

function isCreamiRecipe(group, draft) {
  return group === 'recipes' && parseTags(draft?.tags).includes(CREAMI_TAG);
}

function isCreamiBase(group, draft) {
  return isCreamiRecipe(group, draft) && parseTags(draft.tags).includes(CREAMI_BASE_TAG);
}

function isCreamiFlavor(group, draft) {
  return isCreamiRecipe(group, draft) && !isCreamiBase(group, draft);
}

async function creamiAll() {
  const all = (await getItemsInGroup('recipes')).filter(item => isCreamiRecipe('recipes', item));
  return {
    flavors: all.filter(item => !isCreamiBase('recipes', item)),
    bases: all.filter(item => isCreamiBase('recipes', item)),
  };
}

const creamiLines = text => (text || '').split('\n').map(line => line.trim()).filter(Boolean);
const creamiFood = item => (Array.isArray(item?.foodItems) ? item.foodItems.filter(x => x && typeof x === 'object') : []);

// How many pints a base makes ("מנות"), 1 when empty
function creamiPints(recipe) {
  const n = Number(String(recipe?.servings || '').replace(',', '.').match(/[\d.]+/)?.[0]);
  return n > 0 ? n : 1;
}

// The products of one pint: the base's share plus the flavor's own, each recounted
function creamiPintItems(flavor, base) {
  const scale = (items, factor) => items.map(x => {
    const scaled = { ...x, grams: Math.round((x.grams || 0) * factor * 10) / 10 };
    if (x.unit) scaled.count = Math.round((x.count || 0) * factor * 100) / 100;
    return { ...scaled, ...itemNumbers(scaled) };
  });
  return [...(base ? scale(creamiFood(base), 1 / creamiPints(base)) : []), ...scale(creamiFood(flavor), 1)];
}

// Numbers typed on the page (the two boxes under the name): a whole pint's, or null
function creamiTyped(recipe) {
  const num = value => Number(String(value ?? '').replace(',', '.').match(/[\d.]+/)?.[0]) || 0;
  const kcal = num(recipe?.calories);
  return kcal > 0 ? { kcal, protein: num(recipe?.protein) } : null;
}

// A base without products but with typed numbers: those count for its pint
const creamiBaseTyped = base => (base && !creamiFood(base).length ? creamiTyped(base) : null);

// Are the pint's numbers all known? Typed ones, or a base and the flavor's extras with numbers
function creamiCounted(flavor, base) {
  if (creamiTyped(flavor)) return true;
  const baseOk = !base || creamiFood(base).length > 0 || !!creamiBaseTyped(base);
  const extrasOk = creamiFood(flavor).length > 0 || !creamiLines(flavor.ingredients).length;
  return baseOk && extrasOk && !!creamiPerPint(flavor, base);
}

// One pint's numbers, or null when there are none yet. Typed numbers win (they're the whole pint);
// otherwise the products (the base's share + the flavor's), plus a base's typed numbers. A base alone: per pint of it.
function creamiPerPint(flavor, base) {
  const typed = creamiTyped(flavor);
  if (typed) return typed;
  const items = creamiPintItems(flavor, base);
  const baseTyped = creamiBaseTyped(base);
  if (!items.length && !baseTyped) return null;
  const total = items.length ? itemsTotal(items) : { kcal: 0, protein: 0 };
  if (!baseTyped) return total;
  return { kcal: total.kcal + baseTyped.kcal, protein: Math.round((total.protein + baseTyped.protein) * 10) / 10 };
}

// The meal for "אכלתי": { title, text, foodItems? }
function creamiMeal(flavor, base, portion, mixins) {
  const name = (flavor.title || '').trim() || CREAMI_WORDS.title;
  const words = CREAMI_WORDS.portion(portion);
  const title = `${CREAMI_MEAL_MARK} ${name} · ${words}`;
  const counted = creamiCounted(flavor, base);
  if (counted && !mixins && (creamiTyped(flavor) || creamiBaseTyped(base))) {
    // Typed numbers: the meal gets its "≈" line straight away (nothing for the server to estimate)
    const per = creamiPerPint(flavor, base);
    return { title, text: `${CREAMI_WORDS.fromRecipe(words, name)}\n≈ ${Math.round(per.kcal * portion)} קל׳ · ${
      Math.round(per.protein * portion * 10) / 10} ג׳ חלבון` };
  }
  if (counted && !mixins) {
    const foodItems = creamiPintItems(flavor, base).map(x => {
      const scaled = { ...x, grams: Math.round(x.grams * portion * 10) / 10 };
      if (x.unit) scaled.count = Math.round((x.count || 0) * portion * 100) / 100;
      return { ...scaled, ...itemNumbers(scaled) };
    });
    return { title, text: textWithTotal('', foodItems), foodItems };
  }
  const lines = [];
  if (counted) {
    const per = creamiPerPint(flavor, base);
    lines.push(CREAMI_WORDS.baseLine(words, name, Math.round(per.kcal * portion), Math.round(per.protein * portion)));
  } else {
    lines.push(CREAMI_WORDS.fromRecipe(words, name));
    const baseLines = base ? creamiLines(base.ingredients).join(' · ') : '';
    const own = creamiLines(flavor.ingredients).join(' · ');
    const pints = base ? creamiPints(base) : 1;
    if (baseLines) lines.push(`הבסיס${pints > 1 ? ` (ל-${pints} פיינטים)` : ''}: ${baseLines.slice(0, INGREDIENTS_MAX)}`);
    if (own) lines.push(`${base ? 'הטעם מוסיף לפיינט' : CREAMI_WORDS.ingredients}: ${own.slice(0, INGREDIENTS_MAX)}`);
  }
  if (mixins) lines.push(CREAMI_WORDS.mixinsLine(mixins));
  return { title, text: lines.join('\n') };
}

// The mix-ins of past Creami meals, most used first: ["2 פתי בר", "כף חמאת בוטנים"]
function creamiMixinsUsed(meals) {
  const counts = new Map();
  for (const meal of meals) {
    if (!(meal.title || '').startsWith(CREAMI_MEAL_MARK)) continue;
    const line = (meal.text || '').split('\n').find(l => l.trim().startsWith('תוספות:'));
    if (!line) continue;
    for (const part of line.replace(/^\s*תוספות:\s*/, '').split(',')) {
      const mixin = part.trim().replace(/\s+/g, ' ');
      if (mixin) counts.set(mixin, (counts.get(mixin) || 0) + 1);
    }
  }
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, CREAMI_MIXIN_CHIPS).map(([mixin]) => mixin);
}

// The same flavor keeps the same color
function creamiTint(name) {
  let hash = 0;
  for (const ch of name || '') hash = (hash * 31 + ch.codePointAt(0)) >>> 0;
  return CREAMI_TINTS[hash % CREAMI_TINTS.length];
}

// ---------- The page: the tiles ----------

let creamiState = { flavors: [], bases: [] };   // what the page shows, for the sheets
const creamiBaseOf = flavor => creamiState.bases.find(b => b.id === flavor.creamiBase) || null;

async function creamiScreen() {
  creamiState = await creamiAll();
  const { flavors, bases } = creamiState;
  const tiles = sortItems(flavors, 'abc').map(flavor => {
    const base = creamiBaseOf(flavor);
    const per = creamiPerPint(flavor, base);
    const cover = flavor.photo ? `<img class="creami-photo" src="${photoUrl(flavor.photo)}" alt="">` : '';
    return `<a class="creami-tile t-${creamiTint(flavor.title)}${cover ? ' with-photo' : ''}" href="#/item/${escapeHtml(flavor.id)}">
      ${cover}<span class="creami-icon" aria-hidden="true">${CREAMI_MEAL_MARK}</span>
      <span class="creami-name" dir="auto">${escapeHtml(flavor.title || CREAMI_WORDS.title)}</span>
      ${base ? `<span class="creami-base" dir="auto">${escapeHtml(base.title)}</span>` : ''}
      ${per ? `<span class="creami-numbers">${CREAMI_WORDS.numbers(bigNumber(per.kcal), bigNumber(per.protein))}</span>` : ''}
      ${mealsGroup() ? `<span class="pill-button creami-ate" role="button" tabindex="0" data-creami-ate="${escapeHtml(flavor.id)}">${CREAMI_WORDS.ate}</span>` : ''}
    </a>`;
  });
  tiles.push(`<button type="button" class="creami-tile creami-add" data-creami-new="flavor">${icon('plus')}<span class="creami-name">${CREAMI_WORDS.newFlavor}</span></button>`);
  const baseChips = sortItems(bases, 'abc').map(base =>
    `<a class="chip" href="#/item/${escapeHtml(base.id)}" dir="auto">${escapeHtml(base.title)}</a>`).join('');
  return `<div class="creami-grid">${tiles.join('')}</div>
    ${sectionLabel(CREAMI_WORDS.bases)}
    <div class="meal-chips creami-bases">${baseChips}<button type="button" class="chip" data-creami-new="base">+ ${CREAMI_WORDS.newBase}</button></div>
    <div class="creami-sheet" id="creami-sheet" hidden></div>`;
}

function creamiLastBase() {
  try { return localStorage.getItem('creamiBase') || ''; } catch { return ''; }
}

function creamiPortionStart() {
  try {
    const saved = Number(localStorage.getItem('creamiPortion'));
    return CREAMI_PORTIONS.includes(saved) ? saved : 1;
  } catch {
    return 1;
  }
}

function creamiBaseChipsHtml(bases, chosen) {
  return [['', CREAMI_WORDS.noBase], ...sortItems(bases, 'abc').map(b => [b.id, b.title])].map(([id, name]) =>
    `<button type="button" class="chip${id === chosen ? ' selected' : ''}" data-creami-pick-base="${escapeHtml(id)}" dir="auto">${escapeHtml(name)}</button>`).join('');
}

function creamiNewFlavorHtml() {
  const last = creamiLastBase();
  const chosen = creamiState.bases.some(b => b.id === last) ? last : (creamiState.bases.length === 1 ? creamiState.bases[0].id : '');
  return `<form class="creami-form" data-creami-save="flavor">
    <h3>${CREAMI_WORDS.newFlavor}</h3>
    <input type="text" name="title" dir="auto" autocomplete="off" required placeholder="${CREAMI_WORDS.flavorHint}" aria-label="${CREAMI_WORDS.name}">
    <span class="field-label">${CREAMI_WORDS.base}</span>
    <input type="hidden" name="base" value="${escapeHtml(chosen)}">
    <div class="meal-chips">${creamiBaseChipsHtml(creamiState.bases, chosen)}</div>
    ${creamiState.bases.length ? '' : `<p class="field-hint">${CREAMI_WORDS.noBasesYet}</p>`}
    <label class="field-label">${CREAMI_WORDS.extras}
      <textarea name="ingredients" dir="auto" rows="3" placeholder="${CREAMI_WORDS.extrasHint}"></textarea></label>
    ${creamiSheetButtons(CREAMI_WORDS.save)}
  </form>`;
}

function creamiNewBaseHtml() {
  return `<form class="creami-form" data-creami-save="base">
    <h3>${CREAMI_WORDS.newBase}</h3>
    <input type="text" name="title" dir="auto" autocomplete="off" required placeholder="${CREAMI_WORDS.baseHint}" aria-label="${CREAMI_WORDS.name}">
    <label class="field-label">${CREAMI_WORDS.baseIngredients}
      <textarea name="ingredients" dir="auto" rows="4" placeholder="${CREAMI_WORDS.baseIngredientsHint}"></textarea></label>
    ${creamiSheetButtons(CREAMI_WORDS.save)}
  </form>`;
}

function creamiAteHtml(flavor, mixins) {
  const start = creamiPortionStart();
  const portions = CREAMI_PORTIONS.map(p => `<button type="button" class="chip${p === start ? ' selected' : ''}" data-creami-portion="${p}"
    aria-label="${CREAMI_WORDS.portion(p)}">${CREAMI_WORDS.portionChip(p)}</button>`).join('');
  const chips = mixins.map(m => `<button type="button" class="chip" data-creami-mixin="${escapeHtml(m)}">+ ${escapeHtml(m)}</button>`).join('');
  return `<form class="creami-form" data-creami-save="meal" data-flavor="${escapeHtml(flavor.id)}">
    <h3 dir="auto">${CREAMI_MEAL_MARK} ${escapeHtml(flavor.title)}</h3>
    <input type="hidden" name="portion" value="${start}">
    <div class="meal-chips creami-portions"><span>${CREAMI_WORDS.howMuch}</span> ${portions}</div>
    <label class="field-label">${CREAMI_WORDS.mixins}
      <input type="text" name="mixins" dir="auto" autocomplete="off" placeholder="${CREAMI_WORDS.mixinsHint}"></label>
    ${chips ? `<div class="meal-chips">${chips}</div>` : ''}
    ${creamiSheetButtons(CREAMI_WORDS.saveMeal)}
  </form>`;
}

function creamiSheetButtons(save) {
  return `<span class="add-meal-buttons">
      <button type="submit" class="pill-button">${icon('plus', 'inline')} ${save}</button>
      <button type="button" class="pill-button" data-creami-close>${CREAMI_WORDS.cancel}</button>
    </span>`;
}

// An open sheet is one step in the history (same address), so the phone's back
// button closes it instead of leaving the page.
function openCreamiSheet(html) {
  const sheet = document.getElementById('creami-sheet');
  if (!sheet) return;
  sheet.innerHTML = html;
  sheet.hidden = false;
  if (!history.state?.sheet) history.pushState({ ...history.state, sheet: true }, '');
  sheet.querySelector('input[type=text]')?.focus();
}

function hideCreamiSheet() {
  const sheet = document.getElementById('creami-sheet');
  if (sheet) { sheet.hidden = true; sheet.innerHTML = ''; }
}

function closeCreamiSheet() {
  hideCreamiSheet();
  if (history.state?.sheet) history.back();   // take the sheet's step away again
}

window.addEventListener('popstate', () => {
  if (!history.state?.sheet) hideCreamiSheet();
});

function creamiSheetOpen() {
  return !!document.querySelector('#creami-sheet:not([hidden])');
}

async function openCreamiAte(flavorId) {
  const flavor = creamiState.flavors.find(f => f.id === flavorId);
  if (!flavor) return;
  const meals = mealsGroup();
  const mixins = meals ? creamiMixinsUsed(await getItemsInGroup(meals.id)) : [];
  openCreamiSheet(creamiAteHtml(flavor, mixins));
}

// Choosing one chip of a row (base, portion): it's marked and its value goes in the hidden box
function creamiChoose(form, chip, attr, field) {
  form.querySelectorAll(`[${attr}]`).forEach(b => b.classList.toggle('selected', b === chip));
  form.elements[field].value = chip.getAttribute(attr);
  haptic(5);
}

document.addEventListener('click', event => {
  const ate = event.target.closest('[data-creami-ate]');
  if (ate) {
    event.preventDefault();   // the button sits inside the flavor's tile link
    event.stopPropagation();
    haptic(5);
    openCreamiAte(ate.dataset.creamiAte);
    return;
  }
  const add = event.target.closest('[data-creami-new]');
  if (add) {
    haptic(5);
    openCreamiSheet(add.dataset.creamiNew === 'base' ? creamiNewBaseHtml() : creamiNewFlavorHtml());
    return;
  }
  if (event.target.closest('[data-creami-close]')) { closeCreamiSheet(); return; }
  if (event.target.id === 'creami-sheet') { closeCreamiSheet(); return; }   // a tap outside the form
  const form = event.target.closest('.creami-form');
  if (!form) return;
  const base = event.target.closest('[data-creami-pick-base]');
  if (base) { creamiChoose(form, base, 'data-creami-pick-base', 'base'); return; }
  const portion = event.target.closest('[data-creami-portion]');
  if (portion) { creamiChoose(form, portion, 'data-creami-portion', 'portion'); return; }
  const mixin = event.target.closest('[data-creami-mixin]');
  if (mixin) {
    const box = form.elements.mixins;
    const have = box.value.split(',').map(s => s.trim()).filter(Boolean);
    if (!have.includes(mixin.dataset.creamiMixin)) have.push(mixin.dataset.creamiMixin);
    box.value = have.join(', ');
    mixin.disabled = true;
    haptic(5);
  }
}, true);

document.addEventListener('keydown', event => {
  const button = event.target.closest?.('[data-creami-ate]');
  if (!button || (event.key !== 'Enter' && event.key !== ' ')) return;
  event.preventDefault();
  openCreamiAte(button.dataset.creamiAte);
});

document.addEventListener('submit', async event => {
  const form = event.target.closest('.creami-form');
  if (!form) return;
  event.preventDefault();
  const submit = form.querySelector('[type=submit]');
  if (submit.disabled) return;
  submit.disabled = true;   // nothing twice from a double tap
  try {
    const kind = form.dataset.creamiSave;
    if (kind === 'meal') {
      const meals = mealsGroup();
      const flavor = await getItem(form.dataset.flavor);
      if (!meals || !flavor) return;
      const base = flavor.creamiBase ? await getItem(flavor.creamiBase) : null;
      const portion = CREAMI_PORTIONS.includes(Number(form.elements.portion.value)) ? Number(form.elements.portion.value) : 1;
      const mixins = form.elements.mixins.value.split(',').map(s => s.trim().replace(/\s+/g, ' ')).filter(Boolean).join(', ');
      try { localStorage.setItem('creamiPortion', String(portion)); } catch { /* not important */ }
      const item = await addItem(meals.id, creamiMeal(flavor, base, portion, mixins));
      closeCreamiSheet();
      loggedToast(CREAMI_WORDS.logged(item.title), item);
      return;
    }
    const title = form.elements.title.value.trim().replace(/\s+/g, ' ');
    if (!title) return;
    const fields = { title, ingredients: form.elements.ingredients.value.trim() };
    if (kind === 'base') {
      fields.tags = `${CREAMI_TAG}, ${CREAMI_BASE_TAG}`;
    } else {
      fields.tags = CREAMI_TAG;
      if (form.elements.base.value) fields.creamiBase = form.elements.base.value;
      try { localStorage.setItem('creamiBase', form.elements.base.value); } catch { /* not important */ }
    }
    const item = await addItem('recipes', fields);
    haptic();
    closeCreamiSheet();
    await showScreen(true);
    showToast(CREAMI_WORDS.saved(title), {
      action: TEXT.undo,
      onAction: async () => { await deleteItem(item.id); showScreen(true); },
    });
  } catch {
    showToast(CREAMI_WORDS.failed);
  } finally {
    submit.disabled = false;
  }
});

// ---------- A flavor's (or base's) page ----------
// Kept calm (2026-12-02, "very cluttered for no reason"): the name, one line with the
// pint's numbers, the base as one line (tap to change), the ingredients as one list
// (the base's lines dimmed, then the flavor's own box), the steps. The product picker
// for the numbers, photo, recording, tags and group fold away under "עוד".

let creamiPageBases = [];

async function loadCreamiPage(item) {
  creamiPageBases = isCreamiFlavor(item.group, item) ? (await creamiAll()).bases : [];
}

const creamiPageBase = draft => creamiPageBases.find(b => b.id === draft.creamiBase) || null;

// The pint's numbers worked out from products (and the base), ignoring what's typed in the boxes
function creamiWorkedOut(draft) {
  const untyped = { ...draft, calories: '', protein: '' };
  return isCreamiBase('recipes', draft) ? creamiPerPint({}, untyped) : creamiPerPint(untyped, creamiPageBase(draft));
}

// Two boxes under the name: a pint's calories and protein. Typed numbers count; empty boxes show
// (in grey) what the products work out to, when there are any.
function creamiNumbersHtml(draft) {
  const auto = creamiWorkedOut(draft);
  const box = (key, value, hint, word) => `<label class="creami-number">
      <input type="text" inputmode="decimal" data-key="${key}" dir="ltr" value="${escapeHtml(value || '')}" placeholder="${hint}">
      <span>${word}</span></label>`;
  return `<div class="creami-numbers-edit">
    ${box('calories', draft.calories, auto ? bigNumber(auto.kcal) : '—', CREAMI_WORDS.kcalWord)}
    ${box('protein', draft.protein, auto ? bigNumber(auto.protein) : '—', CREAMI_WORDS.proteinWord)}
    <span class="creami-per-word">${CREAMI_WORDS.perPintWord}</span>
  </div>`;
}

// Only the grey hints change while you type (redrawing the boxes would close the keyboard)
function creamiNumbersRefresh(form, draft) {
  const auto = creamiWorkedOut(draft);
  const kcal = form.querySelector('.creami-numbers-edit [data-key="calories"]');
  const protein = form.querySelector('.creami-numbers-edit [data-key="protein"]');
  if (kcal) kcal.placeholder = auto ? bigNumber(auto.kcal) : '—';
  if (protein) protein.placeholder = auto ? bigNumber(auto.protein) : '—';
}

function creamiBaseLinesHtml(draft) {
  const base = creamiPageBase(draft);
  if (draft.creamiBase && !base) return `<p class="field-hint">${CREAMI_WORDS.baseGone}</p>`;
  const lines = base ? creamiLines(base.ingredients) : [];
  return lines.length ? `<ul class="creami-base-lines">${lines.map(l => `<li dir="auto">${escapeHtml(l)}</li>`).join('')}</ul>` : '';
}

function creamiBaseNameHtml(draft) {
  const base = creamiPageBase(draft);
  return escapeHtml(base ? base.title : CREAMI_WORDS.noBase);
}

function creamiEditorHtml(draft) {
  const fields = fieldsFor('recipes');
  const field = key => fields.find(f => f.key === key);
  const isBase = isCreamiBase('recipes', draft);
  const groupOptions = GROUPS.map(g =>
    `<option value="${g.id}" ${g.id === 'recipes' ? 'selected' : ''}>${groupTitle(g)}</option>`).join('');
  const ingredients = isBase
    ? fieldHtml({ ...field('ingredients'), label: CREAMI_WORDS.baseIngredients }, draft.ingredients)
    : `<div class="creami-flavor">
        <input type="hidden" data-key="creamiBase" value="${escapeHtml(draft.creamiBase || '')}">
        <details class="creami-base-pick">
          <summary><span class="field-label">${CREAMI_WORDS.base}</span>
            <span class="creami-base-name" id="creami-base-name" dir="auto">${creamiBaseNameHtml(draft)}</span>
            <span class="creami-change">${CREAMI_WORDS.change}</span></summary>
          <div class="meal-chips">${creamiBaseChipsHtml(creamiPageBases, draft.creamiBase || '')}</div>
        </details>
        <span class="field-label">${CREAMI_WORDS.allIngredients}</span>
        <div id="creami-base-lines">${creamiBaseLinesHtml(draft)}</div>
        <label class="text-block creami-extras">
          <textarea data-key="ingredients" dir="auto" rows="2" placeholder="${CREAMI_WORDS.extrasHint}">${escapeHtml(draft.ingredients)}</textarea></label>
      </div>`;
  return `
    <form class="editor creami-editor" id="editor">
      ${fieldHtml(field('title'), draft.title)}
      ${draft.draft ? `<div class="draft-line">${DRAFT_BADGE}</div>` : ''}
      ${creamiNumbersHtml(draft)}
      ${ingredients}
      ${isBase ? `<div class="props">${fieldHtml({ ...field('servings'), label: CREAMI_WORDS.pints, hint: '1' }, draft.servings)}</div>` : ''}
      ${fieldHtml(field('steps'), draft.steps)}
      <details class="creami-more">
        <summary>${CREAMI_WORDS.more}</summary>
        ${mealPickerHtml(draft, creamiPickTitle(draft))}
        ${fieldHtml(field('photo'), draft.photo)}
        ${voiceFieldHtml(draft.voices)}
        <div class="props">
          ${fieldHtml(field('tags'), draft.tags)}
          <label class="prop">${groupBadge(findGroup('recipes'), 'tiny')}<span class="prop-name">${TEXT.moveToGroup}</span>
            <select class="prop-input" id="group-select">${groupOptions}</select></label>
        </div>
      </details>
      <div class="editor-actions">
        <button type="button" class="text-button" id="share-button">${icon('share', 'inline')} ${TEXT.share}</button>
        <button type="button" class="text-button" id="claude-button">${icon('sparkle', 'inline')} ${ASK_CLAUDE_WORDS.button}</button>
        <button type="button" class="text-button danger" id="delete-button">${TEXT.deleteItem}</button>
      </div>
      ${noteDatesHtml(draft)}
    </form>`;
}

function creamiPickTitle(draft) {
  return isCreamiBase('recipes', draft) ? CREAMI_WORDS.pickBase : CREAMI_WORDS.pickExtras;
}

function setupCreamiPage(form, editor) {
  const redraw = () => {
    creamiNumbersRefresh(form, editor.draft);
    const lines = form.querySelector('#creami-base-lines');
    if (lines) lines.innerHTML = creamiBaseLinesHtml(editor.draft);
    const name = form.querySelector('#creami-base-name');
    if (name) name.innerHTML = creamiBaseNameHtml(editor.draft);
  };
  form.querySelector('.creami-flavor')?.addEventListener('click', event => {
    const chip = event.target.closest('[data-creami-pick-base]');
    if (!chip) return;
    form.querySelectorAll('[data-creami-pick-base]').forEach(b => b.classList.toggle('selected', b === chip));
    const box = form.querySelector('[data-key="creamiBase"]');
    box.value = chip.dataset.creamiPickBase;
    haptic(5);
    box.dispatchEvent(new Event('input', { bubbles: true }));   // saved like typing (setupItemScreen)
    form.querySelector('.creami-base-pick').open = false;
    setTimeout(redraw, 0);
  });
  // After the editor's own handler has put the typing in the draft
  form.addEventListener('input', () => setTimeout(redraw, 0));
  form.addEventListener('food-picked', redraw);   // products picked or weighed (mealpicker.js)
}
