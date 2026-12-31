// ============================================================
// STUDIO (#/studio): the making projects, standing on shelves as pixel
// pictures, one project's page (#/project/<id>), and FINDINGS (#/findings): a search over what was learned.
//
// Both come from notify's GET /shelf (shelf.py), which gets them from the PC.
// Nothing about the projects is in this repo: names, pictures and findings
// are only on the home server, and the last copy is kept on the phone.
// Tailnet only, like sync. Read only.
// ============================================================

const STUDIO_WORDS = {
  title: 'סטודיו',
  findings: 'מה גילינו',
  loading: 'טוען…',
  offline: 'השרת לא עונה (מחוץ ל-Tailscale?)',
  old: when => `השרת לא עונה. ככה זה היה ${when}`,
  updated: when => `עודכן ${when}`,
  empty: 'המדף ריק',
  stages: { idea: 'רעיון', claude: 'קלוד על זה', ready: 'מוכן להתחלה', working: 'בעבודה', resting: 'נח', done: 'גמור' },
  gone: 'הפרויקט הזה כבר לא על המדף',
  need: 'צריך ממך',
  next: 'הצעד הבא',
  wants: 'במילים שלך',
  where: 'איפה זה עומד',
  learned: 'מה גילינו כאן',
  search: 'דבק, קרטון, אור…',
  noFindings: 'עוד לא גילינו כלום על זה',
  how: { tried: 'ניסיתי', shop: 'החנות אישרה', claude: 'קלוד ניסה', read: 'קלוד קרא', guess: 'קלוד חושב, עוד לא ניסינו' },
  fixed: 'כבר לא נכון, יש חדש יותר',
};
const SHELF_PIXEL = 2.5;   // every picture stands at the same pixel size
const SHELF_BOX = { src: 'icons/box.png', w: 36, h: 30 };   // a project nobody drew yet

let findingsQuery = '';

function savedShelf() {
  try { return JSON.parse(localStorage.getItem('shelf')) || null; } catch { return null; }
}

// Shows the copy on the phone right away, then the server's. `show(shelf, offline)`
async function loadShelf(show) {
  const saved = savedShelf();
  if (saved) show(saved, false);
  try {
    const response = await fetch(`${SERVER}/shelf`, { signal: AbortSignal.timeout(8000) });
    const shelf = await response.json();
    if (!response.ok || !shelf.ok) throw new Error('no shelf');
    try { localStorage.setItem('shelf', JSON.stringify(shelf)); } catch { /* full: shown, not kept */ }
    show(shelf, false);
  } catch {
    show(saved, true);
  }
}

// The row on home (app.js)
function studioHomeRow() {
  return `
    <a class="row" href="#/studio">
      <span class="badge small picture"><img src="icons/groups/shelf.png" alt=""></span>
      <span class="row-main"><span class="row-title">${STUDIO_WORDS.title}</span></span>
      <span class="row-end">${savedShelf()?.items?.length || ''}</span>
    </a>`;
}

function pixelPicture(item, size) {
  const pic = item.pic ? { src: `data:image/png;base64,${item.pic.png}`, w: item.pic.w, h: item.pic.h } : SHELF_BOX;
  return `<img src="${escapeHtml(pic.src)}" alt="" style="width:${pic.w * size}px;height:${pic.h * size}px">`;
}

function shelfItemHtml(item) {
  return `
    <li><a class="shelf-item" href="#/project/${encodeURIComponent(item.id || item.thing)}">
      ${pixelPicture(item, SHELF_PIXEL)}
      <b dir="auto">${escapeHtml(item.name)}</b>
      <small class="${item.need ? 'need' : ''}">${escapeHtml(item.need || STUDIO_WORDS.stages[item.stage] || '')}</small>
    </a></li>`;
}

// One thing Gal tried, another one every day, on the cassette's label
function cassetteHtml(findings) {
  const tried = findings.filter(f => f.how === 'tried' && !f.fixed);
  const day = Math.floor(todayStart() / 86400000);
  const one = tried.length ? tried[day % tried.length] : null;
  return `
    <a class="cassette" href="#/findings">
      <span class="cassette-label">
        <b>${one ? STUDIO_WORDS.how.tried : STUDIO_WORDS.findings}</b>
        ${one ? `<span dir="auto">${escapeHtml(one.text)}</span>` : ''}
      </span>
      <span class="cassette-reels"><img src="icons/reel.png" alt=""><i>${icon('search')}${STUDIO_WORDS.findings}</i><img src="icons/reel.png" alt=""></span>
    </a>`;
}

function studioHtml(shelf, offline) {
  if (!shelf) return `<p class="dash-summary bad">${STUDIO_WORDS.offline}</p>`;
  const when = shelf.at ? timeAgo(shelf.at) : '';
  return `
    ${shelf.items.length ? `<ul class="shelf">${shelf.items.map(shelfItemHtml).join('')}</ul>` : `<p class="day-empty">${STUDIO_WORDS.empty}</p>`}
    ${cassetteHtml(shelf.findings)}
    ${when ? `<p class="shelf-when">${offline ? STUDIO_WORDS.old(when) : STUDIO_WORDS.updated(when)}</p>` : ''}`;
}

function studioScreen() {
  // Drawn at once from the copy on the phone, so going back lands where you were (restoreScroll in app.js)
  const saved = savedShelf();
  return `<div id="studio">${saved ? studioHtml(saved, false) : `<p class="day-empty">${STUDIO_WORDS.loading}</p>`}</div>`;
}

function setupStudio() {
  const box = document.getElementById('studio');
  let shown = savedShelf() ? studioHtml(savedShelf(), false) : '';
  loadShelf((shelf, offline) => {
    const html = studioHtml(shelf, offline);
    if (html !== shown && box.isConnected) box.innerHTML = shown = html;
  });
}

// ---------- One project ----------

const STAGE_STEPS = ['idea', 'claude', 'ready', 'working', 'done'];

function projectHtml(shelf, id) {
  if (!shelf) return `<p class="dash-summary bad">${STUDIO_WORDS.offline}</p>`;
  const item = shelf.items.find(one => (one.id || one.thing) === id);
  if (!item) return `<p class="day-empty">${STUDIO_WORDS.gone}</p>`;
  const photo = item.photo;
  const step = STAGE_STEPS.indexOf(item.stage);
  const learned = shelf.findings.filter(f => !f.fixed && item.id === item.thing && (f.source || '').includes(item.thing));
  const text = (title, value) => value ? `<h2 class="label">${title}</h2><p class="project-text" dir="auto">${escapeHtml(value)}</p>` : '';
  return `
    <div class="project-picture${photo ? '' : ' pixel'}">${photo
      ? `<img src="data:image/${photo.type === 'gif' ? 'gif' : 'jpeg'};base64,${escapeHtml(photo.data)}" class="${photo.type === 'gif' ? 'pixel-art' : ''}" width="${Number(photo.w)}" height="${Number(photo.h)}" alt="">`
      : pixelPicture(item, 5)}</div>
    <div class="project-stage">
      ${step >= 0 ? `<span class="project-steps">${STAGE_STEPS.map((_, i) => `<i class="${i <= step ? 'on' : ''}"></i>`).join('')}</span>` : ''}
      <b>${STUDIO_WORDS.stages[item.stage] || ''}</b>
    </div>
    ${item.need || item.next ? `
      <div class="finding tried project-next">
        <b>${item.need ? `${STUDIO_WORDS.need}: ${escapeHtml(item.need)}` : STUDIO_WORDS.next}</b>
        ${item.next ? `<p dir="auto">${escapeHtml(item.next)}</p>` : ''}
      </div>` : ''}
    ${text(STUDIO_WORDS.wants, item.wants)}
    ${learned.length ? `<h2 class="label">${STUDIO_WORDS.learned}</h2><ul class="findings">${learned.map(f => findingHtml(f, [])).join('')}</ul>` : ''}
    ${text(STUDIO_WORDS.where, item.where)}`;
}

function projectScreen(id) {
  const item = savedShelf()?.items?.find(one => (one.id || one.thing) === id);
  return { title: item?.name || STUDIO_WORDS.title, back: '#/studio',
           html: `<div id="project"><p class="day-empty">${STUDIO_WORDS.loading}</p></div>`,
           setup: () => {
             const box = document.getElementById('project');
             let shown = '';
             loadShelf(shelf => {
               const html = projectHtml(shelf, id);
               if (html !== shown && box.isConnected) box.innerHTML = shown = html;
             });
           } };
}

// ---------- Findings ----------

// The ones with every word; if there are none, the ones with any of them (most words first)
function searchFindings(findings, query) {
  const terms = searchTerms(query);
  if (!terms.length) return findings;
  const scored = findings.map(finding => {
    const text = [finding.text, finding.words, finding.source].join('\n').toLowerCase();
    return { finding, hits: terms.filter(term => text.includes(term)).length };
  });
  const all = scored.filter(s => s.hits === terms.length);
  return (all.length ? all : scored.filter(s => s.hits).sort((a, b) => b.hits - a.hits)).map(s => s.finding);
}

function findingHtml(finding, terms) {
  const [, month, day] = (finding.date || '').split('-').map(Number);
  const link = /https?:\/\/[^\s,]+/.exec(finding.source || '')?.[0];
  const source = escapeHtml((finding.source || '').replace(/https?:\/\/(www\.)?/g, '').slice(0, 60));
  return `
    <li class="finding ${finding.how === 'tried' ? 'tried' : ''}${finding.fixed ? ' fixed' : ''}">
      <b>${STUDIO_WORDS.how[finding.how] || ''}${finding.fixed ? ` · ${STUDIO_WORDS.fixed}` : ''}</b>
      <p dir="auto">${highlight(finding.text, terms)}</p>
      <small><bdi>${link ? `<a href="${escapeHtml(link)}" target="_blank" rel="noopener">${source}</a>` : source}</bdi>${day ? ` · ${day}.${month}` : ''}</small>
    </li>`;
}

function findingsScreen() {
  return `
    <form class="search-form" id="findings-form">
      ${icon('search')}
      <input class="search-input" id="findings-input" type="search" dir="auto" autocomplete="off"
             placeholder="${STUDIO_WORDS.search}" value="${escapeHtml(findingsQuery)}">
    </form>
    <div id="findings"><p class="day-empty">${STUDIO_WORDS.loading}</p></div>`;
}

function setupFindings() {
  const box = document.getElementById('findings');
  const input = document.getElementById('findings-input');
  let findings = null;
  const show = () => {
    if (!box.isConnected) return;
    if (!findings) { box.innerHTML = `<p class="dash-summary bad">${STUDIO_WORDS.offline}</p>`; return; }
    const found = searchFindings(findings, findingsQuery);
    box.innerHTML = found.length
      ? `<ul class="findings">${found.map(f => findingHtml(f, searchTerms(findingsQuery))).join('')}</ul>`
      : `<p class="day-empty">${STUDIO_WORDS.noFindings}</p>`;
  };
  input.addEventListener('input', () => { findingsQuery = input.value; if (findings) show(); });
  document.getElementById('findings-form').addEventListener('submit', event => { event.preventDefault(); input.blur(); });
  loadShelf(shelf => { findings = shelf?.findings || null; show(); });
}
