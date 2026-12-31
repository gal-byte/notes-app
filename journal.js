// ============================================================
// JOURNAL (יומן)
// One entry per day: the score, the best photo, a short story (journaltext.js),
// at most one unusual thing, and the question of the day with one box, which
// takes anything else too. Folded under "פרטי היום": the plain facts, your own
// words as typed, and (עוד) everything that is rarely needed.
//
//   #/journal/today, #/journal/2026-11-18  → that day's entry
//                                            (a new one if there's none)
// The title is made by itself ("יום ג׳ 18.11"). Any past day can be
// filled in. Photos are files on the home server (photos.js).
//
// In the evening (23:00, the hour is in settings) the home server says once that the day is ready (only when
// today has no entry) and "לפני שנה היום" in the morning
// (journal.py in ~/notify). Both can be turned off in settings.
//
// Also here: the quote of the day, from the group ציטוטים.
// ============================================================

// Shown at the bottom of settings, to tell which version a phone runs
const APP_VERSION = '31.12 · 1';

const JOURNAL_WORDS = {
  today: 'היום',
  writeToday: 'לכתוב על היום',
  openToday: 'היום שלי',
  score: 'ציון ליום',
  question: 'שאלת היום',
  happened: 'מה היה היום',
  good: 'דבר טוב',
  hard: 'דבר קשה',
  tomorrow: 'מחר',
  people: 'אנשים',
  places: 'מקומות',
  addPeople: 'מי היה?',
  addPlaces: 'איפה היית?',
  addMore: 'להוסיף משהו',
  addedWaits: 'נשמר. ייכנס לסיפור כשהשרת יענה',
  noScore: 'ציון',
  soFar: 'עד עכשיו',
  storyTonight: 'הסיפור של היום ייכתב בערב',
  details: 'פרטי היום',
  ownWords: 'המילים שלך',
  removeLine: 'להוריד את מה שכתבת?',
  makeStory: 'לכתוב את היום הזה כסיפור',
  backToOwn: 'חזרה לטקסט שלי',
  storyAgain: 'לכתוב את הסיפור מחדש',
  storyBefore: 'לגרסה הקודמת',
  storyBack: 'חזרה לסיפור האוטומטי',
  storyFailed: 'השרת לא ענה, אפשר לנסות שוב',
  add: 'הוספה',
  adding: 'רגע…',
  addedLine: 'נוסף',
  addedAsTyped: 'נוסף בסוף, כמו שכתבת',
  more: 'עוד',
  addPhoto: 'תמונה',
  removePhoto: 'הסרת התמונה',
  tooManyPhotos: 'אפשר עד 10 תמונות ליום, נשמרו הראשונות',
  addVideo: 'סרטון',
  removeVideo: 'הסרת הסרטון',
  makingVideo: 'מכין את הסרטון',
  stayHere: 'נא להישאר במסך הזה',
  videoError: 'לא הצלחתי להכין את הסרטון',
  videoCut: 'נשמרה רק הדקה הראשונה',
  videoOnItsWay: 'הסרטון בדרך לשרת…',
  videoFailed: 'השרת לא הצליח לקרוא את הסרטון',
  makeReminder: 'להפוך לתזכורת למחר',
  reminderMade: 'נוספה תזכורת למחר',
  dateTaken: 'כבר יש יומן ליום הזה, הוא נפתח',
  quoteOfDay: 'ציטוט היום',
  writeThisDay: 'לכתוב יומן על היום הזה',
  addQuote: 'ציטוט',
  quoteHint: 'משפט ששמעת או קראת היום',
  quoteBy: 'מי אמר?',
  empty: 'עוד אין כאן כלום',
  eveningTitle: 'היומן מוכן בערב',
  eveningHour: 'השעה',
  eveningSub: 'רק אם עוד לא כתבת היום',
  morningTitle: 'זיכרונות בבוקר',
  morningSub: '"לפני שנה היום" עם תמונה',
  journalSettings: 'יומן',
  movies: 'סרטים',
};

// Same list and order as journal.py on the server: the day picks the question.
const JOURNAL_QUESTIONS = [
  'מה הצחיק אותך היום?',
  'על מה אפשר להגיד תודה היום?',
  'מה למדת היום?',
  'עם מי היה הכי נעים לדבר היום?',
  'מה היה הרגע הכי שקט של היום?',
  'מה היה כדאי לעשות אחרת היום?',
  'מה עשית היום רק בשביל עצמך?',
  'מה הפתיע אותך היום?',
  'איזה ריח, טעם או צליל נשאר מהיום?',
  'מה היה קשה היום, ואיך התמודדת?',
  'במה התקדמת היום, אפילו קצת?',
  'מה מחכה לך מחר?',
  'מי עזר לך היום, או למי עזרת?',
  'מה היה הדבר הכי טעים שאכלת היום?',
  'באיזה רגע היום הכי נהנית?',
  'איזה שיר או מחשבה ליוו אותך היום?',
  'מה גרם לך לחייך היום?',
  'מה כדאי לזכור מהיום גם בעוד שנה?',
  'על מה חשבת הכי הרבה היום?',
  'במה הצלחת היום?',
  'מה היה שונה היום מאתמול?',
  'מה נתן לך אנרגיה היום, ומה לקח?',
  'איזו שיחה מהיום נשארה איתך?',
  'מה ראית היום שהיה יפה?',
  'מה נדחה היום, ולמה?',
  'במה היה כדאי להשקיע יותר זמן?',
  'איך היה מצב הרוח בבוקר, ואיך בערב?',
  'מה הדבר הכי קטן ששימח אותך היום?',
  'איזו עצה מהערב הזה תעזור מחר בבוקר?',
  'איזה רגע מהיום שווה תמונה?',
];

// Days since 1.1.1970 for a date like "2026-11-18" (same as the server)
function dayNumber(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86400000);
}

function questionFor(iso) {
  const n = JOURNAL_QUESTIONS.length;
  return JOURNAL_QUESTIONS[((dayNumber(iso) % n) + n) % n];
}

// "2026-11-18" → "יום ג׳ 18.11" (with the year when it's not this year)
function journalTitle(iso) {
  if (!iso) return '';
  const date = parseISODate(iso);
  const year = date.getFullYear() !== new Date().getFullYear() ? `.${String(date.getFullYear()).slice(2)}` : '';
  return `יום ${TEXT.weekdaysShort[date.getDay()]} ${date.getDate()}.${date.getMonth() + 1}${year}`;
}

// The score's "rarity" (the calendar frames will use the same colors)
function scoreTier(score) {
  if (!score) return '';
  if (score >= 10) return 'legendary';
  if (score >= 7) return 'epic';
  if (score >= 5) return 'rare';
  if (score >= 3) return 'uncommon';
  return 'common';
}

function scoreBadge(score) {
  return score ? `<span class="score-badge tier-${scoreTier(score)}">${score}</span>` : '';
}

const JOURNAL_TEXTS = ['happened', 'good', 'hard', 'tomorrow'];

function journalHasContent(entry) {
  return !!(entry.score || entry.video || entry.cover || (entry.photos || []).length || (entry.hiddenPhotos || []).length || (entry.people || []).length || (entry.places || []).length ||
    (entry.voices || []).length || (entry.typed || []).length || [...JOURNAL_TEXTS, 'edited', 'answer', 'quote'].some(key => (entry[key] || '').trim()));
}

// For search and sharing (sections.js reads these)
const JOURNAL_FIELDS = [
  { key: 'date', type: 'date', label: 'תאריך', icon: 'calendar' },
  { key: 'score', type: 'score', label: JOURNAL_WORDS.score },
  { key: 'answer', type: 'textarea', label: JOURNAL_WORDS.question },
  { key: 'happened', type: 'textarea', label: JOURNAL_WORDS.happened },
  { key: 'good', type: 'textarea', label: JOURNAL_WORDS.good },
  { key: 'hard', type: 'textarea', label: JOURNAL_WORDS.hard },
  { key: 'tomorrow', type: 'textarea', label: JOURNAL_WORDS.tomorrow },
  { key: 'quote', type: 'textarea', label: JOURNAL_WORDS.quoteOfDay },
  { key: 'quoteBy', type: 'text', label: JOURNAL_WORDS.quoteBy },
  { key: 'people', type: 'list', label: JOURNAL_WORDS.people },
  { key: 'places', type: 'list', label: JOURNAL_WORDS.places },
];

async function journalEntryFor(iso) {
  return (await getItemsInGroup('journal')).find(entry => entry.date === iso) || null;
}

// ---------- Quote of the day (group ציטוטים) ----------

async function quoteOfTheDay() {
  const quotes = (await getItemsInGroup('quotes')).filter(q => (q.title || '').trim())
    .sort((a, b) => a.createdAt - b.createdAt);
  if (!quotes.length) return null;
  return quotes[dayNumber(toISODate(new Date())) % quotes.length];
}

function quoteHtml(quote) {
  if (!quote) return '';
  return `
    <a class="quote-card" href="#/item/${quote.id}">
      <span class="label">${JOURNAL_WORDS.quoteOfDay}</span>
      <q dir="auto">${escapeHtml(quote.title)}</q>
      ${quote.author ? `<cite dir="auto">${escapeHtml(quote.author)}</cite>` : ''}
    </a>`;
}

// ---------- The journal screen: list, graph, best days, people, quotes ----------
// (journal days show on the app's calendar, calendar.js)
// Remembered while the app is open, so you come back to the same view

const JOURNAL_VIEWS = {
  list: 'רשימה', graph: 'גרף', best: 'הימים הטובים', people: 'אנשים ומקומות', quotes: 'ציטוטים',
};
const JOURNAL_LOOK = {
  noScores: 'עוד אין מספיק ימים עם ציון',
  weekOf: 'שבוע של',
  days: n => (n === 1 ? 'יום אחד' : `${n} ימים`),
  noBest: 'כאן יופיעו הימים שקיבלו 9 או 10',
  noPeople: 'כאן יופיעו האנשים והמקומות מהיומן',
  graphTitle: 'ממוצע שבועי',
  newQuote: 'ציטוט חדש',
  noQuotes: 'כאן יופיעו הציטוטים. אחד מהם מופיע כל יום בראש היומן',
};
let journalView = 'list';
let journalTag = null;        // { key: 'people' | 'places', value }

// The picture for a day: the one you chose, or photo 1, or else the video's still picture
function journalCover(entry) {
  return entry.cover || (entry.photos || [])[0] || entry.video || '';
}

// Where a small picture comes from: yours (photos.js fills it), or one the server found that you chose
function journalPictureSource(entry, id) {
  return id === entry.cover && !(entry.photos || []).includes(id)
    ? `data-draft-thumb src="${escapeHtml(draftPhotoSrc(id))}"` : `data-photo-id="${escapeHtml(id)}"`;
}

function datedEntries(items) {
  return items.filter(entry => entry.date).sort((a, b) => b.date.localeCompare(a.date));
}

function journalRows(entries, framed = false) {
  return rowList(entries.map(entry => journalRow(entry, framed)));
}

// autoDraft: the day's automatic draft, for what the entry itself doesn't have (journaldraft.js)
function journalRow(entry, framed = false, autoDraft = keptDrafts().days[entry.date]) {
  const text = dayText(entry, autoDraft?.story);
  const first = [text, entry.good, entry.hard, entry.tomorrow, entry.answer].map(value => (value || '').trim()).find(Boolean) || autoDraft?.text || '';
  const pictures = [...new Set([journalCover(entry), ...(entry.photos || []), entry.video].filter(Boolean))].slice(0, framed ? 1 : 2);
  const thumbs = pictures.map(id => framed
    ? `<span class="frame tier-${scoreTier(entry.score)}"><img class="journal-thumb" ${journalPictureSource(entry, id)} alt=""></span>`
    : `<img class="thumb journal-thumb" ${journalPictureSource(entry, id)} alt="">`).join('');
  return itemRow(entry, escapeHtml(first.split('\n')[0]), {
    titleHtml: escapeHtml(journalTitle(entry.date)),
    end: `${thumbs || draftThumb(autoDraft, dayPhotos(entry, autoDraft)[0]?.found || null)}${scoreBadge(entry.score)}`,
  });
}

async function journalScreen(items) {
  return `<div id="journal-screen">${await journalViewHtml(items)}</div>`;
}

async function journalViewHtml(items) {
  const today = toISODate(new Date());
  const hasToday = items.some(entry => entry.date === today);
  const todayButton = `
    <a class="journal-today${hasToday ? ' done' : ''}" href="#/journal/today">
      ${icon(hasToday ? 'check' : 'pencil')}
      <span>${hasToday ? JOURNAL_WORDS.openToday : JOURNAL_WORDS.writeToday}</span>
    </a>`;
  const tabs = `<div class="filter-chips journal-tabs">${Object.entries(JOURNAL_VIEWS).map(([view, label]) =>
    `<button type="button" class="chip${view === journalView ? ' selected' : ''}" data-journal-view="${view}">${label}</button>`
  ).join('')}</div>`;

  const entries = datedEntries(items);
  let body;
  if (journalView === 'graph') body = journalGraphHtml(entries);
  else if (journalView === 'best') {
    const best = entries.filter(entry => entry.score >= 9);
    body = best.length ? journalRows(best, true) : `<p class="day-empty">${JOURNAL_LOOK.noBest}</p>`;
  } else if (journalView === 'people') body = journalPeopleHtml(entries);
  else if (journalView === 'quotes') body = await journalQuotesHtml();
  else {
    body = quoteHtml(await quoteOfTheDay()) +
      (journalDaysHtml(entries) || `<p class="day-empty">${JOURNAL_WORDS.empty}</p>`);
  }
  return todayButton + tabs + body;
}

// The group ציטוטים, inside the journal: newest first, today's quote marked
async function journalQuotesHtml() {
  const quotes = (await getItemsInGroup('quotes')).filter(q => (q.title || '').trim())
    .sort((a, b) => b.createdAt - a.createdAt);
  const today = await quoteOfTheDay();
  const add = `
    <a class="journal-today" href="#/new/quotes">${icon('plus')}<span>${JOURNAL_LOOK.newQuote}</span></a>`;
  if (!quotes.length) return add + `<p class="day-empty">${JOURNAL_LOOK.noQuotes}</p>`;
  return add + rowList(quotes.map(quote => itemRow(quote,
    [quote.author ? escapeHtml(quote.author) : '', quote.id === today?.id ? JOURNAL_WORDS.quoteOfDay : '']
      .filter(Boolean).join(' · '))));
}

// Weekly average score (weeks start on Sunday), the last year at most
function weeklyScores(entries) {
  const weeks = new Map();
  for (const entry of entries) {
    if (!entry.score) continue;
    const day = parseISODate(entry.date);
    day.setDate(day.getDate() - day.getDay());
    const key = toISODate(day);
    const week = weeks.get(key) || { start: key, sum: 0, count: 0 };
    week.sum += entry.score;
    week.count += 1;
    weeks.set(key, week);
  }
  if (!weeks.size) return [];
  // Every week from the first one to this one, empty ones too (they break the line)
  const first = parseISODate([...weeks.keys()].sort()[0]);
  const now = todayStart();
  now.setDate(now.getDate() - now.getDay());
  const all = [];
  for (const d = new Date(first); d <= now; d.setDate(d.getDate() + 7)) {
    const week = weeks.get(toISODate(d));
    all.push(week ? { ...week, average: week.sum / week.count } : { start: toISODate(d), count: 0 });
  }
  return all.slice(-52);
}

function journalGraphHtml(entries) {
  const weeks = weeklyScores(entries);
  const scored = weeks.filter(week => week.count);
  if (!scored.length) return `<p class="day-empty">${JOURNAL_LOOK.noScores}</p>`;

  const W = 340, H = 190, left = 26, right = 10, top = 14, bottom = 26;
  const step = weeks.length > 1 ? (W - left - right) / (weeks.length - 1) : 0;
  // Right to left like the rest of the app: this week is on the left
  const x = i => (weeks.length > 1 ? W - right - i * step : (W + left - right) / 2);
  const y = v => top + (10 - v) * (H - top - bottom) / 9;

  const grid = [1, 4, 7, 10].map(v => `
    <line class="g-grid" x1="${left}" x2="${W - right}" y1="${y(v)}" y2="${y(v)}"/>
    <text class="g-axis" x="${left - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join('');

  // The line, broken where a week has no scores
  let path = '';
  let drawing = false;
  weeks.forEach((week, i) => {
    if (!week.count) { drawing = false; return; }
    path += `${drawing ? 'L' : 'M'}${x(i).toFixed(1)},${y(week.average).toFixed(1)}`;
    drawing = true;
  });

  // Month names under the first week of each month
  let lastMonth = '';
  const months = weeks.map((week, i) => {
    const month = week.start.slice(0, 7);
    if (month === lastMonth) return '';
    lastMonth = month;
    if (i === 0 && weeks.length > 1 && parseISODate(week.start).getDate() > 21) return '';
    const name = parseISODate(week.start).toLocaleDateString('he-IL', { month: 'short' });
    return `<text class="g-axis" x="${x(i)}" y="${H - 6}" text-anchor="middle">${name}</text>`;
  }).join('');

  const dots = weeks.map((week, i) => {
    if (!week.count) return '';
    const cx = x(i);
    const cy = y(week.average);
    const half = Math.max(step / 2, 8);
    return `
      <g class="g-week" data-week="${i}">
        <rect class="g-hit" x="${cx - half}" y="${top - 10}" width="${half * 2}" height="${H - top - bottom + 20}"/>
        <circle class="g-dot tier-${scoreTier(Math.round(week.average))}" cx="${cx}" cy="${cy}" r="4.5"/>
      </g>`;
  }).join('');

  const last = scored[scored.length - 1];
  const tips = weeks.map((week, i) => week.count ? {
    i, x: x(i), y: y(week.average),
    text: `${JOURNAL_LOOK.weekOf} ${parseISODate(week.start).getDate()}.${parseISODate(week.start).getMonth() + 1}: ${week.average.toFixed(1)} · ${JOURNAL_LOOK.days(week.count)}`,
  } : null).filter(Boolean);

  return `
    ${sectionLabel(JOURNAL_LOOK.graphTitle)}
    <div class="journal-graph" id="journal-graph" data-tips="${escapeHtml(JSON.stringify(tips))}">
      <p class="graph-tip" id="graph-tip">${escapeHtml(tips[tips.length - 1].text)}</p>
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${JOURNAL_LOOK.graphTitle}">
        ${grid}
        ${months}
        <path class="g-line" d="${path}"/>
        <line class="g-cross" id="graph-cross" x1="0" x2="0" y1="${top}" y2="${H - bottom}" visibility="hidden"/>
        ${dots}
      </svg>
    </div>
    ${scored.length > 1 ? '' : `<p class="day-empty">${JOURNAL_LOOK.days(last.count)}</p>`}`;
}

// People and places: tap one to see every day with them
function journalPeopleHtml(entries) {
  const counts = { people: new Map(), places: new Map() };
  for (const entry of entries) {
    for (const key of ['people', 'places']) {
      for (const value of namesOf(entry, key)) counts[key].set(value, (counts[key].get(value) || 0) + 1);
    }
  }
  if (!counts.people.size && !counts.places.size) return `<p class="day-empty">${JOURNAL_LOOK.noPeople}</p>`;
  if (journalTag && !counts[journalTag.key].has(journalTag.value)) journalTag = null;

  const section = key => {
    if (!counts[key].size) return '';
    const chips = [...counts[key]].sort((a, b) => b[1] - a[1]).map(([value, count]) => {
      const on = journalTag?.key === key && journalTag.value === value;
      return `<button type="button" class="chip${on ? ' selected' : ''}" data-journal-tag="${key}" data-value="${escapeHtml(value)}">${escapeHtml(value)} <small>${count}</small></button>`;
    }).join('');
    return sectionLabel(JOURNAL_WORDS[key]) + `<div class="filter-chips wrap">${chips}</div>`;
  };

  const days = journalTag
    ? sectionLabel(escapeHtml(journalTag.value)) +
      journalRows(entries.filter(entry => namesOf(entry, journalTag.key).includes(journalTag.value)))
    : '';
  return section('people') + section('places') + days;
}

function setupJournalScreen() {
  const box = document.getElementById('journal-screen');
  if (!box) return;
  async function redraw() {
    box.innerHTML = await journalViewHtml(await getItemsInGroup('journal'));
    fillJournalPhotos(box);
  }
  hideMissingDraftPhotos(box);
  // What's kept here shows right away; the server's newer drafts when they come
  const freshDrafts = () => loadListDrafts().then(changed => {
    if (changed && journalView === 'list' && box.isConnected) redraw();
  });
  freshDrafts();

  box.addEventListener('click', event => {
    if (event.target.closest('[data-more-drafts]')) {
      draftDaysShown += DRAFT_DAYS;
      redraw();
      freshDrafts();
      return;
    }
    const view = event.target.closest('[data-journal-view]');
    if (view) { journalView = view.dataset.journalView; redraw(); return; }

    const tag = event.target.closest('[data-journal-tag]');
    if (tag) {
      const same = journalTag?.key === tag.dataset.journalTag && journalTag.value === tag.dataset.value;
      journalTag = same ? null : { key: tag.dataset.journalTag, value: tag.dataset.value };
      redraw();
    }
  });

  // The graph: touch or point at a week to read it
  box.addEventListener('pointerover', showWeek);
  box.addEventListener('pointerdown', showWeek);
  function showWeek(event) {
    const week = event.target.closest('[data-week]');
    const graph = document.getElementById('journal-graph');
    if (!week || !graph) return;
    const tip = JSON.parse(graph.dataset.tips).find(t => t.i === Number(week.dataset.week));
    if (!tip) return;
    document.getElementById('graph-tip').textContent = tip.text;
    const cross = document.getElementById('graph-cross');
    cross.setAttribute('x1', tip.x);
    cross.setAttribute('x2', tip.x);
    cross.setAttribute('visibility', 'visible');
    graph.querySelectorAll('.g-dot.on').forEach(dot => dot.classList.remove('on'));
    week.querySelector('.g-dot').classList.add('on');
  }
}

// ---------- The entry screen ----------

function journalEditorHtml(draft) {
  const area = (key, label) => ((draft[key] || '').trim() ? `
    <label class="text-block">
      <span class="label">${label}</span>
      <textarea data-key="${key}" dir="auto" rows="2">${escapeHtml(draft[key])}</textarea>
    </label>` : '');
  return `
    <form class="editor journal-editor" id="editor">
      <div class="day-head" id="score-field">
        <h2 class="journal-title" id="journal-title">${escapeHtml(journalTitle(draft.date))}</h2>
        <button type="button" class="day-score" id="day-score" aria-expanded="false" aria-label="${JOURNAL_WORDS.score}">${dayScoreHtml(draft.score)}</button>
        <div class="score-buttons" hidden>${scoreButtons(draft.score)}</div>
      </div>
      <div id="day-hero"></div>
      <p class="day-tonight" id="day-so-far" hidden>${JOURNAL_WORDS.soFar}</p>
      <textarea class="day-text" id="day-text" dir="auto" rows="1" aria-label="${JOURNAL_WORDS.happened}" hidden></textarea>
      <p class="day-tonight" id="day-tonight" hidden>${JOURNAL_WORDS.storyTonight}</p>
      <div id="day-story-button"></div>
      <p class="day-notice" id="day-notice" dir="auto" hidden></p>
      ${dayBoxHtml('day-add', JOURNAL_WORDS.addMore)}
      ${dayBoxHtml('day-answer')}
      <button type="button" class="day-quote-open" id="day-quote-open"${draft.quote || draft.quoteBy ? ' hidden' : ''}>${icon('plus')}${JOURNAL_WORDS.addQuote}</button>
      <div class="journal-quote" id="day-quote"${draft.quote || draft.quoteBy ? '' : ' hidden'}>
          <textarea data-key="quote" dir="auto" rows="1" placeholder="${JOURNAL_WORDS.quoteHint}" aria-label="${JOURNAL_WORDS.addQuote}">${escapeHtml(draft.quote || '')}</textarea>
          <label class="journal-quote-who"><span>${JOURNAL_WORDS.quoteBy}</span><input type="text" class="journal-quote-by" data-key="quoteBy" dir="auto" placeholder="${JOURNAL_WORDS.quoteBy}" value="${escapeHtml(draft.quoteBy || '')}"></label>
      </div>
      <details class="creami-more" id="journal-more">
        <summary>${JOURNAL_WORDS.details}</summary>
        <div id="day-details"></div>
        <div id="day-words"></div>
        ${area('answer', escapeHtml(draft.question || questionFor(draft.date || toISODate(new Date()))))}
        ${area('good', JOURNAL_WORDS.good)}
        ${area('hard', JOURNAL_WORDS.hard)}
        ${area('tomorrow', JOURNAL_WORDS.tomorrow)}
        ${(draft.tomorrow || '').trim() ? `<div id="tomorrow-reminder">${tomorrowButtonHtml(draft)}</div>` : ''}
        <details class="creami-more day-rest">
          <summary>${JOURNAL_WORDS.more}</summary>
          <div id="day-story-actions"></div>
          <div class="props">
            <label class="prop">${icon('calendar')}<span class="prop-name">תאריך</span>
              <input type="date" class="prop-input" data-key="date" value="${escapeHtml(draft.date || '')}" max="${toISODate(new Date())}"></label>
          </div>
          <div class="journal-photos tier-frame ${draft.score ? `tier-${scoreTier(draft.score)}` : ''}" id="journal-photos">${journalPhotosHtml(draft)}</div>
          ${chipsFieldHtml('people', JOURNAL_WORDS.people, JOURNAL_WORDS.addPeople, draft.people || [])}
          ${chipsFieldHtml('places', JOURNAL_WORDS.places, JOURNAL_WORDS.addPlaces, draft.places || [])}
          ${voiceFieldHtml(draft.voices)}
          <div id="journal-workouts"></div>
          <div id="journal-food"></div>
          <div id="journal-movies"></div>
          <div class="editor-actions">
            <button type="button" class="text-button" id="share-button">${icon('share', 'inline')} ${TEXT.share}</button>
            <button type="button" class="text-button danger" id="delete-button">${TEXT.deleteItem}</button>
          </div>
        </details>
      </details>
    </form>`;
}

// A box with its own הוספה (journaltext.js): #<id>-box around, #<id>-label above, #<id> the text, #<id>-button
function dayBoxHtml(id, label = '') {
  return `
      <div class="day-ask" id="${id}-box">
        <p id="${id}-label">${label}</p>
        <div class="day-add">
          <textarea id="${id}" dir="auto" rows="1" maxlength="1000" aria-labelledby="${id}-label"></textarea>
          <button type="button" class="pill-button approve" id="${id}-button" disabled>${JOURNAL_WORDS.add}</button>
        </div>
      </div>`;
}

function dayScoreHtml(score) {
  return score ? scoreBadge(score) : `<span class="score-badge none">${JOURNAL_WORDS.noScore}</span>`;
}

function scoreButtons(score) {
  return Array.from({ length: 10 }, (_, i) => i + 1).map(n =>
    `<button type="button" data-score="${n}" class="${n === score ? `on tier-${scoreTier(n)}` : ''}" aria-label="${n}">${n}</button>`
  ).join('');
}

function tomorrowButtonHtml(draft) {
  if (draft.tomorrowReminderId) {
    return `<a class="quiet-line text-button" href="#/item/${escapeHtml(draft.tomorrowReminderId)}">${icon('check', 'inline')} ${JOURNAL_WORDS.reminderMade}</a>`;
  }
  if (!(draft.tomorrow || '').trim()) return '';
  return `<button type="button" class="quiet-line text-button" data-make-reminder>${icon('bell', 'inline')} ${JOURNAL_WORDS.makeReminder}</button>`;
}

// Up to 10 photos and one video. making = 0..1 while a video is being made smaller.
const JOURNAL_MAX_PHOTOS = 10;
function journalPhotosHtml(draft, making = null) {
  const ids = draft.photos || [];
  const photos = ids.map((id, index) => `
    <div class="journal-photo">
      <img data-photo-id="${escapeHtml(id)}" data-size="full" alt="">
      <button type="button" class="journal-photo-remove" data-remove-journal-photo="${index}" aria-label="${JOURNAL_WORDS.removePhoto}">${icon('x')}</button>
    </div>`).join('');
  const addPhoto = ids.length < JOURNAL_MAX_PHOTOS ? `
    <label class="journal-photo add">${icon('camera')}<span>${JOURNAL_WORDS.addPhoto}</span>
      <input type="file" accept="image/*" multiple hidden data-journal-photo></label>` : '';
  let video = '';
  if (making !== null) {
    video = `
      <div class="journal-photo add making">
        <span>${JOURNAL_WORDS.makingVideo}${making >= 0 ? ` ${Math.round(making * 100)}%` : '…'}</span>
        <small>${JOURNAL_WORDS.stayHere}</small>
      </div>`;
  } else if (draft.video) {
    video = `
      <div class="journal-video">
        <video data-video-id="${escapeHtml(draft.video)}" controls playsinline preload="metadata"></video>
        <button type="button" class="journal-photo-remove" data-remove-journal-video aria-label="${JOURNAL_WORDS.removeVideo}">${icon('x')}</button>
      </div>`;
  } else {
    video = `
      <label class="journal-photo add" data-add-video>${icon('video')}<span>${JOURNAL_WORDS.addVideo}</span>
        <input type="file" accept="video/*" hidden data-journal-video></label>`;
  }
  return photos + addPhoto + video;
}

function chipsFieldHtml(key, label, hint, values) {
  return `
    <div class="chips-field" data-chips="${key}">
      <span class="label">${label}</span>
      <div class="chips-box">
        <span class="chips-selected">${values.map(v => chipHtml(v, true)).join('')}</span>
        <input type="text" class="chips-input" dir="auto" placeholder="${hint}" enterkeyhint="done">
      </div>
      <div class="chips-suggest"></div>
    </div>`;
}

function chipHtml(value, selected) {
  return selected
    ? `<button type="button" class="chip selected" data-chip-remove="${escapeHtml(value)}">${escapeHtml(value)} ×</button>`
    : `<button type="button" class="chip" data-chip-add="${escapeHtml(value)}">${escapeHtml(value)}</button>`;
}

// Names used before, most used first (for the suggestions under people / places)
async function usedBefore(key) {
  const counts = new Map();
  for (const entry of await getItemsInGroup('journal')) {
    for (const value of entry[key] || []) counts.set(value, (counts.get(value) || 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1]).map(([value]) => value);
}

// The journal parts of the item screen. editor = { id, draft }, saveSoon from editor.js
function setupJournalEditor(form, editor, saveSoon) {
  const draft = editor.draft;

  // Score: the badge opens 1-10, and choosing closes it. The same number again clears it
  const scoreRow = form.querySelector('.score-buttons');
  const scoreBadgeButton = form.querySelector('#day-score');
  const showScores = open => {
    scoreRow.hidden = !open;
    scoreBadgeButton.setAttribute('aria-expanded', open);
  };
  function drawScore() {
    scoreRow.innerHTML = scoreButtons(draft.score);
    scoreBadgeButton.innerHTML = dayScoreHtml(draft.score);
    form.querySelector('#journal-photos').className =
      `journal-photos tier-frame ${draft.score ? `tier-${scoreTier(draft.score)}` : ''}`;
  }
  scoreBadgeButton.addEventListener('click', () => showScores(scoreRow.hidden));
  scoreRow.addEventListener('click', event => {
    const button = event.target.closest('[data-score]');
    if (!button) return;
    const score = Number(button.dataset.score);
    draft.score = draft.score === score ? 0 : score;
    drawScore();
    showScores(false);
    haptic(5);
    saveSoon();
  });

  // The date: one entry per day. Picking a day that already has an entry opens that one, and this
  // entry keeps its own day (before 23.11 it was saved with the taken day and hid behind the other one).
  let savedDate = draft.date;
  form.querySelector('input[data-key="date"]').addEventListener('change', async event => {
    const iso = event.target.value;
    if (!iso) return;
    const other = await journalEntryFor(iso);
    if (other && other.id !== editor.id) {
      draft.date = savedDate;
      event.target.value = savedDate || '';
      showToast(JOURNAL_WORDS.dateTaken);
      replaceScreen(`#/item/${other.id}`);
      return;
    }
    savedDate = iso;
    form.querySelector('#journal-title').textContent = journalTitle(iso);
    showDraft(iso);
    showFood(iso);
    showMovies(iso);
  });

  // That day's sleep, steps and workouts (Health Connect / Strava; read-only, not part of the entry)
  async function showWorkouts(iso) {
    const [day, workouts] = await Promise.all([healthDayOn(iso), workoutsOn(iso)]);
    if ((draft.date || iso) !== iso) return;   // another day was picked meanwhile
    form.querySelector('#journal-workouts').innerHTML = dayActivityHtml(day, workouts);
  }

  // Saved here, and on the server too before it is asked to write (typing: only soon). true = it got there
  const save = async typing => {
    saveSoon();
    if (typing) return;
    await flushEditor();
    if (!hasStory(draft)) return true;
    // One that already started may not have this change; and with no connection don't wait long
    const sent = (async () => { if (syncRunning) await syncRunning; return syncNow(); })();
    return await Promise.race([sent, new Promise(done => setTimeout(done, 15000, 'slow'))]) === 'ok';
  };

  // The day itself: drawn from the copy kept here right away, and again when the server answers
  let drawnDraft = null;
  const drawHero = () => drawDayHero(form.querySelector('#day-hero'), draft, drawnDraft, id => {
    draft.cover = id;
    drawHero();
    saveSoon();
    showToast(DRAFT_WORDS.coverSet);
  }, id => {
    const changes = withoutPhoto(draft, id);
    const before = Object.fromEntries(Object.keys(changes).map(key => [key, draft[key] ?? (key === 'hiddenPhotos' ? [] : null)]));
    const put = values => { Object.assign(draft, values); redrawPhotos(); saveSoon(); };
    put(changes);
    showToast(DRAFT_WORDS.removed, { ms: 8000, action: TEXT.undo, onAction: () => { if (form.isConnected) put(before); } });
  });
  // The quote is only a small button until it's wanted
  form.querySelector('#day-quote-open').addEventListener('click', event => {
    event.currentTarget.hidden = true;
    form.querySelector('#day-quote').hidden = false;
    form.querySelector('#day-quote textarea').focus();
  });
  const chipFields = [];
  const storyBox = form.querySelector('#day-story-actions');
  const text = setupDayText(form, editor, { save, redraw: () => drawDay() });   // journaltext.js
  function drawDay(force = false) {
    const day = draft.date || toISODate(new Date());
    drawnDraft = keptDrafts().days[day] || null;
    const story = drawnDraft?.story;
    drawHero();
    text.drawText(force);
    const shown = !form.querySelector('#day-text').hidden;
    form.querySelector('#day-so-far').hidden = !(shown && hasStory(draft) && dayIsOpen(day));
    form.querySelector('#day-tonight').hidden = !(!shown && hasStory(draft) && day === toISODate(new Date()));
    const notice = form.querySelector('#day-notice');
    notice.textContent = drawnDraft?.notices?.[0] || '';
    notice.hidden = !notice.textContent;

    // The question and its box, until it's answered (it stays while the answer is on its way)
    const answered = (draft.answer || '').trim() || (draft.typed || []).some(line => line.q);
    const answerBox = form.querySelector('#day-answer-box');
    answerBox.hidden = !!answered && !answerBox.dataset.busy;
    if (!answered) form.querySelector('#day-answer-label').textContent = drawnDraft?.question || questionFor(day);

    form.querySelector('#day-details').innerHTML = dayDetailsHtml(draft, drawnDraft);
    const lines = ownLines(draft);
    form.querySelector('#day-words').innerHTML = lines.length ? sectionLabel(JOURNAL_WORDS.ownWords) + `<ul class="day-words">${lines.map(line => `
      <li dir="auto">${line.question ? `<small>${escapeHtml(line.question)}</small>` : ''}<span>${escapeHtml(line.text)}</span>${
        line.id ? `<button type="button" data-remove-line="${escapeHtml(line.id)}" aria-label="${TEXT.deleteItem}">${icon('x')}</button>` : ''}</li>`).join('')}</ul>` : '';
    const action = (name, label) => `<button type="button" class="text-button" data-story="${name}">${label}</button>`;
    // A day from before the stories, with automatic sentences in it: it can become one
    form.querySelector('#day-story-button').innerHTML = !hasStory(draft) && !draft.mine && draft.autoText ? action('rewrite', JOURNAL_WORDS.makeStory) : '';
    storyBox.innerHTML = [
      draft.mine ? action('back', JOURNAL_WORDS.storyBack) : '',
      hasStory(draft) && story?.text ? action('again', JOURNAL_WORDS.storyAgain) : '',
      hasStory(draft) && story?.canUndo ? action('undo', JOURNAL_WORDS.storyBefore) : '',
      draft.rewrite && !draft.mine ? action('own', JOURNAL_WORDS.backToOwn) : '',
    ].join('');
    chipFields.forEach(redraw => redraw());
  }

  async function showDraft(iso) {
    const day = iso || toISODate(new Date());
    drawDay();
    showWorkouts(day);
    const answer = await loadDrafts(day, day, true);
    if (!form.isConnected || (draft.date || day) !== day) return;
    drawDay();
    // Something of yours isn't in the story yet (it was offline then): now
    if (answer !== null && editor.id && storyWaits(draft, drawnDraft?.story)) {
      await text.store();
      text.ask('open');
    }
  }
  showDraft(draft.date);

  // The story's own buttons
  form.addEventListener('click', async event => {
    const name = event.target.closest('[data-story]')?.dataset.story;
    if (name) {
      event.target.disabled = true;
      if (name === 'rewrite' || name === 'own') draft.rewrite = name === 'rewrite';
      if (name === 'back') text.backToStory();
      if (name !== 'undo' && name !== 'again') drawDay();
      await text.store();
      if (name === 'own') return;
      const done = await text.ask(['again', 'undo'].includes(name) ? name : '');
      if (!form.isConnected) return;
      if (!done) showToast(JOURNAL_WORDS.storyFailed);
      drawDay();
      return;
    }
    const line = event.target.closest('[data-remove-line]')?.dataset.removeLine;
    if (line && confirm(JOURNAL_WORDS.removeLine)) {
      const gone = draft.typed.find(x => x.id === line);
      if (!hasStory(draft)) draft[textKey(draft)] = takeOut(draft[textKey(draft)] || '', gone.text);
      draft.typed = draft.typed.filter(x => x.id !== line);
      drawDay();
      await text.store();
      if (hasStory(draft)) text.ask();
    }
  });
  form.querySelector('#journal-more').addEventListener('toggle', event =>
    event.currentTarget.querySelectorAll('textarea').forEach(autoGrow), true);

  // That day's calories and protein from ארוחות (read-only; tap opens the meals)
  async function showFood(iso) {
    form.querySelector('#journal-food').innerHTML = await mealsDayHtml(iso || toISODate(new Date()));
  }
  showFood(draft.date);

  // Movies and shows seen that day (their "מתי ראיתי"; read-only here, tap one to open it)
  async function showMovies(iso) {
    const day = iso || toISODate(new Date());
    const seen = [...await getItemsInGroup('movies'), ...await getItemsInGroup('shows')]
      .filter(item => item.watchedOn === day);
    form.querySelector('#journal-movies').innerHTML = seen.length
      ? sectionLabel(JOURNAL_WORDS.movies) + rowList(seen.map(item => itemRow(item, '',
          { poster: posters[item.id]?.poster, end: item.rating ? `<span class="stars-small">${stars(item.rating)}</span>` : '' })))
      : '';
  }
  showMovies(draft.date);

  // "מחר" → a reminder for the next day
  form.addEventListener('input', event => {
    if (event.target.dataset.key === 'tomorrow' && !draft.tomorrowReminderId) {
      form.querySelector('#tomorrow-reminder').innerHTML = tomorrowButtonHtml(draft);
    }
  });
  // (the box shows only on old entries that already have something in it)
  form.querySelector('#tomorrow-reminder')?.addEventListener('click', async event => {
    if (!event.target.closest('[data-make-reminder]')) return;
    const lines = draft.tomorrow.trim().split('\n');
    const next = parseISODate(draft.date || toISODate(new Date()));
    next.setDate(next.getDate() + 1);
    const reminder = await addItem('reminders', {
      title: lines[0], text: lines.slice(1).join('\n'), date: toISODate(next), repeatYearly: false,
    });
    draft.tomorrowReminderId = reminder.id;
    form.querySelector('#tomorrow-reminder').innerHTML = tomorrowButtonHtml(draft);
    haptic();
    saveSoon();
  });

  // Photos (up to 10) and the video
  const photosBox = form.querySelector('#journal-photos');
  let making = null;
  function redrawPhotos() {
    drawHero();
    photosBox.innerHTML = journalPhotosHtml(draft, making);
    fillJournalPhotos(photosBox);
    fillJournalVideos(photosBox);
  }
  photosBox.addEventListener('change', async event => {
    const videoInput = event.target.closest('[data-journal-video]');
    if (videoInput?.files[0]) {
      const file = videoInput.files[0];
      making = 0;
      redrawPhotos();
      let lastShown = 0;
      try {
        const id = await addJournalVideo(file, part => {
          if (part - lastShown < 0.02) return;
          lastShown = part;
          const label = photosBox.querySelector('.making span');
          if (label) label.textContent = `${JOURNAL_WORDS.makingVideo} ${Math.round(part * 100)}%`;
        });
        draft.video = id;
        making = null;
        redrawPhotos();
        saveSoon();
        const record = await getPhotoRecord(id).catch(() => null);
        if (record && record.seconds >= VIDEO_MAX_SECONDS) showToast(JOURNAL_WORDS.videoCut);
      } catch (error) {
        making = null;
        redrawPhotos();
        alert(`${JOURNAL_WORDS.videoError}
(${error?.name || ''} ${error?.message || error})`);
      }
      return;
    }
    const input = event.target.closest('[data-journal-photo]');
    if (!input || !input.files[0]) return;
    // You can pick several at once
    const room = JOURNAL_MAX_PHOTOS - (draft.photos || []).length;
    const files = [...input.files].slice(0, room);
    const extra = input.files.length > room;
    // Read every picked file before the first redraw: the redraw removes this input, and on
    // Android the files of a removed input often can't be read any more (2026-12-02)
    const picked = await Promise.all(files.map(file => readPicked(file, 'image/jpeg').catch(error => error)));
    let failed = null;
    for (const file of picked) {
      try {
        if (file instanceof Error) throw file;
        const id = await addJournalPhoto(file);
        draft.photos = [...(draft.photos || []), id].slice(0, JOURNAL_MAX_PHOTOS);
        redrawPhotos();
        saveSoon();
      } catch (error) {
        failed = error;
      }
    }
    if (failed) {
      window.reportDiag?.({ error: `journal photo: ${failed?.name || ''} ${failed?.message || failed}` });
      alert(`${TEXT.photoError}
(${failed?.name || ''} ${failed?.message || failed})`);
    } else if (extra) showToast(JOURNAL_WORDS.tooManyPhotos);
  });
  photosBox.addEventListener('click', async event => {
    // Inside the phone app (APK): Android's own gallery, uploaded in the background
    if (nativeApp() && event.target.closest('[data-add-video]')) {
      event.preventDefault();
      if (making !== null) return;
      making = -1;
      redrawPhotos();
      try {
        const picked = await pickJournalVideoNative();
        making = null;
        if (picked) {
          draft.video = picked.id;
          saveSoon();
          if (picked.seconds > VIDEO_MAX_SECONDS) showToast(JOURNAL_WORDS.videoCut);
        }
        redrawPhotos();
      } catch (error) {
        making = null;
        redrawPhotos();
        alert(`${JOURNAL_WORDS.videoError}
(${error?.message || error})`);
      }
      return;
    }
    if (event.target.closest('[data-remove-journal-video]')) {
      event.preventDefault();
      if (!confirm(JOURNAL_WORDS.removeVideo + '?')) return;
      draft.video = '';
      redrawPhotos();
      saveSoon();
      return;
    }
    const remove = event.target.closest('[data-remove-journal-photo]');
    if (!remove) return;
    event.preventDefault();
    if (!confirm(JOURNAL_WORDS.removePhoto + '?')) return;
    const gone = (draft.photos || [])[Number(remove.dataset.removeJournalPhoto)];
    draft.photos = (draft.photos || []).filter(id => id !== gone);
    if (draft.cover === gone) draft.cover = null;
    redrawPhotos();
    saveSoon();
  });

  // People and places: chips
  form.querySelectorAll('[data-chips]').forEach(async field => {
    const key = field.dataset.chips;
    const input = field.querySelector('.chips-input');
    const suggestBox = field.querySelector('.chips-suggest');
    const used = await usedBefore(key);

    // What the server knows is already there; it becomes your list only when you change it
    const shown = () => (hasStory(draft) ? namesOf(draft, key, drawnDraft) : draft[key] || []);
    function redraw() {
      const values = shown();
      field.querySelector('.chips-selected').innerHTML = values.map(v => chipHtml(v, true)).join('');
      const typed = input.value.trim();
      const suggestions = used.filter(v => !values.includes(v) && (!typed || v.includes(typed))).slice(0, 8);
      suggestBox.innerHTML = suggestions.map(v => chipHtml(v, false)).join('');
    }
    function add(value) {
      value = value.trim().replace(/,$/, '').trim();
      if (!value || shown().includes(value)) return;
      draft[key] = [...shown(), value];
      if (!used.includes(value)) used.unshift(value);
      input.value = '';
      redraw();
      saveSoon();
    }

    input.addEventListener('keydown', event => {
      if (event.key === 'Enter') { event.preventDefault(); add(input.value); }
    });
    input.addEventListener('input', () => {
      if (input.value.includes(',')) add(input.value);
      else redraw();
    });
    input.addEventListener('blur', () => { if (input.value.trim()) add(input.value); });
    field.addEventListener('click', event => {
      const addButton = event.target.closest('[data-chip-add]');
      if (addButton) { add(addButton.dataset.chipAdd); return; }
      const removeButton = event.target.closest('[data-chip-remove]');
      if (removeButton) {
        draft[key] = shown().filter(v => v !== removeButton.dataset.chipRemove);
        redraw();
        saveSoon();
      }
    });
    chipFields.push(redraw);
    redraw();
  });

  // This screen joined an entry that came from another device (journaltext.js)
  form.addEventListener('day-joined', () => {
    drawScore();
    redrawPhotos();
    drawDay(true);
  });

  fillJournalPhotos(form);
  fillJournalVideos(form);
}

// ---------- Settings: the evening question and the morning memories ----------

async function journalSettingsHtml() {
  let options = null;
  try {
    const response = await fetch(`${SERVER}/journal/settings`, { signal: AbortSignal.timeout(5000) });
    if (response.ok) options = await response.json();
  } catch { /* offline */ }
  const disabled = !options;
  return sectionLabel(JOURNAL_WORDS.journalSettings) + rowList([
    settingRow({ id: 'set-evening', iconName: 'book', title: JOURNAL_WORDS.eveningTitle,
      sub: disabled ? TEXT.syncNoServer : JOURNAL_WORDS.eveningSub,
      end: `<select class="journal-hour" data-journal-hour aria-label="${JOURNAL_WORDS.eveningHour}" ${disabled ? 'disabled' : ''}>${[20, 21, 22, 23].map(hour =>
        `<option value="${hour}"${hour === (options?.eveningHour ?? 23) ? ' selected' : ''}>${hour}:00</option>`).join('')}</select>${
        switchHtml('journal-evening', options?.evening, disabled)}` }),
    settingRow({ id: 'set-morning', iconName: 'sparkle', title: JOURNAL_WORDS.morningTitle,
      sub: disabled ? '' : JOURNAL_WORDS.morningSub,
      end: switchHtml('journal-morning', options?.morning, disabled) }),
    ...await healthSettingsRows(),
    ...await phoneTimeSettingsRows(),
    ...await stravaSettingsRows(),
  ]);
}

document.addEventListener('change', async event => {
  const box = event.target.closest?.('[data-journal-hour]');
  if (!box) return;
  const hour = Number(box.value);
  const result = await postToServer('/journal/settings', { eveningHour: hour }).catch(() => null);
  if (result?.eveningHour !== hour) {
    box.value = result?.eveningHour ?? box.querySelector('[selected]')?.value;
    showToast(TEXT.syncNoServer);
  }
});

async function changeJournalSetting(name, on) {
  const key = name === 'journal-evening' ? 'evening' : 'morning';
  const result = await postToServer('/journal/settings', { [key]: on });
  if (result[key] !== on) throw new Error(TEXT.syncNoServer);
}
