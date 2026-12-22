// ============================================================
// THE JOURNAL'S AUTOMATIC DRAFT
// Every evening from 21:00 the home server has a short text about
// the day (where, with whom, run, steps, PC time) and a few of its
// photos, from what was recorded anyway (journal_draft.py in ~/notify).
// Shown above the day's own fields, and in the journal's list also
// for days with nothing written. It is never part of the entry by
// itself, so a draft that changes later can't touch what you wrote.
// "לצרף למה שכתבתי" adds its text to "מה היה היום", after your words
// (COMBINING below). The photos stay on the home server.
// The last drafts seen are kept on the device for when it's offline.
// ============================================================

const DRAFT_WORDS = {
  title: 'נכתב לבד',
  more: 'עוד ימים',
  enlarge: 'הגדלת התמונה',
  route: 'המסלול של היום',
  add: 'לצרף למה שכתבתי',
  update: 'לעדכן את מה שצורף',
  added: 'צורף ל"מה היה היום"',
};
const DRAFT_DAYS = 60;          // how many days back the list asks for, and how many "עוד ימים" adds
let draftDaysShown = DRAFT_DAYS;

// { since: "2026-12-01", days: { "2026-12-14": {date, text, photos, steps…} } }
let draftCopy = null;
function keptDrafts() {
  if (!draftCopy) {
    try { draftCopy = JSON.parse(localStorage.getItem('journal-drafts')); } catch { /* starts empty */ }
    if (!draftCopy?.days) draftCopy = { since: '', days: {} };
  }
  return draftCopy;
}

// Ask the server for these days. True when something is different from the copy here.
async function loadDrafts(from, to) {
  try {
    const response = await fetch(`${SERVER}/journal/drafts?from=${from}&to=${to}`, { signal: AbortSignal.timeout(6000) });
    if (!response.ok) return false;
    const data = await response.json();
    const kept = keptDrafts();
    const days = Object.fromEntries(Object.entries(kept.days).filter(([iso]) => iso < from || iso > to));
    for (const day of data.days || []) days[day.date] = day;
    const sorted = value => JSON.stringify(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)));
    const changed = kept.since !== data.since || sorted(days) !== sorted(kept.days);
    draftCopy = { since: data.since || '', days };
    if (changed) {
      try { localStorage.setItem('journal-drafts', JSON.stringify(draftCopy)); } catch { /* full: fine */ }
    }
    return changed;
  } catch {
    return false;   // offline: the copy stays
  }
}

function daysAgo(n) {
  const day = todayStart();
  day.setDate(day.getDate() - n);
  return toISODate(day);
}

function loadListDrafts() {
  return loadDrafts(daysAgo(draftDaysShown), toISODate(new Date()));
}

function draftPhotoSrc(id, thumb = true) {
  return `${SERVER}/journal/photo/${encodeURIComponent(id)}${thumb ? '?thumb' : ''}`;
}

// ---------- The day's screen ----------

// Where the day went: a line and its numbered stops, with no map underneath. The server sends
// only the shape ({ w, h, path: [[x, y]], stops: [{ x, y, name }] }), never the real positions.
function draftRouteHtml(route) {
  const points = (route?.path || []).map(([x, y]) => [Number(x), Number(y)]);
  if (points.length < 2 || points.flat().some(n => !Number.isFinite(n))) return '';
  const stops = route.stops || [];
  const line = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('');
  const dots = stops.map((stop, i) => `
      <circle cx="${Number(stop.x)}" cy="${Number(stop.y)}" r="9"/>
      <text x="${Number(stop.x)}" y="${Number(stop.y)}" dy="0.35em">${i + 1}</text>`).join('');
  const names = stops.map((stop, i) => `<li><b>${i + 1}</b> <span dir="auto">${escapeHtml(stop.name)}</span></li>`).join('');
  return `<figure class="draft-route">
      <svg viewBox="0 0 ${Number(route.w)} ${Number(route.h)}" role="img" aria-label="${DRAFT_WORDS.route}"><path d="${line}"/>${dots}</svg>
      ${names ? `<ol>${names}</ol>` : ''}
    </figure>`;
}

// The question for a day: the draft's own, about what happened, else the general one
function dayQuestion(iso) {
  return keptDrafts().days[iso]?.question || questionFor(iso);
}

function draftHtml(draft) {
  if (!draft) return '';
  const photos = (draft.photos || []).map(id => `
    <button type="button" class="draft-photo" data-draft-photo="${escapeHtml(id)}" aria-label="${DRAFT_WORDS.enlarge}">
      <img src="${escapeHtml(draftPhotoSrc(id))}" alt=""></button>`).join('');
  return `${sectionLabel(DRAFT_WORDS.title)}
    <div class="journal-draft">
      ${draft.text ? `<p id="draft-text" dir="auto">${escapeHtml(draft.text)}</p>
      <button type="button" class="text-button draft-add" id="draft-add" hidden></button>` : ''}
      ${(draft.notices || []).map(text => `<p class="draft-notice" dir="auto">✨ ${escapeHtml(text)}</p>`).join('')}
      ${draftRouteHtml(draft.route)}
      ${photos ? `<div class="draft-photos">${photos}</div>` : ''}
    </div>`;
}

// ---------- COMBINING: the draft's text inside "מה היה היום" ----------
// The entry keeps the text that was added in "autoText", to know later what is yours and what
// isn't. Your own words are never changed: only that exact added text is ever replaced or removed.

// The draft's text as you would write it ("הייתי…"); older kept drafts have only "היית…"
function combinableText(autoDraft) {
  return autoDraft?.mine || autoDraft?.text || '';
}

const sentencesOf = text => (text || '').split(/(?<=\.)\s+/).filter(Boolean);

// 'add' = not there yet · 'update' = an older version is there, untouched · '' = nothing to offer
function combineState(happened, added, latest) {
  const text = happened || '';
  if (!latest || text.includes(latest)) return '';
  if (added && text.includes(added)) return 'update';
  // Something that starts like the added text is still there: you changed it by hand, so it's yours now
  const words = text.split(/\s+/);
  return sentencesOf(added).some(sentence => words.includes(sentence.split(' ')[0])) ? '' : 'add';
}

function combineText(happened, added, latest) {
  const text = happened || '';
  const state = combineState(text, added, latest);
  if (state === 'update') return text.replace(added, () => latest);
  if (state === 'add') return text.trim() ? `${text}\n\n${latest}` : latest;
  return text;
}

// "ביטול": what was there before comes back, and anything typed since stays
function uncombineText(happened, latest, before) {
  if (before) return happened.replace(latest, () => before);
  return happened.replace(`\n\n${latest}`, '').replace(latest, '');
}

// The button under the draft's text. Once the text is in the entry, the card doesn't repeat it.
function setupCombine(form, editor, currentDraft) {
  const draft = editor.draft;
  const box = form.querySelector('textarea[data-key="happened"]');
  const opened = box.value;
  const change = (text, added) => {
    draft.autoText = added;
    box.value = text;
    box.dispatchEvent(new Event('input', { bubbles: true }));   // grows the box and saves (editor.js)
  };
  function refresh() {
    const button = form.querySelector('#draft-add');
    form.querySelector('#journal-draft').hidden = false;
    if (!button) return;
    const latest = combinableText(currentDraft());
    const state = combineState(box.value, draft.autoText, latest);
    button.hidden = !state;
    button.innerHTML = state ? `${icon(state === 'add' ? 'plus' : 'sync', 'inline')} ${DRAFT_WORDS[state]}` : '';
    const inEntry = !!latest && box.value.includes(latest);
    form.querySelector('#draft-text').hidden = inEntry;
    // Nothing else in the card: no empty frame
    form.querySelector('#journal-draft').hidden = inEntry && !form.querySelector('.draft-notice, .draft-route, .draft-photos');
  }
  box.addEventListener('input', refresh);
  form.querySelector('#journal-draft').addEventListener('click', async event => {
    if (!event.target.closest('#draft-add')) return;
    // Another device wrote here while this screen was open: add to its text, not to the old one
    const stored = editor.id ? await getItem(editor.id) : null;
    if (!box.isConnected) return;
    if (stored && box.value === opened && (stored.happened || '') !== opened) {
      box.value = stored.happened || '';
      draft.autoText = stored.autoText || '';
    }
    const latest = combinableText(currentDraft());
    const state = combineState(box.value, draft.autoText, latest);
    if (!state) { change(box.value, draft.autoText || ''); return; }
    const before = state === 'update' ? draft.autoText : '';
    change(combineText(box.value, draft.autoText, latest), latest);
    box.scrollIntoView({ block: 'center' });
    haptic();
    showToast(DRAFT_WORDS.added, {
      action: TEXT.undo,
      onAction: () => {
        const text = uncombineText(box.value, latest, before);
        if (box.isConnected && text !== box.value) change(text, before);   // changed by hand since: it stays
      },
    });
  });
  return refresh;
}

// ---------- Places: the phone keeps track of them, so the entry doesn't ask ----------

// Your own places, or else the ones the phone knew that day
function placesOf(entry) {
  return entry.places?.length ? entry.places : keptDrafts().days[entry.date]?.places || [];
}

// Tap a photo: big, across the screen. Tap again: small. A photo that's gone disappears.
function setupDraftPhotos(box) {
  box.addEventListener('click', event => {
    const button = event.target.closest('[data-draft-photo]');
    if (!button) return;
    const big = button.classList.toggle('big');
    if (big) button.querySelector('img').src = draftPhotoSrc(button.dataset.draftPhoto, false);
  });
  hideMissingDraftPhotos(box);
}

function hideMissingDraftPhotos(box) {
  box.addEventListener('error', event => {
    if (event.target.matches?.('[data-draft-photo] img')) event.target.parentElement.remove();
    else if (event.target.matches?.('img[data-draft-thumb]')) event.target.remove();
  }, true);
}

// ---------- The journal's list: written days and days that only have a draft ----------

function draftThumb(draft) {
  const id = draft?.photos?.[0];
  return id ? `<img class="thumb journal-thumb" data-draft-thumb src="${escapeHtml(draftPhotoSrc(id))}" loading="lazy" alt="">` : '';
}

function draftRow(draft) {
  const thumb = draftThumb(draft);
  return `
    <a class="row" href="#/journal/${draft.date}">
      <span class="row-main">
        <span class="row-title">${escapeHtml(journalTitle(draft.date))}</span>
        ${draft.text ? `<span class="row-sub">${escapeHtml(draft.text)}</span>` : ''}
      </span>
      ${thumb ? `<span class="row-end">${thumb}</span>` : ''}
    </a>`;
}

function journalDaysHtml(entries) {
  const { since, days } = keptDrafts();
  const oldest = daysAgo(draftDaysShown);
  const written = new Set(entries.map(entry => entry.date));
  const rows = [
    ...entries.map(entry => ({ date: entry.date, html: journalRow(entry, false, days[entry.date]) })),
    ...Object.values(days).filter(draft => draft.date >= oldest && !written.has(draft.date))
      .map(draft => ({ date: draft.date, html: draftRow(draft) })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  if (!rows.length) return '';
  return rowList(rows.map(row => row.html)) + (since && since < oldest
    ? `<button type="button" class="quiet-line text-button" data-more-drafts>${DRAFT_WORDS.more}</button>` : '');
}
