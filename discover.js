// ============================================================
// DISCOVER (#/discover, from the studio): a few random works from the
// archives saved in רילס, other ones every time it opens.
//
// The home server picks about 30 a day (discover.py in ~/notify) and gives
// only links: the pictures load from the archives themselves, without
// telling them which page asked (no-referrer). A tap opens the archive at
// that work. A heart saves it in רעיונות; nothing else is kept, only
// which of today's works were already shown.
// ============================================================

const DISCOVER_WORDS = {
  title: 'לגלות',
  loading: 'טוען…',
  offline: 'השרת לא עונה (מחוץ ל-Tailscale?)',
  empty: 'עוד אין יצירות להיום',
  more: 'עוד',
  like: 'לשמור ברעיונות',
  saved: 'נשמר ברעיונות',
  removed: 'הוסר מרעיונות',
};
const DISCOVER_COUNT = 6;
const DISCOVER_WAIT = 9000;   // a picture that takes longer gives its place to another
const DISCOVER_GROUP = 'רעיונות';

function shuffled(list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Every work, in the order to try them: not shown yet first, and one from each archive before a second one
function discoverOrder(works, seen) {
  const rounds = list => {
    const count = {};
    return shuffled(list)
      .map(work => ({ work, round: count[work.archive] = (count[work.archive] || 0) + 1 }))
      .sort((a, b) => a.round - b.round)
      .map(one => one.work);
  };
  return [...rounds(works.filter(w => !seen.includes(w.id))), ...rounds(works.filter(w => seen.includes(w.id)))];
}

function seenWorks(at) {
  try {
    const saved = JSON.parse(localStorage.getItem('discoverSeen'));
    return saved?.at === at ? saved.ids : [];
  } catch { return []; }
}

function rememberSeen(at, works) {
  const ids = [...new Set([...seenWorks(at), ...works.map(w => w.id)])];
  try { localStorage.setItem('discoverSeen', JSON.stringify({ at, ids })); } catch { /* full */ }
}

// The work with its picture's shape, or null if the picture didn't come
function loadWork(work) {
  return new Promise(resolve => {
    const img = new Image();
    const timer = setTimeout(() => { img.onload = img.onerror = null; img.src = ''; resolve(null); }, DISCOVER_WAIT);
    img.referrerPolicy = 'no-referrer';
    img.onload = () => { clearTimeout(timer); resolve(img.naturalWidth > 40 ? { ...work, shape: img.naturalHeight / img.naturalWidth } : null); };
    img.onerror = () => { clearTimeout(timer); resolve(null); };
    img.src = work.img;
  });
}

// The first DISCOVER_COUNT whose picture comes
async function loadWorks(order) {
  const found = [];
  for (let next = 0; found.length < DISCOVER_COUNT && next < order.length;) {
    const group = order.slice(next, next + DISCOVER_COUNT - found.length);
    next += group.length;
    found.push(...(await Promise.all(group.map(loadWork))).filter(Boolean));
  }
  return found;
}

function discoverHtml(works) {
  const columns = [{ height: 0, html: '' }, { height: 0, html: '' }];
  for (const work of works) {
    const shape = Math.min(1.5, Math.max(0.6, work.shape));   // very long ones are cropped
    const column = columns[0].height <= columns[1].height ? columns[0] : columns[1];
    column.height += shape + 0.2;
    column.html += `
      <div class="work">
        <a class="work-picture" href="${escapeHtml(work.link)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(work.title || work.archive)}">
          <img src="${escapeHtml(work.img)}" alt="" referrerpolicy="no-referrer" style="aspect-ratio:1/${shape.toFixed(3)}">
        </a>
        <button type="button" class="work-heart" data-work="${escapeHtml(work.id)}" aria-pressed="false" aria-label="${DISCOVER_WORDS.like}">
          <svg viewBox="0 0 9 8" aria-hidden="true"><path d="M1 0h3v1h1V0h3v1h1v3H8v1H7v1H6v1H5v1H4V7H3V6H2V5H1V4H0V1h1z"/></svg>
        </button>
        <b><bdi>${escapeHtml(work.archive)}</bdi></b>
      </div>`;
  }
  return `<div class="works">${columns.map(c => `<div>${c.html}</div>`).join('')}</div>`;
}

function discoverGroup() {
  return customGroups().find(g => g.name.trim() === DISCOVER_GROUP)?.id || 'inbox';
}

// The note for a liked work: its name and link. Saved at once; the picture joins when the server gets it
async function saveWork(work) {
  const note = await addItem(discoverGroup(), { title: work.title || work.archive, text: `${work.archive}\n${work.link}`, discoverId: work.id });
  addWorkPicture(note.id, work.id);
  return note;
}

async function addWorkPicture(noteId, workId) {
  try {
    const response = await fetch(`${SERVER}/discover/picture/${encodeURIComponent(workId)}`, { signal: AbortSignal.timeout(20000) });
    if (response.ok) await updateItem(noteId, { photo: await shrinkPhoto(await response.blob()) });   // does nothing if it was taken back
  } catch { /* stays without a picture */ }
}

function discoverScreen() {
  return { title: DISCOVER_WORDS.title, back: '#/studio',
           html: `<div id="discover"><p class="day-empty">${DISCOVER_WORDS.loading}</p></div>`,
           actions: `<button type="button" class="icon-button" id="discover-more" aria-label="${DISCOVER_WORDS.more}">${icon('sync')}</button>`,
           setup: setupDiscover };
}

function setupDiscover() {
  const box = document.getElementById('discover');
  const more = document.getElementById('discover-more');
  const say = text => { box.innerHTML = `<p class="day-empty">${text}</p>`; };
  const saved = new Map();   // work id → its note's id, for taking the heart back
  const busy = new Set();    // works being saved or removed right now
  let batch = null, shown = [];

  async function show() {
    more.disabled = true;
    say(DISCOVER_WORDS.loading);
    try {
      if (!batch) {
        const response = await fetch(`${SERVER}/discover`, { signal: AbortSignal.timeout(8000) });
        const answer = await response.json();
        if (!response.ok || !answer.ok) throw new Error('no works');
        if (answer.works.length) batch = answer;
      }
      const works = batch ? await loadWorks(discoverOrder(batch.works, seenWorks(batch.at))) : [];
      for (const item of await getItemsInGroup(discoverGroup())) if (item.discoverId) saved.set(item.discoverId, item.id);
      if (!box.isConnected) return;
      if (works.length) {
        shown = works;
        rememberSeen(batch.at, works);
        box.innerHTML = discoverHtml(works);
        for (const heart of box.querySelectorAll('.work-heart')) heart.setAttribute('aria-pressed', saved.has(heart.dataset.work));
      } else say(DISCOVER_WORDS.empty);
    } catch {
      if (box.isConnected) say(DISCOVER_WORDS.offline);
    } finally {
      more.disabled = false;
    }
  }

  more.addEventListener('click', show);
  box.addEventListener('click', async event => {
    const heart = event.target.closest('.work-heart');
    const work = heart && shown.find(w => w.id === heart.dataset.work);
    if (!work || busy.has(work.id)) return;
    busy.add(work.id);   // one tap at a time
    const on = !saved.has(work.id);
    heart.setAttribute('aria-pressed', on);
    try {
      if (on) saved.set(work.id, (await saveWork(work)).id);
      else { await deleteItem(saved.get(work.id)); saved.delete(work.id); }
      showToast(on ? DISCOVER_WORDS.saved : DISCOVER_WORDS.removed);
    } catch {
      heart.setAttribute('aria-pressed', !on);
    }
    busy.delete(work.id);
  });
  show();
}
