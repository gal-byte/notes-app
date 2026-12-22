// ============================================================
// WHAT THE SERVER KNOWS ABOUT EACH DAY
// The home server puts together every day from what was recorded anyway
// (journal_draft.py in ~/notify): sentences (where, with whom, sleep, run,
// steps, meals, movies, PC time), people, places, the route and a few photos.
// The sentences are the day's text (journaltext.js), and only they are
// updated when later data comes. The photos stay on the home server.
// The last drafts seen are kept on the device for when it's offline.
// ============================================================

const DRAFT_WORDS = {
  more: 'עוד ימים',
  enlarge: 'הגדלת התמונה',
  route: 'המסלול של היום',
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

// Ask the server for these days. True when something is different from the copy here, null when there's no answer.
// todayToo: today as it is by now (the day's screen); the list shows today only from 21:00.
async function loadDrafts(from, to, todayToo = false) {
  try {
    const response = await fetch(`${SERVER}/journal/drafts?from=${from}&to=${to}${todayToo ? '&today=1' : ''}`, { signal: AbortSignal.timeout(6000) });
    if (!response.ok) return null;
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
    return null;   // offline: the copy stays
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

// Under the day's text: photos and what was unusual. An entry from before the text wrote itself
// keeps its own words, and what the server knows is shown here above them.
function draftHtml(draft, withText) {
  if (!draft) return '';
  const text = withText && draft.text ? `<p dir="auto">${escapeHtml(draft.text)}</p>` : '';
  const notices = (draft.notices || []).map(line => `<p class="draft-notice" dir="auto">✨ ${escapeHtml(line)}</p>`).join('');
  const photos = (draft.photos || []).map(id => `
    <button type="button" class="draft-photo" data-draft-photo="${escapeHtml(id)}" aria-label="${DRAFT_WORDS.enlarge}">
      <img src="${escapeHtml(draftPhotoSrc(id))}" alt=""></button>`).join('');
  if (!text && !notices && !photos) return '';
  return `<div class="journal-draft">${text}${notices}${photos ? `<div class="draft-photos">${photos}</div>` : ''}</div>`;
}

// ---------- People and places: filled in from what the server knows ----------

// Your own list, or else what the server knows. An empty list you left on such a day stays empty.
function namesOf(entry, key, autoDraft = keptDrafts().days[entry.date]) {
  if (entry[key]?.length) return entry[key];
  return entry[key] && entry.auto ? [] : autoDraft?.[key] || [];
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
