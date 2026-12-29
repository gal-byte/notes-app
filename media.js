// ============================================================
// MOVIES, SHOWS AND REELS
// Posters, the movie page, playing on the TV, and the reels list and page.
// Split out of sections.js, which draws the group lists.
// ============================================================

// POSTERS
// The TV hub finds each movie and show once on its movie site; the server passes the posters on
// ({ note id: { poster, year } }). Kept on the phone, so the list shows them at once and offline.
let posters = (() => {
  try { return JSON.parse(localStorage.getItem('posters')) || {}; } catch { return {}; }
})();
let postersAt = 0;

function posterImg(url) {
  return `<img class="thumb poster" src="${escapeHtml(url)}" alt="" loading="lazy">`;
}

function posterBig({ poster }) {
  return `<div class="poster-side"><img class="poster-big" src="${escapeHtml(poster)}" alt=""></div>`;
}

// ---------- The movie page ----------
// The TV hub also gets each title's details from TMDB (summary, runtime, genres, cast, trailer, where it
// streams in Israel); the server passes them on at /movie/<note id>. Kept on the phone per movie, so the
// page draws at once (and offline), then updates.
const TV_HUB = 'https://home-server.tail7870b4.ts.net:8801';
const MOVIE_WORDS = {
  onTv: 'לנגן בטלוויזיה', trailer: 'טריילר', streaming: 'לצפייה ב', cast: 'שחקנים',
  director: 'בימוי', creator: 'יצירה', minutes: 'דק׳', seasons: n => n === 1 ? 'עונה אחת' : `${n} עונות`,
  opening: 'נפתח בטלוויזיה', tvError: 'הטלוויזיה לא ענתה', credit: 'המידע מ-TMDB',
};

function movieCached(id) {
  try { return JSON.parse(localStorage.getItem('movie:' + id)); } catch { return null; }
}

function runtimeText(minutes) {
  const m = Number(minutes);
  if (!m) return '';
  return m < 60 ? `${m} ${MOVIE_WORDS.minutes}` : `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} ש׳`;
}

// year · 1:59 ש׳ · דרמה, מותחן · TMDB 7.4
function movieMetaHtml(movie, found) {
  const bits = [movie?.year || found?.year,
    movie?.seasons ? MOVIE_WORDS.seasons(movie.seasons) : runtimeText(movie?.runtime),
    (movie?.genres || []).join(', '),
    movie?.score ? `TMDB ${movie.score}` : ''].filter(Boolean);
  return bits.map(b => `<span>${escapeHtml(String(b))}</span>`).join('');
}

function movieBackdropHtml(movie) {
  return movie?.backdrop ? `<img class="movie-backdrop" src="${escapeHtml(movie.backdrop)}" alt="">` : '';
}

// The top of a movie or show page: backdrop, the poster beside the title, and the short facts
function posterHead(id, titleHtml) {
  refreshPosters();
  const found = posters[id];
  const movie = id ? movieCached(id) : null;
  if (id) setTimeout(() => loadMovie(id));
  return `<div class="movie-head${movie?.backdrop ? ' has-backdrop' : ''}" id="movie-head">
      <div class="movie-backdrop-box" id="movie-backdrop">${movieBackdropHtml(movie)}</div>
      <div class="poster-head">${found?.poster ? posterBig(found) : ''}<div class="poster-title">${titleHtml}
        <div class="movie-meta" id="movie-meta">${movieMetaHtml(movie, found)}</div></div></div>
    </div>`;
}

// Under the list / stars rows: play on the TV, trailer, where it streams, summary, cast
function movieMoreHtml(id, movie) {
  if (!id) return '';
  const m = movie || {};
  const actions = `<div class="movie-actions">
      <button type="button" class="pill-button" data-play-tv>${icon('tv', 'inline')} ${MOVIE_WORDS.onTv}</button>
      ${m.trailer ? `<a class="pill-button" href="https://www.youtube.com/watch?v=${encodeURIComponent(m.trailer)}" target="_blank" rel="noopener">${icon('play', 'inline')} ${MOVIE_WORDS.trailer}</a>` : ''}
    </div>`;
  const providers = m.providers?.length ? `<a class="movie-providers" href="${escapeHtml(m.providersLink || m.tmdbUrl || '#')}" target="_blank" rel="noopener">
      <span>${MOVIE_WORDS.streaming}</span>${m.providers.map(p => `<img src="${escapeHtml(p.logo)}" alt="${escapeHtml(p.name)}" title="${escapeHtml(p.name)}">`).join('')}</a>` : '';
  const people = m.directors?.length
    ? `<div class="movie-crew">${m.seasons ? MOVIE_WORDS.creator : MOVIE_WORDS.director}: ${escapeHtml(m.directors.join(', '))}</div>` : '';
  const overview = m.overview ? `<p class="movie-overview" dir="auto">${m.tagline ? `<em>${escapeHtml(m.tagline)}</em> ` : ''}${escapeHtml(m.overview)}</p>` : '';
  const cast = m.cast?.length ? `<span class="label movie-label">${MOVIE_WORDS.cast}</span><div class="cast-row">${m.cast.map(c => `
      <div class="cast">${c.photo ? `<img src="${escapeHtml(c.photo)}" alt="" loading="lazy">` : `<span class="cast-blank">${escapeHtml((c.name || '?')[0])}</span>`}
        <span class="cast-name" dir="auto">${escapeHtml(c.name)}</span><span class="cast-role" dir="auto">${escapeHtml(c.role)}</span></div>`).join('')}</div>` : '';
  const credit = m.tmdbUrl ? `<a class="movie-credit" href="${escapeHtml(m.tmdbUrl)}" target="_blank" rel="noopener">${MOVIE_WORDS.credit}</a>` : '';
  return actions + providers + overview + people + cast + credit;
}

// Ask the server for this movie's details; redraw the parts of the page that changed
async function loadMovie(id) {
  let movie;
  try {
    const response = await fetch(`${SERVER}/movie/${encodeURIComponent(id)}`, { signal: AbortSignal.timeout(6000) });
    movie = (await response.json()).movie;
  } catch { return; }   // offline: the kept copy stays
  if (!movie) return;
  try { localStorage.setItem('movie:' + id, JSON.stringify(movie)); } catch { /* full: fine */ }
  if (editor?.id !== id) return;
  const head = document.getElementById('movie-head');
  if (!head) return;
  if (movie.backdrop && !head.querySelector('.movie-backdrop')) {
    document.getElementById('movie-backdrop').innerHTML = movieBackdropHtml(movie);
    head.classList.add('has-backdrop');
  }
  document.getElementById('movie-meta').innerHTML = movieMetaHtml(movie, posters[id]);
  document.getElementById('movie-more').innerHTML = movieMoreHtml(id, movie);
}

// The page takes a soft tint from the poster's colors. Read from a small copy loaded with
// crossOrigin (the poster on screen may be cached without it, and then the canvas can't read it).
function tintFromPoster(form) {
  const shown = form.querySelector('.poster-big');
  if (!shown) return;
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.src = shown.src.replace('/w342/', '/w92/');
  const paint = () => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 12;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      context.drawImage(image, 0, 0, 12, 12);
      const data = context.getImageData(0, 0, 12, 12).data;
      let r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < data.length; i += 4) {
        const light = (data[i] + data[i + 1] + data[i + 2]) / 3;
        if (light < 25 || light > 235) continue;   // skip black bars and white text
        r += data[i]; g += data[i + 1]; b += data[i + 2]; n++;
      }
      if (n) form.style.setProperty('--tint', `${Math.round(r / n)}, ${Math.round(g / n)}, ${Math.round(b / n)}`);
    } catch { /* no colors: plain page */ }
  };
  image.addEventListener('load', paint, { once: true });
}

// "לנגן בטלוויזיה": the TV hub opens the movie on its movie site
async function playOnTv(id) {
  try {
    const response = await fetch(`${TV_HUB}/api/watchlist/${encodeURIComponent(id)}`,
      { method: 'POST', signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error(response.status);
    showToast(MOVIE_WORDS.opening);
  } catch {
    showToast(MOVIE_WORDS.tvError);
  }
}

// Just seen it (moved to the "seen" list, or given stars): today is kept, for the journal's סרטים.
// Movies seen before this page opened keep no date unless you pick one.
function isSeen(draft) {
  return draft.list === 'watched' || !!draft.rating;
}

function markWatchDate(draft, form, seenBefore = true) {
  const seen = isSeen(draft);
  if (seen && !seenBefore && !draft.watchedOn) draft.watchedOn = toISODate(new Date());
  const input = form?.querySelector('[data-key="watchedOn"]');
  if (input) {
    if (input.value !== (draft.watchedOn || '')) input.value = draft.watchedOn || '';
    input.closest('.prop').hidden = !seen && !draft.watchedOn;
  }
}

// Ask the server for new posters (at most once a minute) and add them to the rows on screen
async function refreshPosters() {
  if (Date.now() - postersAt < 60_000) return;
  postersAt = Date.now();
  try {
    const response = await fetch(`${SERVER}/posters`, { signal: AbortSignal.timeout(5000) });
    const found = (await response.json()).posters;
    if (!found || typeof found !== 'object') return;
    posters = found;
    try { localStorage.setItem('posters', JSON.stringify(found)); } catch { /* full: fine */ }
    document.querySelectorAll('.rows .row[data-id]').forEach(row => {
      const url = found[row.dataset.id]?.poster;
      if (url && !row.querySelector('.thumb')) row.insertAdjacentHTML('afterbegin', posterImg(url));
    });
    // A movie page open now (just added, say): its poster as soon as the TV hub finds it
    const head = document.getElementById('movie-head');
    const posterRow = head?.querySelector('.poster-head');
    if (posterRow && editor && !head.querySelector('.poster-big') && found[editor.id]?.poster) {
      posterRow.insertAdjacentHTML('afterbegin', posterBig(found[editor.id]));
      tintFromPoster(document.getElementById('editor'));
    }
  } catch { /* offline: the kept ones are fine */ }
}

// Movies and shows look the same, only the lists differ
// סרטים and סדרות: two groups, one place on home. The tabs switch between them.
function watchTabsHtml(groupId) {
  if (!['movies', 'shows'].includes(groupId)) return '';
  return `<div class="filter-chips watch-tabs">${['movies', 'shows'].map(id =>
    `<a class="chip${id === groupId ? ' selected' : ''}" href="#/group/${id}" data-watch-tab>${groupTitle(findGroup(id))}</a>`).join('')}</div>`;
}

// Switching tabs isn't a step for the back button
document.addEventListener('click', event => {
  const tab = event.target.closest('[data-watch-tab]');
  if (!tab) return;
  event.preventDefault();
  if (!tab.classList.contains('selected')) replaceScreen(tab.getAttribute('href'));
});

function moviesList(items, lists = MOVIE_LISTS) {
  refreshPosters();
  return filterChips(lists, 'watchlist') +
    rowList(items.map(item => itemRow(item,
      item.recommendedBy ? TEXT.recommendedBy(escapeHtml(item.recommendedBy)) : '',
      { end: item.rating ? `<span class="stars-small">${stars(item.rating)}</span>` : '', filter: item.list || 'watchlist',
        poster: posters[item.id]?.poster })));
}

// ---------- REELS ----------
// Quick add puts a shared reel link here ({ url, reelStatus: 'new' }). The server (reels.py in notify)
// downloads it, writes down the speech and saves the cover (reelStatus 'ready'); Claude writes the
// summary through the notes connector when asked ('done'). 'failed' + reelError if it couldn't be read.
const REEL_TYPES = {
  recipe: 'מתכון', place: 'מקום', tip: 'טיפ', product: 'מוצר', funny: 'מצחיק', music: 'מוזיקה', news: 'חדשות', other: 'אחר',
};
// What a reel is about: a tile each on the רילס screen (the same keys as REEL_TOPICS in notify's connector.py)
const REEL_TOPICS = {
  ai: ['AI', 'sparkle', 'violet'], food: ['אוכל', 'utensils', 'amber'], tech: ['טכנולוגיה', 'phone', 'sky'],
  design: ['ציור ועיצוב', 'palette', 'pink'], watch: ['לראות', 'film', 'rose'], music: ['מוזיקה', 'music', 'indigo'],
  places: ['מקומות', 'pin', 'green'], sport: ['ספורט', 'dumbbell', 'teal'], shopping: ['קניות', 'cart', 'orange'],
  funny: ['מצחיק', 'star', 'amber'], other: ['אחר', 'folder', 'slate'],
};
const REEL_WORDS = {
  new: 'בהכנה', working: 'בהכנה', ready: 'בהכנה', failed: 'לא נפתח',
  failedLong: 'לא הצלחתי לפתוח את הסרטון', open: 'לסרטון', retry: 'לנסות שוב', transcript: 'תמלול',
  caption: 'כיתוב', recipe: 'למתכון', retrying: 'בהכנה',
  finish: 'סיימתי עם זה', unfinish: 'להחזיר לרשימה', finished: n => `טופלו (${n})`,
};

function coverImg(id, size = 'thumb', cls = 'thumb') {
  return `<img class="${cls}" data-photo-id="${escapeHtml(id)}" data-size="${size}" alt="">`;
}

function withCover(row, item) {
  return item.cover ? row.replace('<span class="row-main">', `${coverImg(item.cover)}<span class="row-main">`) : row;
}

// "Name • Tagline" / "@handle" → just the name
const reelCreator = by => (by || '').split(/\s+[•|·]\s+/)[0].replace(/^@/, '').trim();

// The summary is stored as "• line" per point; show it as a plain list
function reelPoints(summary) {
  const points = String(summary || '').split(/\n|\s•\s/).map(line => line.replace(/^[\s•\-*·]+/, '').trim()).filter(Boolean);
  return points.length ? `<ul class="reel-points" dir="auto">${points.map(p => `<li>${escapeHtml(p)}</li>`).join('')}</ul>` : '';
}

// A reel tagged טופל (by you, or by Claude through mark_notes) is done with: it folds away at the bottom
const REEL_DONE_TAG = 'טופל';
const reelFinished = item => parseTags(item.tags).includes(REEL_DONE_TAG);

// Open, summarized reels by topic, biggest first. A topic with a single reel waits under "other", which is last.
function reelTopics(items) {
  const byTopic = {};
  for (const item of items) {
    if (reelFinished(item) || (item.reelStatus || 'done') !== 'done') continue;
    const topic = Object.hasOwn(REEL_TOPICS, item.reelTopic) ? item.reelTopic : 'other';
    (byTopic[topic] ||= []).push(item);
  }
  const other = byTopic.other || [];
  const topics = Object.entries(byTopic).filter(([topic, reels]) => {
    if (topic === 'other') return false;
    if (reels.length > 1) return true;
    other.push(...reels);
    return false;
  }).sort((a, b) => b[1].length - a[1].length);
  // (in the order of the list they came from)
  return other.length ? [...topics, ['other', items.filter(item => other.includes(item))]] : topics;
}

// רילס: what's still being read, a tile per topic, and the finished ones folded away. With a topic: its reels
function reelsList(items, topic) {
  if (topic) {
    // (a topic's own page keeps its last reel, though the tiles already count it under "other")
    const reels = topic === 'other' ? Object.fromEntries(reelTopics(items)).other || []
      : items.filter(item => item.reelTopic === topic && !reelFinished(item) && (item.reelStatus || 'done') === 'done');
    return reels.length ? reelRows(reels) : `<p class="filter-empty">${TEXT.nothingHere}</p>`;
  }
  const done = items.filter(reelFinished);
  const waiting = items.filter(item => !done.includes(item) && (item.reelStatus || 'done') !== 'done');
  const tiles = reelTopics(items).map(([key, reels]) => {
    const [name, iconName, tint] = REEL_TOPICS[key];
    return `<a class="reel-tile t-${tint}" href="#/group/reels/${key}">${icon(iconName)}
      <span><span class="reel-tile-name">${name}</span><span class="reel-tile-count">${reels.length}</span></span></a>`;
  });
  return (waiting.length ? reelRows(waiting) : '') +
    (tiles.length ? `<div class="reel-tiles">${tiles.join('')}</div>` : '') +
    (done.length ? `<details class="todo-done"><summary>${REEL_WORDS.finished(done.length)}</summary>${reelRows(done)}</details>` : '');
}

function reelRows(items) {
  return rowList(items.map(item => {
    const status = item.reelStatus || 'done';
    const end = status === 'done' ? '' : `<span class="reel-status s-${escapeHtml(status)}">${REEL_WORDS[status] || ''}</span>`;
    const sub = status === 'done' ? escapeHtml(REEL_TYPES[item.reelType] || '') : '';
    return withCover(itemRow(item, sub, { end }), item);
  }));
}

// The reel page, under the title: cover, open the link, status, summary, place, transcript
function reelHtml(draft) {
  const status = draft.reelStatus || 'done';
  const url = /^https?:\/\//.test(draft.url || '') ? draft.url : '';
  const statusLine = status === 'done' ? '' : `<div class="reel-state s-${escapeHtml(status)}">${
    status === 'failed' ? REEL_WORDS.failedLong : REEL_WORDS[status] || ''}${
    status === 'failed' ? ` <button type="button" class="pill-button" data-reel-retry>${icon('repeat', 'inline')} ${REEL_WORDS.retry}</button>` : ''}</div>`;
  const facts = [REEL_TYPES[draft.reelType], reelCreator(draft.by)].filter(Boolean)
    .map(f => `<span>${escapeHtml(f)}</span>`).join('');
  const summary = reelPoints(draft.summary);
  const place = draft.placeName ? `<div class="reel-place" dir="auto">${icon('pin', 'inline')} ${escapeHtml(draft.placeName)}</div>` : '';
  const recipe = draft.recipeId ? `<a class="pill-button" href="#/item/${escapeHtml(draft.recipeId)}">${icon('utensils', 'inline')} ${REEL_WORDS.recipe}</a>` : '';
  const finish = `<button type="button" class="pill-button" data-reel-finish>${reelFinishLabel(draft)}</button>`;
  const more = (label, text) => text ? `<details class="reel-more"><summary>${label}</summary><div dir="auto">${escapeHtml(text)}</div></details>` : '';
  return `<div class="reel-box">
      ${draft.cover ? coverImg(draft.cover, 'full', 'reel-cover') : ''}
      ${facts ? `<div class="movie-meta reel-facts">${facts}</div>` : ''}
      <div class="movie-actions">${url ? `<a class="pill-button reel-open" href="${escapeHtml(url)}" target="_blank" rel="noopener">${icon('play', 'inline')} ${REEL_WORDS.open}</a>` : ''}${recipe}${finish}</div>
      ${statusLine}${summary}${place}
      ${more(REEL_WORDS.transcript, draft.transcript)}${more(REEL_WORDS.caption, draft.caption)}
    </div>`;
}

function reelFinishLabel(item) {
  return reelFinished(item) ? `${icon('repeat', 'inline')} ${REEL_WORDS.unfinish}` : `${icon('check', 'inline')} ${REEL_WORDS.finish}`;
}
