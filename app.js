// ============================================================
// TEXT
// Every word the app shows lives here, in one place.
// To change wording (or add English one day), edit only this.
// ============================================================
const TEXT = {
  appName: 'הפתקים שלי',
  search: 'חיפוש',
  calendar: 'לוח שנה',
  settings: 'הגדרות',
  back: 'חזרה',

  upcoming: 'בקרוב',
  wholeMonth: 'כל החודש',
  nothingThatDay: 'אין כלום ביום הזה',
  groups: 'קבוצות',

  searchPlaceholder: 'חיפוש',
  searchNoResults: query => `לא נמצא כלום עבור "${query}"`,

  justNow: 'עכשיו',
  minutesAgo: n => n === 1 ? 'לפני דקה' : `לפני ${n} דק׳`,
  hoursAgo: n => n === 1 ? 'לפני שעה' : n === 2 ? 'לפני שעתיים' : `לפני ${n} שעות`,
  yesterday: 'אתמול',
  daysAgo: n => n === 2 ? 'לפני יומיים' : `לפני ${n} ימים`,

  addPlaceholder: 'משהו חדש…',
  addPlaceholderIn: name => `חדש ב${name}…`,
  send: 'שמירה',
  undo: 'ביטול',
  nothingHere: 'ריק',
  savedIn: group => `נשמר ב${groupTitle(group)}`,
  today: 'היום',
  tomorrow: 'מחר',
  everyYear: 'כל שנה',

  // Your own groups
  newGroup: 'קבוצה חדשה',
  editGroup: 'עריכת קבוצה',
  editGroupButton: 'עריכה',
  groupName: 'שם',
  groupNameHint: 'למשל: מתנות, ספרים',
  groupIcon: 'סמל וצבע',
  groupShortcut: 'קיצור',
  groupShortcutHint: 'למשל ר, ואז כותבים "ר: …"',
  groupOrder: 'מיקום',
  moveEarlier: 'למעלה',
  moveLater: 'למטה',
  createGroup: 'יצירה',
  saveGroup: 'שמירה',
  deleteGroup: 'מחיקת הקבוצה',
  groupNameNeeded: 'צריך שם',
  groupNameTaken: 'כבר יש קבוצה בשם הזה',
  shortcutTaken: 'הקיצור תפוס',
  confirmDeleteGroup: (name, count) => count === 0
    ? `למחוק את "${name}"?`
    : `למחוק את "${name}"? ${count === 1 ? 'הפריט שבה יעבור' : `${count} הפריטים שבה יעברו`} ל"לא ממוין".`,

  // Settings
  backupScreenTitle: 'הגדרות',
  working: 'רגע…',
  itemCounts: (items, photos) => `${items} פריטים${photos ? ` · ${photos} תמונות` : ''}`,

  // Morning summary + notifications
  notifyTitle: 'סיכום בוקר',
  notifyTest: 'הודעת ניסיון',
  notifyTestSent: 'נשלחה',
  notifyBlocked: 'ההתראות חסומות בהגדרות של Chrome',
  notifyBlockedApp: 'ההתראות חסומות בהגדרות של האפליקציה',
  needNtfy: 'בשביל התראות באפליקציה צריך גם את אפליקציית ntfy (חינם, ב-Google Play)',
  notifyUnsupported: 'לא נתמך בדפדפן הזה',
  pushTitle: 'התראות',

  // Sync between devices (sync.js)
  syncTitle: 'סנכרון',
  syncLast: when => `מסונכרן ${when}`,
  syncNever: 'עוד לא סונכרן',
  syncNoServer: 'אין חיבור לשרת (Tailscale?)',

  // Where a reminder happens (places.js)
  placePlaceholder: 'מקום',
  placeOn: 'התראה כשצריך לצאת',
  placeNeedsTime: 'עם שעה תגיע התראה מתי לצאת',
  placeHint: '',
  placeDirections: 'איך מגיעים',
  about: 'בערך',
  placeClear: 'הסרה',
  placeHomeOf: 'הבית של',
  placeNotFound: 'לא נמצא',
  placeNoServer: 'אין חיבור לשרת',

  // Calendar
  weekdaysShort: ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'],
  prevMonth: 'החודש הקודם',
  nextMonth: 'החודש הבא',
  noRemindersThisDay: 'אין כלום ביום הזה',
  newReminderThisDay: 'תזכורת ביום הזה',

  // Lists
  untitled: 'ללא כותרת',
  all: 'הכל',
  pastTitle: 'עבר',
  recommendedBy: name => `המלצה של ${name}`,
  // "350" → "350 קל׳"; anything else as written
  calories: value => /^\d+([.,]\d+)?$/.test(value) ? `${value} קל׳` : value,

  // Item screen
  titlePlaceholder: 'כותרת',
  timeHint: '—',
  moveToGroup: 'קבוצה',
  deleteItem: 'מחיקה',
  saveFailed: 'השמירה נכשלה. העתק את הטקסט לפני שיוצאים',
  share: 'שיתוף',
  recipeFromLink: 'מתכון מקישור',
  copied: 'הועתק',
  confirmDelete: 'למחוק? אי אפשר לבטל.',
  addPhoto: 'תמונה',
  changePhoto: 'החלפה',
  removePhoto: 'הסרה',
  photoError: 'לא הצלחתי לפתוח את התמונה',
  pin: 'נעיצה',
  unpin: 'ביטול נעיצה',
  pinnedTitle: 'נעוצים',
  created: 'נוצר',
  edited: 'נערך',
  sorts: { edited: 'נערך לאחרונה', created: 'תאריך יצירה', abc: 'א-ב' },
};

// ============================================================
// GROUPS
// The built-in sections. Groups you create yourself are added
// after them when the app starts (see loadGroups in groups.js).
// ============================================================
const BUILT_IN_GROUPS = [
  { id: 'reminders', name: 'תזכורות',  icon: 'bell',     tint: 'amber' },
  { id: 'journal',   name: 'יומן',     icon: 'book',     tint: 'indigo' },
  { id: 'songs',     name: 'שירים',    icon: 'music',    tint: 'violet' },
  { id: 'movies',    name: 'סרטים',    icon: 'film',     tint: 'rose' },
  { id: 'shows',     name: 'סדרות',    icon: 'tv',       tint: 'sky' },
  { id: 'recipes',   name: 'מתכונים',  icon: 'utensils', tint: 'green' },
  { id: 'gifts',     name: 'מתנות',    icon: 'gift',     tint: 'pink' },
  { id: 'quotes',    name: 'ציטוטים',  icon: 'quote',    tint: 'teal' },
  { id: 'reels',     name: 'רילס',     icon: 'video',    tint: 'orange' },
  { id: 'inbox',     name: 'לא ממוין', icon: 'inbox',    tint: 'slate' },
];
let GROUPS = [...BUILT_IN_GROUPS];

// A group's name, safe to put inside HTML (your group names could contain anything)
function groupTitle(group) {
  return escapeHtml(group.name);
}

// Find a group by its id. Unknown ids fall back to לא ממוין,
// so an item never gets lost.
function findGroup(id) {
  return GROUPS.find(group => group.id === id) || GROUPS.find(group => group.id === 'inbox');
}

function groupExists(id) {
  return GROUPS.some(group => group.id === id);
}

// ============================================================
// HELPERS
// ============================================================

// Makes text safe to put inside HTML. Without this, typing
// something like "<b>" or a quote mark in a note would break the page.
function escapeHtml(text) {
  const safe = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(text ?? '').replace(/[&<>"']/g, char => safe[char]);
}

// "2026-03-12" → "היום" / "מחר" / "שישי 13.11" / "12.3" / "12.3.27"
function formatDate(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number);
  return shortDay(new Date(year, month - 1, day));
}

function shortDay(date) {
  const today = todayStart();
  const daysAway = Math.round((date - today) / 86400000);
  if (daysAway === 0) return TEXT.today;
  if (daysAway === 1) return TEXT.tomorrow;
  const dm = `${date.getDate()}.${date.getMonth() + 1}`;
  if (date.getFullYear() !== today.getFullYear()) return `${dm}.${String(date.getFullYear()).slice(2)}`;
  // Within the coming week the weekday says it better ("שישי")
  if (daysAway > 1 && daysAway < 7) return date.toLocaleDateString('he-IL', { weekday: 'long' }).replace('יום ', '');
  return dm;
}

// What the guess chip shows while you type: "תזכורות · מחר · 10:00"
function groupLabel(groupId, fields) {
  const group = findGroup(groupId);
  let label = groupTitle(group);
  if (fields.date) label += ` · ${formatDate(fields.date)}`;
  if (fields.time) label += ` · ${fields.time}`;
  if (groupId === 'songs' && SONG_STATUS[fields.status]) label += ` · ${SONG_STATUS[fields.status]}`;
  if (groupId === 'recipes' && fields.recipeStatus) label += ` · ${TEXT.recipeFromLink}`;
  if (isCreamiRecipe(groupId, fields)) label += ` · ${CREAMI_WORDS.title}`;
  if (fields.repeatYearly) label += ` · ${TEXT.everyYear}`;
  const lists = groupId === 'shows' ? SHOW_LISTS : groupId === 'movies' ? MOVIE_LISTS : null;
  if (lists && fields.list && fields.list !== 'watchlist') label += ` · ${lists[fields.list]}`;
  if (lists && fields.rating) label += ` · ${'★'.repeat(fields.rating)}`;
  return label;
}

// "לפני 5 דק׳" · "אתמול" · "לפני 3 ימים" · "12.10"
function timeAgo(timestamp) {
  const minutes = Math.floor((Date.now() - timestamp) / 60000);
  if (minutes < 1) return TEXT.justNow;
  if (minutes < 60) return TEXT.minutesAgo(minutes);
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return TEXT.hoursAgo(hours);
  const days = Math.round((todayStart() - new Date(timestamp).setHours(0, 0, 0, 0)) / 86400000);
  if (days <= 1) return TEXT.yesterday;
  if (days < 7) return TEXT.daysAgo(days);
  const date = new Date(timestamp);
  return `${date.getDate()}.${date.getMonth() + 1}`;
}

// A small grey heading above a list
function sectionLabel(text) {
  return `<h2 class="label">${text}</h2>`;
}

// ============================================================
// HOME
// This week (tap a day to see it, or open the whole month),
// then your groups. Nothing else.
// ============================================================

let homeDay = null;  // the day picked in the week strip, like "2026-11-13"

// Seven days from today, each with a dot if something happens then
function weekStripHtml(reminders) {
  const today = todayStart();
  if (!homeDay) homeDay = toISODate(today);
  let days = '';
  for (let n = 0; n < 7; n++) {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + n);
    const iso = toISODate(date);
    const count = remindersOn(reminders, date).length;
    days += `
      <button type="button" class="week-day${n === 0 ? ' today' : ''}${iso === homeDay ? ' selected' : ''}" data-week-day="${iso}">
        <small>${TEXT.weekdaysShort[date.getDay()]}</small>
        <b>${date.getDate()}</b>
        <i class="week-dot${count ? '' : ' none'}"></i>
      </button>`;
  }
  return `
    <div class="week">
      <div class="week-days">${days}</div>
      <a class="week-open" href="#/calendar" aria-label="${TEXT.wholeMonth}">${icon('chevron', 'down')}</a>
    </div>`;
}

// What happens on the picked day
function weekDayListHtml(reminders) {
  const date = parseISODate(homeDay);
  const items = remindersOn(reminders, date);
  if (!items.length) return `<p class="day-empty">${TEXT.nothingThatDay}</p>`;
  // The day is already picked above, so only the time is shown
  return rowList(items.map(item => itemRow(item, '', {
    end: item.time ? (item.timeFlex === 'about' ? `~${item.time}` : item.time) : '',
    after: item.place ? ` ${icon('pin', 'inline faint')}` : '',
  })));
}

async function homeScreen() {
  const reminders = await getItemsInGroup('reminders');
  const counts = await countItemsPerGroup();
  // A new day since the app was left open: start from today again
  if (homeDay && homeDay < toISODate(todayStart())) homeDay = null;

  const upcomingHtml = `
    ${weekStripHtml(reminders)}
    <div id="week-list">${weekDayListHtml(reminders)}</div>`;

  if (counts.reels) counts.reels = (await getItemsInGroup('reels')).filter(item => !reelFinished(item)).length;
  // Recipes and meals sit together under one "אוכל" row (food.js), where recipes used to be
  counts.food = (counts.recipes || 0) + (counts[mealsGroup()?.id] || 0);
  // Not on home (2026-12-22): ציטוטים is a tab in the journal, סדרות a tab in סרטים (watchTabsHtml in media.js),
  // and מתנות comes back by itself if something is ever added to it
  counts.movies = (counts.movies || 0) + (counts.shows || 0);
  const notOnHome = group => ['quotes', 'shows'].includes(group.id) || (group.id === 'gifts' && !counts.gifts);
  const homeGroups = GROUPS.flatMap(group => group.id === 'recipes' ? [FOOD_HUB]
    : isFoodHubGroup(group.id) || notOnHome(group) ? [] : [group]);
  // The אוכל row shows today's numbers (food.js), or the count when nothing is logged today
  const foodEnd = await foodHomeEnd(counts.food);
  const groupRows = homeGroups.map(group => `
    <a class="row" href="${group.id === 'food' ? '#/food' : `#/group/${group.id}`}">
      ${groupBadge(group, 'small')}
      <span class="row-main"><span class="row-title">${escapeHtml(group.name)}</span></span>
      <span class="row-end">${group.id === 'food' ? foodEnd : counts[group.id] || ''}</span>
    </a>`);
  // The studio (studio.js) isn't a group: it sits after the reels
  const afterReels = homeGroups.findIndex(group => group.id === 'reels') + 1;
  groupRows.splice(afterReels || groupRows.length, 0, studioHomeRow());
  // The shopping list is one note with its own row, after אוכל (food.js)
  groupRows.splice(homeGroups.findIndex(group => group.id === 'food') + 1, 0, ...await shoppingHomeRow());
  groupRows.push(`
    <a class="row row-quiet" href="#/group-settings/new">
      <span class="badge small plain">${icon('plus')}</span>
      <span class="row-main"><span class="row-title">${TEXT.newGroup}</span></span>
    </a>`);

  // "Claude now" (dashboard.js): a slim line, hidden until the server answers
  // A question from the server Claude shows here too; tapping it opens #claude-ask to answer it
  const nowBar = `<a id="claude-now" class="claude-now" href="#/server" hidden>${claudeNowHtml(claudeNow)}</a>` +
    `<div id="claude-ask" class="claude-ask" hidden></div>`;
  return nowBar + upcomingHtml + await pinnedHtml() + sectionLabel(TEXT.groups) + rowList(groupRows);
}

// Pinned notes from every group, newest change first
async function pinnedHtml() {
  const pinned = (await getAllItems()).filter(item => item.pinned && groupExists(item.group))
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  if (!pinned.length) return '';
  return sectionLabel(TEXT.pinnedTitle) + rowList(pinned.map(item => {
    const group = findGroup(item.group);
    return itemRow(item, escapeHtml(groupTitle(group)), { lead: groupBadge(group, 'small'), noPin: true });
  }));
}

// Tap a day in the strip: show that day. Swipe down on the strip: the whole month.
function setupHome() {
  startClaudeNow();
  const week = document.querySelector('.week');
  if (!week) return;
  week.addEventListener('click', async event => {
    const day = event.target.closest('[data-week-day]');
    if (!day) return;
    homeDay = day.dataset.weekDay;
    week.querySelectorAll('.week-day').forEach(b => b.classList.toggle('selected', b === day));
    const reminders = await getItemsInGroup('reminders');
    const list = document.getElementById('week-list');
    list.innerHTML = weekDayListHtml(reminders);
    list.style.animation = 'none'; void list.offsetWidth; list.style.animation = '';
    haptic(5);
  });
  let startY = null;
  week.addEventListener('touchstart', event => { startY = event.touches[0].clientY; }, { passive: true });
  week.addEventListener('touchend', event => {
    if (startY !== null && event.changedTouches[0].clientY - startY > 40) {
      // Open the month on the day picked here
      calendarSelected = homeDay;
      const picked = parseISODate(homeDay);
      calendarMonth = new Date(picked.getFullYear(), picked.getMonth(), 1);
      location.hash = '#/calendar';
    }
    startY = null;
  });
  week.querySelector('.week-open').addEventListener('click', () => {
    calendarSelected = homeDay;
    const picked = parseISODate(homeDay);
    calendarMonth = new Date(picked.getFullYear(), picked.getMonth(), 1);
  });
}

// ============================================================
// QUICK ADD
// The box at the bottom of Home and of each group. Type anything;
// the app guesses the group, date and time (quickadd.js). In a
// group, what you type goes into that group.
// ============================================================

// What's typed (or shared) but not added yet, one per box: { text, group }. It waits here when you go to
// another screen or Android closes the app.
const addDraftKey = fixedGroup => `addDraft:${fixedGroup || 'home'}`;
function addDraft(fixedGroup) {
  try { return JSON.parse(localStorage.getItem(addDraftKey(fixedGroup))) || { text: '' }; } catch { return { text: '' }; }
}
function keepAddDraft(fixedGroup, text, group) {
  try {
    if (text.trim()) localStorage.setItem(addDraftKey(fixedGroup), JSON.stringify({ text, group }));
    else localStorage.removeItem(addDraftKey(fixedGroup));
  } catch { /* not important */ }
}

// Something shared from another app goes into the box. If another one still waits there, it's saved first.
async function fillSharedText(box, shared) {
  const waiting = addDraft('');
  box.value = shared;
  box.dispatchEvent(new Event('input', { bubbles: true }));
  if (!waiting.text.trim() || waiting.text.trim() === shared.trim()) return;
  const { group, fields } = analyzeQuickAdd(waiting.text, waiting.group);
  try {
    await addItem(group, fields);
    showScreen(true);
    showToast(TEXT.savedIn(findGroup(group)));
  } catch (error) {
    console.error(error);
    box.value = `${waiting.text}\n${box.value}`;
    box.dispatchEvent(new Event('input', { bubbles: true }));
    showToast(TEXT.saveFailed);
  }
}

function setupAddBar(fixedGroup) {
  const bar = document.getElementById('addbar');
  const textBox = document.getElementById('quick-text');
  const guessChip = document.getElementById('guess-chip');
  const picker = document.getElementById('group-picker');

  bar.hidden = false;
  document.body.classList.add('with-addbar');
  const draft = addDraft(fixedGroup);
  textBox.value = draft.text;
  textBox.placeholder = fixedGroup ? TEXT.addPlaceholderIn(findGroup(fixedGroup).name) : TEXT.addPlaceholder;
  picker.innerHTML = GROUPS.map(group =>
    `<button type="button" class="chip" data-group="${group.id}">${groupTitle(group)}</button>`).join('');
  let chosenGroup = fixedGroup || (draft.group && groupExists(draft.group) ? draft.group : null);
  let adding = false;

  function updateGuess() {
    keepAddDraft(fixedGroup, textBox.value, chosenGroup);
    textBox.style.height = 'auto';
    textBox.style.height = textBox.scrollHeight + 'px';
    bar.classList.toggle('has-text', !!textBox.value.trim());
    if (!textBox.value.trim()) {
      guessChip.hidden = true;
      picker.hidden = true;
      chosenGroup = fixedGroup || null;
      return;
    }
    const { group, fields } = analyzeQuickAdd(textBox.value, chosenGroup);
    guessChip.innerHTML = `${groupLabel(group, fields)} ${icon('chevron', 'inline down')}`;
    guessChip.hidden = false;
    // A link that isn't going to recipes: offer to make a recipe from it
    recipeChip.hidden = !ANY_LINK.test(textBox.value) || group === 'recipes';
  }

  const recipeChip = document.getElementById('recipe-link-chip');
  recipeChip.hidden = true;
  recipeChip.innerHTML = `${icon('utensils', 'inline')} ${TEXT.recipeFromLink}`;
  recipeChip.onclick = () => {
    chosenGroup = 'recipes';
    picker.hidden = true;
    updateGuess();
    textBox.focus();
  };

  textBox.oninput = updateGuess;
  guessChip.onclick = () => { picker.hidden = !picker.hidden; };
  picker.onclick = event => {
    const button = event.target.closest('[data-group]');
    if (!button) return;
    chosenGroup = button.dataset.group;
    picker.hidden = true;
    updateGuess();
    textBox.focus();
  };
  // With a real keyboard Enter saves (Shift+Enter = new line, for lyrics and lists).
  // Phone keyboards have no Shift+Enter, so there Enter is a new line and the arrow button saves.
  const touch = matchMedia('(pointer: coarse)').matches;
  textBox.enterKeyHint = touch ? 'enter' : 'done';
  textBox.onkeydown = event => {
    if (event.key === 'Enter' && !event.shiftKey && !touch) { event.preventDefault(); bar.requestSubmit(); }
  };
  // Keep the keyboard open when tapping buttons in the bar
  bar.onmousedown = event => { if (event.target.closest('button')) event.preventDefault(); };

  bar.onsubmit = async event => {
    event.preventDefault();
    if (adding || !textBox.value.trim()) return;
    const typed = textBox.value;
    const { group, fields } = analyzeQuickAdd(typed, chosenGroup);
    let item;
    adding = true;
    try {
      item = await addItem(group, fields);
    } catch (error) {   // the text stays in the box
      console.error(error);
      showToast(TEXT.saveFailed);
      return;
    } finally { adding = false; }
    if (textBox.value === typed) {   // cleared only once it's saved
      textBox.value = '';
      chosenGroup = fixedGroup || null;
      updateGuess();
    }
    haptic();
    showScreen(true);
    showToast(TEXT.savedIn(findGroup(group)), {
      action: TEXT.undo,
      onAction: async () => { await deleteItem(item.id); showScreen(true); },
    });
  };
  updateGuess();
}

function hideAddBar() {
  document.getElementById('addbar').hidden = true;
  document.body.classList.remove('with-addbar');
}

// Filter chips (like "לראות / ראיתי") show only the matching rows
function setupFilters() {
  const chips = document.querySelectorAll('[data-filter]');
  if (!chips.length) return;

  function apply(value) {
    chips.forEach(chip => chip.classList.toggle('selected', chip.dataset.filter === value));
    document.querySelectorAll('[data-filter-values]').forEach(row => {
      row.hidden = value !== '' && !row.dataset.filterValues.split('|').includes(value);
    });
    // Nothing left to show: say so quietly
    document.querySelectorAll('.rows').forEach(list => {
      const empty = !list.querySelector('.row:not([hidden])');
      list.hidden = empty;
      const note = list.nextElementSibling?.classList.contains('filter-empty') ? list.nextElementSibling : null;
      if (empty && !note) list.insertAdjacentHTML('afterend', `<p class="filter-empty">${TEXT.nothingHere}</p>`);
      if (!empty && note) note.remove();
    });
  }

  chips.forEach(chip => chip.addEventListener('click', () => apply(chip.dataset.filter)));
  const selected = document.querySelector('[data-filter].selected');
  apply(selected ? selected.dataset.filter : '');
}

// ============================================================
// NAVIGATION
// The address ends with a "hash" like #/home or #/group/songs.
// Whenever it changes, we draw the matching screen.
// This also makes the phone's back button work for free.
// ============================================================

function headerLink(href, iconName, label) {
  return `<a class="icon-button" href="${href}" aria-label="${label}">${icon(iconName)}</a>`;
}

// Decide which screen an address means. Returns:
//   title   – text in the top bar (empty = none)
//   html    – the screen's content
//   back    – where the back arrow goes (no back arrow if missing)
//   actions – icon buttons in the top bar
//   addTo   – show the quick-add bar ('' = guess the group, or a group id)
//   setup   – extra code to run after the screen is shown
async function buildScreen(page, id, extra) {
  if (page === 'search') {
    return { title: '', html: searchScreen(), back: '#/home', setup: setupSearch };
  }
  if (page === 'calendar') {
    return { title: '', html: await calendarScreen(), back: '#/home', setup: setupCalendar };
  }
  // "#/food": meals, recipes and kitchen in one place; the box at the bottom logs a meal
  // (an old "#/group/food" link lands here too)
  if (page === 'food' || (page === 'group' && id === 'food')) {
    return { title: HUB_WORDS.title, html: await foodScreen(), back: '#/home', addTo: mealsGroup()?.id,
             setup: setupFoodHub };
  }
  // "#/creami": the Ninja Creami flavors as tiles; the "+" tile adds one (creami.js)
  if (page === 'creami') {
    return { title: CREAMI_WORDS.title, html: await creamiScreen(), back: '#/food' };
  }
  if (page === 'group' && groupExists(id)) {
    const group = findGroup(id);
    // "#/group/reels/ai": the reels of one topic (media.js)
    if (id === 'reels' && Object.hasOwn(REEL_TOPICS, extra || '')) {
      return { title: REEL_TOPICS[extra][0], html: await groupScreen(group, extra), back: '#/group/reels', addTo: id };
    }
    return { title: group.name, html: watchTabsHtml(group.id) + await groupScreen(group), back: isFoodHubGroup(group.id) ? '#/food' : '#/home', addTo: group.id,
             setup: group.id === 'journal' ? setupJournalScreen : undefined,
             actions: group.custom ? headerLink(`#/group-settings/${group.id}`, 'pencil', TEXT.editGroupButton) : '' };
  }
  // "#/journal/today" or "#/journal/2026-11-18": that day's entry, or a new one
  if (page === 'journal') {
    const iso = /^\d{4}-\d{2}-\d{2}$/.test(id || '') ? id : toISODate(new Date());
    const entry = await journalEntryFor(iso);
    const html = entry ? await itemScreen(entry.id) : newItemScreen('journal', iso);
    return { title: '', html, back: '#/group/journal', setup: setupItemScreen, actions: pinButtonHtml() };
  }
  if (page === 'new' && groupExists(id)) {
    // "#/new/reminders/2026-11-20" → a new reminder already set to that day
    return { title: '', html: newItemScreen(id, extra), back: `#/group/${id}`, setup: setupItemScreen, actions: pinButtonHtml() };
  }
  // "#/meal" (the app icon's shortcut "מה אכלתי"): a new note in ארוחות, the photo button waiting (food.js)
  if (page === 'meal' && mealsGroup()) {
    const meals = mealsGroup().id;
    quietAddress(`#/new/${meals}`);
    return { title: '', html: newItemScreen(meals), back: `#/group/${meals}`, actions: pinButtonHtml(),
             setup: () => { setupItemScreen(); askForMealPhoto(); } };
  }
  // "#/meals-check" (the server's notification): estimated meals waiting for a ✓ (food.js)
  if (page === 'meals-check') {
    return { title: CHECK_WORDS.title, html: await mealsCheckScreen(), back: '#/food' };
  }
  // "#/tip/<id>": a question or little message from the server (tips.js)
  if (page === 'tip') {
    return { title: '', html: '<div id="tip-box"></div>', back: '#/home', setup: () => setupTipScreen(id) };
  }
  if (page === 'settings') {
    return { title: TEXT.backupScreenTitle, html: await settingsScreen(), back: '#/home', setup: setupSettings };
  }
  // "#/server": the home server, Claude's to-do runs, costs (dashboard.js)
  if (page === 'server') {
    return { title: DASH_WORDS.title, html: serverScreen(), back: '#/home', setup: setupServerScreen,
             actions: `<button type="button" class="icon-button" id="dash-refresh" aria-label="${DASH_WORDS.refresh}">${icon('sync')}</button>` };
  }
  // "#/studio": the making projects on a shelf. "#/findings": search what was learned (studio.js)
  if (page === 'studio') return { title: STUDIO_WORDS.title, html: studioScreen(), back: '#/home', setup: setupStudio };
  if (page === 'project') return projectScreen(id);
  if (page === 'discover') return discoverScreen();   // random works from the saved archives (discover.js)
  if (page === 'findings') return { title: STUDIO_WORDS.findings, html: findingsScreen(), back: '#/studio', setup: setupFindings };
  if (page === 'group-settings') {
    const html = groupSettingsScreen(id);
    if (html) {
      return { title: id === 'new' ? TEXT.newGroup : TEXT.editGroup, html,
               back: id === 'new' ? '#/home' : `#/group/${id}`, setup: setupGroupSettings };
    }
  }
  // "#/watched/<item id or new>/<tmdb id>/<title>": the TV hub's "finished the movie?" notification.
  // Marks the movie as seen (adds it if it isn't in the list), then opens it with the stars waiting.
  if (page === 'watched') {
    const item = await markMovieWatched(id, extra, location.hash.split('/').slice(4).join('/'));
    quietAddress(`#/item/${item.id}`);
    const html = await itemScreen(item.id);
    return { title: '', html, back: '#/group/movies',
             setup: () => { setupItemScreen(); highlightStars(); } };
  }
  if (page === 'item') {
    const html = await itemScreen(id);
    if (html) return { title: '', html, back: backFor(editor.group, editor.draft),
                       setup: () => { setupItemScreen(); showRecipeTip(); }, actions: pinButtonHtml() };
  }
  // Anything unknown (or no hash at all) → home. "#/add" focuses the box.
  // "#/add/<text>" also fills it in: text shared from another app (the phone app, see notes-apk)
  return {
    title: TEXT.appName, html: await homeScreen(), addTo: '', home: true,
    actions: headerLink('#/search', 'search', TEXT.search) + headerLink('#/server', 'shield', DASH_WORDS.title)
           + headerLink('#/settings', 'sliders', TEXT.settings),
    setup: () => {
      setupHome();
      if (page !== 'add') return;
      const box = document.getElementById('quick-text');
      if (id) {
        let shared = id;
        try { shared = decodeURIComponent(id); } catch { /* as it is */ }
        fillSharedText(box, shared);
        quietAddress('#/add');   // so going back doesn't add it twice
      }
      box.focus();
    },
  };
}

// The movie the TV just finished: the list's item (by id, TMDB id or title), or a new one
async function markMovieWatched(id, tmdb, encodedTitle) {
  let title = '';
  try { title = decodeURIComponent(encodedTitle || '').trim(); } catch { title = encodedTitle || ''; }
  const same = text => (text || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').replace(/^(the|סרט) /, '').trim();
  let item = id && id !== 'new' ? await getItem(id) : null;
  if (!item || item.group !== 'movies') {
    const movies = await getItemsInGroup('movies');
    item = movies.find(m => tmdb && String(m.tmdb) === String(tmdb))
        || movies.find(m => title && same(m.title) === same(title)) || null;
  }
  const fields = { list: 'watched', watchedOn: item?.watchedOn || toISODate(new Date()), ...(tmdb ? { tmdb: String(tmdb) } : {}) };
  if (item) return (await updateItem(item.id, fields)) || item;
  return addItem('movies', { title: title || 'סרט', ...fields });
}

// Draw the eye to the stars (opened from the "finished the movie?" notification)
function highlightStars() {
  const stars = document.querySelector('.stars');
  if (!stars) return;
  stars.scrollIntoView({ block: 'center' });
  stars.classList.add('ask');
}

// Counts screen changes. If you tap quickly, an older screen
// that's still loading must not replace the newer one.
let latestScreen = 0;
let changingScreen = false;   // a move to another screen is still loading

// quiet = redraw the same screen in place (after adding, or a sync
// from another device): no animation and no jump to the top.
async function showScreen(quiet = false) {
  if (changingScreen) quiet = false;   // a quiet redraw taking over a move is still that move
  const thisScreen = ++latestScreen;
  if (!quiet) { screenReady = false; changingScreen = true; }   // the old screen's scrolling isn't saved under the new one

  // Save any unsaved typing on the item screen we're leaving
  if (flushEditor) {
    const flush = flushEditor;
    flushEditor = null;
    await flush(true);
  }

  const oldPhotoUrls = takePhotoUrls();

  // "#/group/songs" → ["group", "songs"]
  const [page, id, extra] = location.hash.replace('#/', '').split('/');
  const screen = await buildScreen(page, id, extra);

  if (thisScreen !== latestScreen) return;  // a newer screen took over
  changingScreen = false;

  document.getElementById('screen-title').textContent = screen.title;
  document.getElementById('topbar-actions').innerHTML = screen.actions || '';
  document.querySelector('.topbar').classList.toggle('home', !!screen.home);
  const screenBox = document.getElementById('screen');
  const scrollY = window.scrollY;
  screenBox.innerHTML = screen.html;
  screenBox.style.animation = 'none';
  if (!quiet) { void screenBox.offsetWidth; screenBox.style.animation = ''; }
  document.body.dataset.page = page || 'home';
  document.title = screen.title && screen.title !== TEXT.appName ? `${screen.title} · ${TEXT.appName}` : TEXT.appName;

  const backButton = document.getElementById('back-button');
  backButton.hidden = !screen.back;
  if (screen.back) backButton.href = screen.back;

  if (screen.addTo !== undefined) {
    if (!quiet) setupAddBar(screen.addTo);
  } else {
    hideAddBar();
  }

  if (quiet) window.scrollTo(0, scrollY);
  else restoreScroll();
  screenReady = true;
  oldPhotoUrls.forEach(url => URL.revokeObjectURL(url));

  setupFilters();
  if (screen.setup) screen.setup();
  fillJournalPhotos(screenBox);
}

// ---------- Where you are (history) ----------
// Every history entry of the app carries { d, k } in history.state:
//   d – how many app screens are behind it (0 = the app was opened straight on it,
//       e.g. Android reopened the app on a recipe after closing it in the background)
//   k – its key for remembering how far down you had scrolled
// The back arrow goes back like the phone's back button when there is an app
// screen behind; otherwise it REPLACES this screen with its own address. (Adding
// a new entry there made the phone's back button return to the screen you left.)
let screenDepth = 0;
let replacingScreen = false;

const newScreenKey = () => Math.random().toString(36).slice(2, 10);

// Leave this screen for another one without leaving a step behind it
function replaceScreen(hash) {
  if (location.hash === hash) { showScreen(); return; }   // no hashchange would come
  replacingScreen = true;
  location.replace(hash);
}

// Change the address without a new step (keeps the entry's depth and scroll key)
function quietAddress(hash) {
  history.replaceState(history.state, '', hash);
}

function canGoBack() {
  return (history.state?.d || 0) > 0;
}

// Where a note's back arrow (and deleting it) leads: a Creami recipe to its own page
function backFor(group, draft) {
  if (isShoppingList(group, draft)) return '#/home';   // its row is on home
  return isCreamiRecipe(group, draft) ? '#/creami' : `#/group/${group}`;
}

// Leave a note's screen: back where you came from, or to its list
function leaveScreen(fallback) {
  if (canGoBack()) history.back();
  else replaceScreen(fallback);
}

// How far down each screen was, so going back lands where you were
// (kept for this visit only; sessionStorage outlives Android reloading the app)
history.scrollRestoration = 'manual';
let scrollPlaces = {};
try { scrollPlaces = JSON.parse(sessionStorage.getItem('scrollPlaces') || '{}'); } catch { /* start fresh */ }
let screenReady = false;
let scrollHoldUntil = 0;   // while a restore waits for photos, a too-short page's scroll isn't saved
let scrollSaveTimer = null;
window.addEventListener('scroll', () => {
  const key = history.state?.k;
  if (!screenReady || !key || Date.now() < scrollHoldUntil) return;
  scrollPlaces[key] = Math.round(window.scrollY);
  clearTimeout(scrollSaveTimer);
  scrollSaveTimer = setTimeout(() => {
    const keys = Object.keys(scrollPlaces);
    if (keys.length > 100) keys.slice(0, keys.length - 100).forEach(k => delete scrollPlaces[k]);
    try { sessionStorage.setItem('scrollPlaces', JSON.stringify(scrollPlaces)); } catch { /* not important */ }
  }, 250);
}, { passive: true });

// A screen just drawn: back where you were on it, or the top for a new one.
// Photos can still be loading and make the page too short; then try once more.
function restoreScroll() {
  const y = scrollPlaces[history.state?.k] || 0;
  window.scrollTo(0, y);
  if (y && window.scrollY < y - 2) {
    scrollHoldUntil = Date.now() + 400;
    setTimeout(() => window.scrollTo(0, y), 350);
  }
}

document.getElementById('back-button').addEventListener('click', event => {
  event.preventDefault();
  const target = event.currentTarget.getAttribute('href');
  if (canGoBack()) history.back();
  else replaceScreen(target);
});

// Draw the right screen now, and every time the address changes
window.addEventListener('hashchange', () => {
  if (replacingScreen || !history.state) {
    // A new entry (a tapped link) is one deeper; a replaced one keeps its place
    const d = replacingScreen ? screenDepth : screenDepth + 1;
    history.replaceState({ d, k: newScreenKey() }, '');
  }
  replacingScreen = false;
  screenDepth = history.state.d || 0;
  showScreen();
});

if (!history.state) history.replaceState({ d: 0, k: newScreenKey() }, '');
screenDepth = history.state.d || 0;
// Reopened on an open Creami sheet's step: the sheet is gone, so drop its step
if (history.state.sheet) history.back();

// Load your own groups first, then draw the first screen
loadGroups().then(() => showScreen());

// Today's reminders summary, if it's on and wasn't shown yet today (see daily.js)
checkDailySummaryOnOpen();

// ============================================================
// MESSAGES
// showToast('נשמר', { action: 'ביטול', onAction }) shows a short
// message at the bottom for a few seconds.
// ============================================================
let appToastTimer = null;

function showToast(text, options = {}) {
  const toast = document.getElementById('app-toast');
  toast.innerHTML = `<span>${text}</span>` +
    (options.action ? `<button type="button">${escapeHtml(options.action)}</button>` : '');
  toast.hidden = false;
  toast.style.animation = 'none'; void toast.offsetWidth; toast.style.animation = '';
  const button = toast.querySelector('button');
  if (button) button.addEventListener('click', () => { toast.hidden = true; options.onAction(); }, { once: true });
  clearTimeout(appToastTimer);
  appToastTimer = setTimeout(() => { toast.hidden = true; }, options.ms || 4000);
}

// ============================================================
// INSTALLABLE APP
// ============================================================

// Turn on the offline helper (sw.js)
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js');
}

// Save unsaved typing if you switch apps or close this one
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && flushEditor) flushEditor();
});

// Ask the phone to keep our data safe (see db.js)
askForPersistentStorage();

// No browser menu ("open in new tab", "search", "copy") when you hold a
// finger on a row or a button, and no dragging links around. Typing boxes
// keep their usual menu (paste, select all).
document.addEventListener('contextmenu', event => {
  if (!event.target.closest('input, textarea, select')) event.preventDefault();
});
document.addEventListener('dragstart', event => event.preventDefault());
