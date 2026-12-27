// ============================================================
// WHAT THE SERVER KNOWS ABOUT EACH DAY
// The home server puts together every day from what was recorded anyway
// (journal_draft.py in ~/notify): the story (journal_story.py, journaltext.js),
// a question, the details (places, runs, steps, meals, PC time...), the
// route and a few photos. The photos stay on the home server.
// The last drafts seen are kept on the device for when it's offline.
// ============================================================

const DRAFT_WORDS = {
  more: 'עוד ימים',
  enlarge: 'כל התמונות של היום',
  close: 'סגירה',
  makeCover: 'להפוך לתמונה הראשית',
  isCover: 'התמונה הראשית',
  coverSet: 'זאת התמונה הראשית של היום',
  remove: 'להסיר מהיום',
  removed: 'הוסר מהיום',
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
// todayToo: today as it is by now (the day's screen); the list shows today only from the evening.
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

function keepStory(day, story) {
  const kept = keptDrafts();
  kept.days[day] = { date: day, photos: [], ...kept.days[day], story };
  try { localStorage.setItem('journal-drafts', JSON.stringify(kept)); } catch { /* full: fine */ }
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

// "פרטי היום": the plain facts, one row each. People and places are yours if you changed them.
const DETAIL_WORDS = {
  places: 'מקומות', people: 'אנשים', workout: 'אימון', steps: 'צעדים', sleep: 'שינה', meals: 'אוכל', watched: 'צפייה', pc: 'מחשב', sites: 'אתרים',
};
function dayDetailsHtml(entry, draft) {
  const known = new Map(draft?.details || []);
  const rows = Object.entries(DETAIL_WORDS).map(([key, label]) => {
    const value = ['places', 'people'].includes(key) ? namesOf(entry, key, draft).join(', ') : known.get(key);
    const row = value ? `<div><dt>${label}</dt><dd dir="auto">${escapeHtml(value)}</dd></div>` : '';
    return key === 'places' ? row + draftRouteHtml(draft?.route) : row;
  }).join('');
  return rows ? `<dl class="day-details">${rows}</dl>` : '';
}

// ---------- The day's photos: yours and the ones the server found ----------

// The best one first: the one you chose ("cover"), else your first photo, else the server's pick
// One of the server's that you took off the day (hiddenPhotos) stays off; it's still in your gallery.
function dayPhotos(entry, draft) {
  const own = (entry.photos || []).map(id => ({ own: id }));
  const found = (draft?.photos || []).filter(id => !(entry.hiddenPhotos || []).includes(id)).sort((a, b) => (b === draft.best) - (a === draft.best)).map(id => ({ found: id }));
  const all = [...own, ...found];
  if (!entry.cover) return all;
  const chosen = photo => (photo.own || photo.found) === entry.cover;
  // One of the server's that isn't among its picks any more still counts
  return [all.find(chosen) || { found: entry.cover }, ...all.filter(photo => !chosen(photo))];
}

async function fillDayPhoto(img, photo) {
  const src = photo.own ? await journalPhotoBlob(photo.own, false).then(blob => blob && photoUrl(blob)) : draftPhotoSrc(photo.found, false);
  if (src) img.src = src;
  else img.dispatchEvent(new Event('error'));
}

// Take a photo or the video off the day. Returns what changes in the entry.
function withoutPhoto(entry, id) {
  if (id === entry.video) return { video: '' };
  const own = (entry.photos || []).includes(id);
  return {
    ...(own ? { photos: entry.photos.filter(other => other !== id) } : { hiddenPhotos: [...new Set([...(entry.hiddenPhotos || []), id])] }),
    ...(entry.cover === id ? { cover: null } : {}),
  };
}

// One large picture; the rest open from it. A photo that's gone leaves no empty space.
// onCover(id): another photo was chosen as the main one. onRemove(id): this one was taken off the day
function drawDayHero(box, entry, draft, onCover, onRemove) {
  const photos = dayPhotos(entry, draft);
  const now = JSON.stringify([photos, entry.video]);
  if (box.dataset.now === now) return;
  box.dataset.now = now;
  if (!photos.length) {
    box.innerHTML = entry.video ? `<div class="journal-video"><video data-video-id="${escapeHtml(entry.video)}" controls playsinline preload="metadata"></video></div>` : '';
    fillJournalVideos(box);
    return;
  }
  const count = photos.length + (entry.video ? 1 : 0);
  box.innerHTML = `<button type="button" class="day-hero" aria-label="${DRAFT_WORDS.enlarge}"><img alt="">${count > 1 ? `<span>${count}</span>` : ''}</button>`;
  const img = box.querySelector('img');
  let shown = 0;
  img.addEventListener('error', () => {   // that one is gone or can't be reached: the next one
    shown += 1;
    if (shown < photos.length) { fillDayPhoto(img, photos[shown]); return; }
    box.replaceChildren();
    delete box.dataset.now;
  });
  box.querySelector('button').addEventListener('click', () => openDayPhotos(photos, entry.video, onCover, onRemove));
  fillDayPhoto(img, photos[0]);
}

// All of them, across the screen, the main one first; swipe between them, tap or go back to close
function openDayPhotos(photos, video, onCover, onRemove) {
  const removeButton = id => `<button type="button" class="day-remove" data-remove="${escapeHtml(id)}">${icon('trash')}${DRAFT_WORDS.remove}</button>`;
  const view = document.createElement('dialog');
  view.className = 'day-viewer';
  view.innerHTML = `<div>${photos.map((photo, i) => `<figure><img alt="">${photos.length < 2 ? '' : i
      ? `<button type="button" class="day-cover" data-cover="${escapeHtml(photo.own || photo.found)}">${icon('star')}${DRAFT_WORDS.makeCover}</button>`
      : `<span class="day-cover">${icon('check')}${DRAFT_WORDS.isCover}</span>`}${removeButton(photo.own || photo.found)}</figure>`).join('')}${
    video ? `<figure><video data-video-id="${escapeHtml(video)}" controls playsinline preload="metadata"></video>${removeButton(video)}</figure>` : ''}</div>
    <button type="button" aria-label="${DRAFT_WORDS.close}">${icon('x')}</button>`;
  document.body.append(view);
  view.querySelectorAll('img').forEach((img, i) => {
    img.addEventListener('error', () => img.parentElement.remove(), { once: true });
    fillDayPhoto(img, photos[i]);
  });
  fillJournalVideos(view);
  const close = () => view.close();
  window.addEventListener('hashchange', close, { once: true });
  view.addEventListener('close', () => { window.removeEventListener('hashchange', close); view.remove(); });
  view.addEventListener('click', event => {
    if (event.target.closest('video')) return;
    const cover = event.target.closest('[data-cover]')?.dataset.cover;
    const gone = event.target.closest('[data-remove]')?.dataset.remove;
    close();
    if (cover) onCover(cover);
    if (gone) onRemove(gone);
  });
  view.showModal();
}

// ---------- People and places: filled in from what the server knows ----------

// Your own list, or else what the server knows. An empty list you left on such a day stays empty.
function namesOf(entry, key, autoDraft = keptDrafts().days[entry.date]) {
  if (entry[key]?.length) return entry[key];
  return entry[key] && (entry.date || '') >= STORY_FROM ? [] : autoDraft?.[key] || [];
}

// ---------- The journal's list: written days and days that only have a draft ----------

function hideMissingDraftPhotos(box) {
  box.addEventListener('error', event => {
    if (event.target.matches?.('img[data-draft-thumb]')) event.target.remove();
  }, true);
}

function draftThumb(draft, id = dayPhotos({}, draft)[0]?.found) {
  return id ? `<img class="thumb journal-thumb" data-draft-thumb src="${escapeHtml(draftPhotoSrc(id))}" loading="lazy" alt="">` : '';
}

function draftRow(draft) {
  const thumb = draftThumb(draft);
  return `
    <a class="row" href="#/journal/${draft.date}">
      <span class="row-main">
        <span class="row-title">${escapeHtml(journalTitle(draft.date))}</span>
        ${draft.story?.text || draft.text ? `<span class="row-sub">${escapeHtml(draft.story?.text || draft.text)}</span>` : ''}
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
