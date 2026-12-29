// ============================================================
// SECTIONS
//   1. FIELDS      – what each group's items contain
//   2. Lists       – how each group's list looks
// Movies, shows and reels are in media.js; the item screen (view and edit one item) is in editor.js
// ============================================================

const SONG_STATUS = { idea: 'רעיון', draft: 'טיוטה', done: 'גמור' };
const MOVIE_LISTS = { watchlist: 'לראות', watched: 'ראיתי' };
const SHOW_LISTS = { watchlist: 'לראות', watching: 'בצפייה', watched: 'סיימתי' };

const TITLE_FIELD = { key: 'title', type: 'title' };
const NOTES_FIELD = { key: 'text', type: 'textarea', label: 'הערות' };
// Movies and shows: the day you saw it (set by itself when it's marked seen or gets stars; shown in that day's journal)
const WATCHED_ON_FIELD = { key: 'watchedOn', type: 'date', label: 'מתי ראיתי', icon: 'calendar' };

// Field types: title · text · textarea · date · time · place · checkbox · choice · rating · photo
// Short fields show as small rows with an icon; long text (notes, lyrics) as open text below.
const FIELDS = {
  reminders: [
    TITLE_FIELD,
    { key: 'date', type: 'date', label: 'תאריך', icon: 'calendar' },
    { key: 'time', type: 'time', label: 'שעה', icon: 'clock', flex: { key: 'timeFlex', options: { exact: 'בדיוק', about: 'בערך' } } },
    { key: 'place', type: 'place', label: 'מקום' },
    { key: 'repeatYearly', type: 'checkbox', label: 'כל שנה', icon: 'repeat' },
    NOTES_FIELD,
  ],
  songs: [
    TITLE_FIELD,
    { key: 'status', type: 'choice', label: 'מצב', icon: 'pencil', options: SONG_STATUS },
    { key: 'lyrics', type: 'textarea', label: 'מילים', big: true },
  ],
  movies: [
    TITLE_FIELD,
    { key: 'list', type: 'choice', label: 'רשימה', icon: 'bookmark', options: MOVIE_LISTS },
    { key: 'rating', type: 'rating', label: 'דירוג', icon: 'star' },
    WATCHED_ON_FIELD,
    { key: 'recommendedBy', type: 'text', label: 'מי המליץ', icon: 'heart' },
    NOTES_FIELD,
  ],
  shows: [
    TITLE_FIELD,
    { key: 'list', type: 'choice', label: 'רשימה', icon: 'bookmark', options: SHOW_LISTS },
    { key: 'rating', type: 'rating', label: 'דירוג', icon: 'star' },
    WATCHED_ON_FIELD,
    { key: 'recommendedBy', type: 'text', label: 'מי המליץ', icon: 'heart' },
    NOTES_FIELD,
  ],
  recipes: [
    TITLE_FIELD,
    { key: 'photo', type: 'photo', label: 'תמונה' },
    { key: 'tags', type: 'text', label: 'תגיות', icon: 'bookmark', hint: 'עוגות, טבעוני' },
    { key: 'calories', type: 'text', label: 'קלוריות', icon: 'flame', hint: 'למנה, למשל 350', inputmode: 'decimal' },
    { key: 'servings', type: 'text', label: 'מנות', icon: 'users', hint: 'למשל 4', inputmode: 'numeric' },
    { key: 'ingredients', type: 'textarea', label: 'מצרכים', hint: 'מצרך בכל שורה' },
    { key: 'steps', type: 'textarea', label: 'הכנה', hint: 'שלב בכל שורה' },
  ],
  // One per person (gifts.js)
  gifts: [
    { key: 'title', type: 'title', placeholder: 'שם' },
    { key: 'birthday', type: 'date', label: 'יום הולדת', icon: 'cake' },
    { key: 'ideas', type: 'textarea', label: 'רעיונות למתנה', hint: 'רעיון בכל שורה' },
    { key: 'given', type: 'textarea', label: 'כבר נתתי', hint: 'מה ומתי' },
  ],
  // The journal draws its own screen (journal.js); these are for sharing
  journal: JOURNAL_FIELDS,
  // Quote of the day comes from here (shown on the journal screen)
  quotes: [
    { key: 'title', type: 'title', placeholder: 'הציטוט' },
    { key: 'author', type: 'text', label: 'מי אמר', icon: 'quote' },
  ],
  // Shared reels and Shorts (the server reads them, Claude sums them up; see REELS below)
  reels: [
    TITLE_FIELD,
    { key: 'tags', type: 'text', label: 'תגיות', icon: 'bookmark', hint: '' },
    NOTES_FIELD,
  ],
  // לא ממוין
  default: [TITLE_FIELD, NOTES_FIELD],
};

// Groups you create yourself: a title, text, tags and an optional photo
const CUSTOM_GROUP_FIELDS = [
  TITLE_FIELD,
  { key: 'photo', type: 'photo', label: 'תמונה' },
  { key: 'tags', type: 'text', label: 'תגיות', icon: 'bookmark', hint: '' },
  NOTES_FIELD,
];

// Starting values for a brand-new item (functions, so "today" is always fresh)
const NEW_ITEM_DEFAULTS = {
  reminders: () => ({ date: toISODate(new Date()), repeatYearly: false }),
  songs: () => ({ status: 'idea' }),
  movies: () => ({ list: 'watchlist' }),
  shows: () => ({ list: 'watchlist' }),
  journal: () => ({ date: toISODate(new Date()), photos: [] }),   // people and places: what the server knows, until you change them
};

function fieldsFor(groupId) {
  if (FIELDS[groupId]) return FIELDS[groupId];
  return groupId === 'inbox' ? FIELDS.default : CUSTOM_GROUP_FIELDS;
}

// ============================================================
// DATES FOR REMINDERS
// ============================================================

function parseISODate(iso) {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function todayStart() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

// When does this reminder happen next?
// Yearly ones (birthdays) move to this year, or next year if already passed.
function nextOccurrence(item) {
  if (!item.date) return null;
  const date = parseISODate(item.date);
  if (!item.repeatYearly) return date;

  const today = todayStart();
  const next = new Date(today.getFullYear(), date.getMonth(), date.getDate());
  if (next < today) next.setFullYear(today.getFullYear() + 1);
  return next;
}

function daysUntil(date) {
  return Math.round((date - todayStart()) / 86400000);
}

// "היום · 17:30" · "מחר" · "בעוד 5 ימים · 15/11"
function whenLabel(date, time) {
  const days = daysUntil(date);
  let label;
  if (days === 0) label = TEXT.today;
  else if (days === 1) label = TEXT.tomorrow;
  else label = `${TEXT.inDays(days)} · ${date.getDate()}/${date.getMonth() + 1}`;
  return time ? `${label} · ${time}` : label;
}

// Soonest first: by day, then by time (reminders without a time come first that day)
function bySoonest(a, b) {
  return (a.next - b.next) || (a.item.time || '').localeCompare(b.item.time || '');
}

// Is this reminder still ahead? Today's reminders with a time leave
// the "upcoming" lists once the time has passed (the calendar keeps them).
function stillAhead({ item, next }, now = new Date()) {
  if (!next) return false;
  const today = todayStart();
  if (next > today) return true;
  if (next < today || !item.time) return next >= today;
  const nowTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  return item.time > nowTime;
}

// The next few reminders, soonest first (used by Home)
async function upcomingReminders(limit) {
  return (await getItemsInGroup('reminders'))
    .map(item => ({ item, next: nextOccurrence(item) }))
    .filter(r => stillAhead(r))
    .sort(bySoonest)
    .slice(0, limit);
}

// ============================================================
// PHOTOS
// Photos are saved as files ("Blobs") inside the database.
// To show one, the browser gives it a temporary address.
// ============================================================

let photoUrls = [];

function photoUrl(blob) {
  const url = URL.createObjectURL(blob);
  photoUrls.push(url);
  return url;
}

// Hand over the current temporary addresses (to free them later)
function takePhotoUrls() {
  const old = photoUrls;
  photoUrls = [];
  return old;
}

// Make a phone photo smaller (about 150 KB instead of 5 MB)
async function shrinkPhoto(file, maxSide = 1000) {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.8));
}


// ============================================================
// LISTS
// Plain rows on the page, thin lines between them. A row has a
// title, sometimes a small second line, and something short on
// the far side (when, a count, a rating).
// ============================================================

// One tappable row. sub and end are already safe HTML.
function itemRow(item, sub = '', options = {}) {
  let lead = options.lead || '';
  if (options.photo) lead = `<img class="thumb" src="${photoUrl(options.photo)}" alt="">`;
  else if (options.poster) lead = posterImg(options.poster);

  const filter = options.filter !== undefined
    ? `data-filter-values="${escapeHtml(options.filter)}"` : '';

  return `
    <a class="row${options.dim ? ' dim' : ''}" href="#/item/${item.id}" data-id="${item.id}" ${filter}>
      ${lead}
      <span class="row-main">
        <span class="row-title" dir="auto">${item.pinned && !options.noPin ? icon('pushpin', 'inline pinned') : ''}${options.titleHtml || escapeHtml(item.title) || TEXT.untitled}${options.after || ''}</span>
        ${rowDateKey && item[rowDateKey]
          ? `<span class="row-sub with-date"><span class="sub-text">${sub}</span><span class="row-date">${timeAgo(item[rowDateKey])}</span></span>`
          : sub ? `<span class="row-sub">${sub}</span>` : ''}
      </span>
      ${options.end ? `<span class="row-end">${options.end}</span>` : ''}
    </a>
  `;
}

function rowList(rows) {
  return `<div class="rows">${rows.join('')}</div>`;
}

// A row of chips that filter the list below (see setupFilters in app.js)
function filterChips(options, selected) {
  const chips = Object.entries(options).map(([value, label]) =>
    `<button type="button" class="chip${value === selected ? ' selected' : ''}"
             data-filter="${escapeHtml(value)}">${escapeHtml(label)}</button>`
  ).join('');
  return `<div class="filter-chips">${chips}</div>`;
}

function stars(rating) {
  return '★'.repeat(rating);
}

// "עוגות, טבעוני" → ['עוגות', 'טבעוני']
function parseTags(text) {
  return (text || '').split(',').map(tag => tag.trim()).filter(Boolean);
}

// The far side of a reminder row: "היום 17:30" · "מחר" · "שני" · "16.11"
function whenShort(next, item) {
  if (!next) return '';
  const time = item.time ? (item.timeFlex === 'about' ? `~${item.time}` : item.time) : '';
  return [shortDay(next), time].filter(Boolean).join(' ');
}

function reminderRow({ item, next }, isPast) {
  const after = item.place ? ` ${icon('pin', 'inline faint')}` : '';
  const end = isPast ? (item.date ? formatDate(item.date) : '') : whenShort(next, item);
  return itemRow(item, '', { dim: isPast, end, after });
}

function remindersList(items) {
  const all = items.map(item => ({ item, next: nextOccurrence(item) }));
  const upcoming = all.filter(r => stillAhead(r)).sort(bySoonest);
  const past = all.filter(r => !stillAhead(r)).sort((a, b) => (b.next || 0) - (a.next || 0));

  let html = '';
  if (upcoming.length) html += rowList(upcoming.map(r => reminderRow(r, false)));
  if (past.length) html += sectionLabel(TEXT.pastTitle) + rowList(past.map(r => reminderRow(r, true)));
  return html;
}

function songsList(items) {
  return filterChips({ '': TEXT.all, ...SONG_STATUS }, '') +
    rowList(items.map(item =>
      itemRow(item, '', { end: SONG_STATUS[item.status] || '', filter: item.status || '' })));
}

// A recipe Claude made from a reel stays a draft (טיוטה) until it's checked
const DRAFT_BADGE = '<span class="draft-badge">טיוטה</span>';

// A recipe from a link ({ url, recipeStatus: 'new', draft: true }, see quickadd.js): the server
// (recipelinks.py in notify) reads the site or video and fills it in ('ready'); Claude tidies it up
// through the connector (fill_recipe) and clears the draft ('done'). 'failed' + recipeError otherwise.
const RECIPE_LINK_WORDS = {
  new: 'בהכנה', working: 'בהכנה', ready: 'בהכנה', failed: 'לא נפתח',
  source: 'למקור', fromSource: 'מהמקור', retry: 'לנסות שוב', retrying: 'בהכנה',
};

function recipeStatusPill(item) {
  const status = item.recipeStatus;
  return ['new', 'working', 'failed'].includes(status)
    ? `<span class="reel-status s-${status}">${RECIPE_LINK_WORDS[status]}</span>` : '';
}

// Under the recipe's title: the picture from the site (when you haven't added a photo), the source link,
// how far the server got, and the text it found there
function recipeLinkHtml(draft) {
  const url = /^https?:\/\//.test(draft.url || '') ? draft.url : '';
  const status = draft.recipeStatus;
  const host = url ? url.replace(/^https?:\/\/(?:www\.)?([^/]+).*$/, '$1') : '';
  const statusLine = ['new', 'working', 'ready', 'failed'].includes(status)
    ? `<div class="reel-state s-${status}">${RECIPE_LINK_WORDS[status]}${
      status === 'failed' && draft.recipeError ? ` · ${escapeHtml(draft.recipeError)}` : ''}${
      status === 'failed' ? ` <button type="button" class="pill-button" data-recipe-retry>${icon('repeat', 'inline')} ${RECIPE_LINK_WORDS.retry}</button>` : ''}</div>`
    : '';
  const source = draft.sourceText ? `<details class="reel-more"><summary>${RECIPE_LINK_WORDS.fromSource}</summary><div dir="auto">${
    escapeHtml(draft.sourceText)}</div></details>` : '';
  return `<div class="reel-box">
      ${draft.cover && !draft.photo ? coverImg(draft.cover, 'full', 'reel-cover') : ''}
      ${url ? `<div class="movie-actions"><a class="pill-button reel-open" href="${escapeHtml(url)}" target="_blank" rel="noopener">${
        icon('link', 'inline')} ${RECIPE_LINK_WORDS.source} · <span dir="ltr">${escapeHtml(host)}</span></a></div>` : ''}
      ${statusLine}${source}
    </div>`;
}

// Recipes and your own groups: photo, first line or tags, tag filters
// Recipes filter by a few fixed categories instead of every tag (recipeCategory in food.js)
function plainList(items, byCategory = false) {
  const allTags = [...new Set(items.flatMap(item => parseTags(item.tags)))];
  const chips = byCategory ? recipeCategoryChips(items) : allTags.length > 1
    ? filterChips(Object.fromEntries([['', TEXT.all], ...allTags.map(tag => [tag, tag])]), '')
    : '';
  return chips + rowList(items.map(item => {
    const tags = parseTags(item.tags);
    const sub = escapeHtml((item.text || '').split('\n').filter(line => !ESTIMATE_LINE.test(line))[0] || tags.join(', '));
    const end = (recipeStatusPill(item) || mealPillHtml(item) ||
      (item.calories ? `<span class="calories">${escapeHtml(TEXT.calories(String(item.calories).trim()))}</span>` : ''))
      + (byCategory ? addMealButtonHtml(item) : mealCheckButtonHtml(item));
    const row = itemRow(item, sub, { photo: item.photo, filter: byCategory ? recipeCategory(item) : tags.join('|'), end, after: item.draft ? ' ' + DRAFT_BADGE : '' });
    return item.photo ? row : withCover(row, item);
  }));
}

// ---------- CLAUDE'S TO-DO LIST (the group named קלוד) ----------
// Ideas and requests you leave for Claude. Claude tags them בעבודה while working and טופל when
// done (mark_notes in the connector). Open ones are the to-do list; done ones fold away at the bottom.
const CLAUDE_GROUP_NAME = 'קלוד';
const TODO_WORDS = { heading: n => `רשימת משימות לקלוד · ${n} פתוחות`, working: 'בעבודה', done: n => `טופלו (${n})` };

function isClaudeGroup(group) {
  return (group.name || '').trim() === CLAUDE_GROUP_NAME;
}

function claudeTodoList(items) {
  const done = items.filter(item => parseTags(item.tags).includes('טופל'));
  const open = items.filter(item => !done.includes(item));
  const row = item => {
    const working = parseTags(item.tags).includes(TODO_WORDS.working);
    const firstLine = (item.text || '').split('\n').find(line => line.trim() && !line.startsWith('— Claude')) || '';
    return itemRow(item, escapeHtml(firstLine), {
      end: working ? `<span class="reel-status s-working">${TODO_WORDS.working}</span>` : '',
    });
  };
  return `<p class="todo-heading">${TODO_WORDS.heading(open.length)}</p>` +
    rowList(open.map(row)) +
    (done.length ? `<details class="todo-done"><summary>${TODO_WORDS.done(done.length)}</summary>${rowList(done.map(row))}</details>` : '');
}

async function groupScreen(group, part) {
  let items = await getItemsInGroup(group.id);
  // Creami recipes have their own page in the food hub (creami.js)
  if (group.id === 'recipes') items = items.filter(item => !isCreamiRecipe('recipes', item));
  // ארוחות shows today's meals only (2026-11-26): the hub chip says "N ארוחות היום", so that's what opens
  if (isMealsGroup(group.id)) {
    await loadFoodTarget();
    const today = todayMeals(items);
    rowDateKey = 'createdAt';
    try {
      return mealsTodayHtml(today) + (today.length ? plainList(sortItems(today, 'created')) : '');
    } finally {
      rowDateKey = null;
    }
  }
  if (group.id === 'journal') return journalScreen(items);
  if (!items.length) {
    return `<div class="empty">${groupBadge(group, 'large')}<span>${TEXT.nothingHere}</span></div>`;
  }
  const lists = {
    reminders: remindersList, songs: songsList,
    movies: items => moviesList(items, MOVIE_LISTS),
    shows: items => moviesList(items, SHOW_LISTS),
    gifts: giftsList, reels: items => reelsList(items, part),
    recipes: items => plainList(items, true),
  };
  const draw = lists[group.id] || (isClaudeGroup(group) ? claudeTodoList
    : isMealsGroup(group.id) ? items => mealsTodayHtml(items) + plainList(items) : plainList);
  // Reminders and gifts go by their own dates; the rest can be sorted, pinned first
  if (group.id === 'reminders' || group.id === 'gifts') return draw(items);
  const how = sortFor(group.id);
  rowDateKey = how === 'created' ? 'createdAt' : 'updatedAt';
  try {
    return (items.length > 1 && (group.id !== 'reels' || part) ? sortButtonHtml(group.id, how) : '') + draw(sortItems(items, how));
  } finally {
    rowDateKey = null;
  }
}

// ---------- Dates, sorting and pins ----------
// Each row in a group shows a small grey date (edited, or created when sorted by that).
// The sort is kept per group on this device. Pinned notes stay on top and are
// also collected on the home screen (pinnedHtml in app.js).

let rowDateKey = null;   // which date itemRow shows, while a group list is drawn

function sortFor(groupId) {
  try {
    const how = localStorage.getItem(`sort-${groupId}`);
    return how in TEXT.sorts ? how : 'edited';
  } catch { return 'edited'; }
}

function sortItems(items, how) {
  const by = how === 'created' ? (a, b) => (b.createdAt || 0) - (a.createdAt || 0)
    : how === 'abc' ? (a, b) => (a.title || '').localeCompare(b.title || '', 'he')
    : (a, b) => (b.updatedAt || 0) - (a.updatedAt || 0);
  return [...items].sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || by(a, b));
}

function sortButtonHtml(groupId, how) {
  return `<div class="list-tools"><button type="button" class="sort-button" data-sort-group="${escapeHtml(groupId)}">${
    icon('sort', 'inline')} ${TEXT.sorts[how]}</button></div>`;
}

// Tap the sort button: the next way of sorting
document.addEventListener('click', event => {
  const button = event.target.closest('[data-sort-group]');
  if (!button) return;
  const group = button.dataset.sortGroup;
  const ways = Object.keys(TEXT.sorts);
  const next = ways[(ways.indexOf(sortFor(group)) + 1) % ways.length];
  try { localStorage.setItem(`sort-${group}`, next); } catch { /* fine: this visit only */ }
  haptic(5);
  showScreen(true);
});

// "12.11.26 14:05"
function fullDate(timestamp) {
  const d = new Date(timestamp);
  return `${d.getDate()}.${d.getMonth() + 1}.${String(d.getFullYear()).slice(2)} ${
    String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

// Under the note: "נוצר 12.11.26 14:05 · נערך לפני 5 דק׳"
function noteDatesHtml(draft) {
  if (!draft.createdAt) return '';
  const edited = draft.updatedAt && draft.updatedAt - draft.createdAt > 60000
    ? ` · ${TEXT.edited} ${timeAgo(draft.updatedAt)}` : '';
  return `<p class="note-dates">${TEXT.created} <span dir="ltr">${fullDate(draft.createdAt)}</span>${edited}</p>`;
}

// The pin in the top bar of a note
function pinButtonHtml() {
  const on = !!editor?.draft.pinned;
  const label = on ? TEXT.unpin : TEXT.pin;
  return `<button type="button" class="icon-button pin-button${on ? ' on' : ''}" id="pin-button" aria-pressed="${on}"
    aria-label="${label}" title="${label}">${icon('pushpin')}</button>`;
}
