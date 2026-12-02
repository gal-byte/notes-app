// ============================================================
// NINJA CREAMI (#/creami, 2026-12-02)
// Creami recipes ("bases") are ordinary recipes tagged קרימי. They stay out of
// the מתכונים list and live on their own page inside the food hub.
//
//   - Adding: the box at the bottom of #/creami, or "קרימי: שם" anywhere
//     (lines after the name = ingredients, like any recipe).
//   - Numbers: a Creami recipe's page has the product picker (mealpicker.js),
//     saved as the recipe's foodItems. The pint's calories and protein add up
//     from it: exact, no AI. "מנות" = how many pints the recipe makes (empty = 1).
//   - "אכלתי": how much of the pint, plus mix-ins ("2 פתי בר"). With no mix-ins
//     the meal is saved already counted (the picker's items, scaled). With
//     mix-ins the pint's numbers are written next to it, so the server keeps
//     them and only estimates the mix-ins.
//   - Mix-ins you used before show as chips, read from past Creami meals in
//     ארוחות (so they're the same on every device).
// ============================================================

const CREAMI_TAG = 'קרימי';
const CREAMI_MEAL_MARK = '🍦';
const CREAMI_PORTIONS = [0.25, 0.5, 0.75, 1];
const CREAMI_MIXIN_CHIPS = 8;
const CREAMI_WORDS = {
  title: 'קרימי',
  pickTitle: 'מה יש בפיינט (לחישוב קלוריות)',
  ate: 'אכלתי',
  howMuch: 'כמה אכלתי',
  portion: p => ({ 0.25: 'רבע פיינט', 0.5: 'חצי פיינט', 0.75: '¾ פיינט', 1: 'פיינט שלם' }[p] || `${p} פיינט`),
  portionChip: p => ({ 0.25: '¼', 0.5: '½', 0.75: '¾', 1: 'פיינט' }[p] || String(p)),
  mixins: 'תוספות (לא חובה)',
  mixinsHint: 'למשל: 2 פתי בר, כף חמאת בוטנים',
  mixinsLine: text => `תוספות: ${text}`,
  save: 'הוספה לארוחות',
  cancel: 'ביטול',
  perPint: (kcal, protein) => `פיינט: ${kcal} קל׳ · ${protein} ג׳`,
  noNumbers: 'בלי מספרים',
  baseLine: (portion, title, kcal, protein) => `${portion} ${title}: ${kcal} קל׳ · ${protein} ג׳ חלבון`,
  fromRecipe: (portion, title, pints) => `${portion} מהמתכון "${title}"${pints > 1 ? ` (המתכון ל-${pints} פיינטים)` : ''}`,
  ingredients: 'מצרכים (לכל המתכון)',
  placeholder: 'בסיס חדש: שם, ובשורות הבאות המצרכים…',
  empty: 'עוד אין מתכונים לקרימי. כותבים למטה את שם הבסיס, ובשורות הבאות את המצרכים.',
  logged: title => `נוסף לארוחות: ${escapeHtml(title)}`,
  failed: 'לא נשמר. אפשר לנסות שוב.',
};

function isCreamiRecipe(group, draft) {
  return group === 'recipes' && parseTags(draft?.tags).includes(CREAMI_TAG);
}

async function creamiRecipes() {
  return (await getItemsInGroup('recipes')).filter(item => isCreamiRecipe('recipes', item));
}

// How many pints the recipe makes ("מנות"), 1 when empty
function creamiPints(recipe) {
  const n = Number(String(recipe.servings || '').replace(',', '.').match(/[\d.]+/)?.[0]);
  return n > 0 ? n : 1;
}

// One pint's numbers from the recipe's picked products, or null when none are picked
function creamiPerPint(recipe) {
  const items = Array.isArray(recipe.foodItems) ? recipe.foodItems.filter(x => x && typeof x === 'object') : [];
  if (!items.length) return null;
  const total = itemsTotal(items.map(x => ({ ...x, ...itemNumbers(x) })));
  const pints = creamiPints(recipe);
  return { kcal: Math.round(total.kcal / pints), protein: Math.round(total.protein / pints) };
}

// The picked products for a portion: every amount times the factor (whole recipe → what was eaten)
function creamiScaledItems(recipe, portion) {
  const factor = portion / creamiPints(recipe);
  return recipe.foodItems.filter(x => x && typeof x === 'object').map(x => {
    const scaled = { ...x, grams: Math.round((x.grams || 0) * factor * 10) / 10 };
    if (x.unit) scaled.count = Math.round((x.count || 0) * factor * 100) / 100;
    return { ...scaled, ...itemNumbers(scaled) };
  });
}

// The meal for "אכלתי": { title, text, foodItems? }
function creamiMeal(recipe, portion, mixins) {
  const name = (recipe.title || '').trim() || CREAMI_WORDS.title;
  const words = CREAMI_WORDS.portion(portion);
  const title = `${CREAMI_MEAL_MARK} ${name} · ${words}`;
  const per = creamiPerPint(recipe);
  if (per && !mixins) {
    const foodItems = creamiScaledItems(recipe, portion);
    return { title, text: textWithTotal('', foodItems), foodItems };
  }
  const lines = [];
  if (per) {
    lines.push(CREAMI_WORDS.baseLine(words, name, Math.round(per.kcal * portion), Math.round(per.protein * portion)));
  } else {
    lines.push(CREAMI_WORDS.fromRecipe(words, name, creamiPints(recipe)));
    const ingredients = (recipe.ingredients || '').split('\n').map(line => line.trim()).filter(Boolean).join(' · ');
    if (ingredients) lines.push(`${CREAMI_WORDS.ingredients}: ${ingredients.slice(0, INGREDIENTS_MAX)}`);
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

// ---------- The page ----------

async function creamiScreen() {
  const recipes = await creamiRecipes();
  if (!recipes.length) {
    return `<div class="empty">${groupBadge({ icon: 'star', tint: 'pink' }, 'large')}<span>${CREAMI_WORDS.empty}</span></div>`;
  }
  return rowList(sortItems(recipes, 'abc').map(item => {
    const per = creamiPerPint(item);
    const pill = `<span class="calories">${per ? CREAMI_WORDS.perPint(bigNumber(per.kcal), bigNumber(per.protein)) : CREAMI_WORDS.noNumbers}</span>`;
    const ate = mealsGroup() ? `<span class="pill-button creami-ate" role="button" tabindex="0" data-creami-ate="${escapeHtml(item.id)}">${CREAMI_WORDS.ate}</span>` : '';
    const sub = escapeHtml((item.ingredients || '').split('\n').map(l => l.trim()).filter(Boolean).join(' · '));
    return itemRow(item, sub, { photo: item.photo, end: pill + ate });
  }));
}

function creamiPortionStart() {
  try {
    const saved = Number(localStorage.getItem('creamiPortion'));
    return CREAMI_PORTIONS.includes(saved) ? saved : 1;
  } catch {
    return 1;
  }
}

function creamiFormHtml(recipeId, mixins) {
  const start = creamiPortionStart();
  const portions = CREAMI_PORTIONS.map(p => `<button type="button" class="chip${p === start ? ' selected' : ''}" data-creami-portion="${p}"
    aria-label="${CREAMI_WORDS.portion(p)}">${CREAMI_WORDS.portionChip(p)}</button>`).join('');
  const chips = mixins.map(m => `<button type="button" class="chip" data-creami-mixin="${escapeHtml(m)}">+ ${escapeHtml(m)}</button>`).join('');
  return `<form class="add-meal-form creami-form" data-creami-form="${escapeHtml(recipeId)}">
    <input type="hidden" name="portion" value="${start}">
    <div class="creami-portions"><span>${CREAMI_WORDS.howMuch}</span> ${portions}</div>
    <label class="add-meal-changes">${CREAMI_WORDS.mixins}
      <input type="text" name="mixins" dir="auto" autocomplete="off" placeholder="${CREAMI_WORDS.mixinsHint}"></label>
    ${chips ? `<div class="meal-chips creami-mixins">${chips}</div>` : ''}
    <span class="add-meal-buttons">
      <button type="submit" class="pill-button">${icon('plus', 'inline')} ${CREAMI_WORDS.save}</button>
      <button type="button" class="pill-button" data-creami-cancel>${CREAMI_WORDS.cancel}</button>
    </span>
  </form>`;
}

async function openCreamiForm(button) {
  const row = button.closest('.row');
  if (!row) return;
  const open = row.nextElementSibling?.matches('[data-creami-form]') ? row.nextElementSibling : null;
  document.querySelectorAll('[data-creami-form]').forEach(form => form.remove());
  if (open) return;   // a second tap closes it
  const meals = mealsGroup();
  const mixins = meals ? creamiMixinsUsed(await getItemsInGroup(meals.id)) : [];
  row.insertAdjacentHTML('afterend', creamiFormHtml(button.dataset.creamiAte, mixins));
}

document.addEventListener('click', event => {
  const button = event.target.closest('[data-creami-ate]');
  if (button) {
    event.preventDefault();   // the button sits inside the recipe's row link
    event.stopPropagation();
    haptic(5);
    openCreamiForm(button);
    return;
  }
  const form = event.target.closest('[data-creami-form]');
  if (!form) return;
  if (event.target.closest('[data-creami-cancel]')) { form.remove(); return; }
  const portion = event.target.closest('[data-creami-portion]');
  if (portion) {
    form.querySelectorAll('[data-creami-portion]').forEach(b => b.classList.toggle('selected', b === portion));
    form.elements.portion.value = portion.dataset.creamiPortion;
    haptic(5);
    return;
  }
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
  openCreamiForm(button);
});

document.addEventListener('submit', async event => {
  const form = event.target.closest('[data-creami-form]');
  if (!form) return;
  event.preventDefault();
  const meals = mealsGroup();
  const submit = form.querySelector('[type=submit]');
  if (!meals || submit.disabled) return;
  submit.disabled = true;   // no double meals from a double tap
  try {
    const recipe = await getItem(form.dataset.creamiForm);
    if (!recipe) return;
    const portion = CREAMI_PORTIONS.includes(Number(form.elements.portion.value)) ? Number(form.elements.portion.value) : 1;
    const mixins = form.elements.mixins.value.split(',').map(s => s.trim().replace(/\s+/g, ' ')).filter(Boolean).join(', ');
    try { localStorage.setItem('creamiPortion', String(portion)); } catch { /* not important */ }
    const item = await addItem(meals.id, creamiMeal(recipe, portion, mixins));
    form.remove();
    loggedToast(CREAMI_WORDS.logged(item.title), item);
  } catch {
    showToast(CREAMI_WORDS.failed);
  } finally {
    submit.disabled = false;
  }
});
