// ============================================================
// QUESTIONS AND LITTLE MESSAGES
// Now and then the home server sends a practical question ("can
// you do X?") or a small message (notify/tips.py picks when; off
// until it's switched on in the settings). This file shows them:
//   • "#/tip/<id>" – the page a notification opens. Yes: never
//     asked again. No: how to do it, right here.
//   • on a recipe – a question about one of its ingredients, or
//     one answered "no" that was waiting for such a recipe
// The texts come from the server; none are kept in the app.
// ============================================================

const TIP_WORDS = {
  setting: 'שאלות והודעות קטנות',
  settingSub: 'לפעמים, בזמן אקראי, פעמיים בשבוע לכל היותר',
  quiet: 'השתתק לבד כי לא הייתה תגובה. לכבות ולהדליק כדי להמשיך',
  yes: 'כן', no: 'לא', done: 'ניסיתי', dull: 'לא מעניין', showNow: 'להראות עכשיו',
  known: 'יופי. זה לא יופיע שוב.', tried: 'נשמר.', dropped: 'בסדר, זה לא יופיע שוב.',
  waits: what => `זה יחכה, ויופיע כשייפתח מתכון עם ${what}.`,
  fix: 'טעות? לענות שוב', gone: 'ההודעה הזאת כבר לא קיימת', noServer: 'אין חיבור לשרת הביתי',
};

// Same check as matches() in notify/tips.py
function tipFits(needs, recipe) {
  const text = [recipe.title, recipe.ingredients, recipe.steps].filter(Boolean).join('\n');
  return !!needs?.match?.some(word => text.includes(word)) && !(needs.not || []).some(word => text.includes(word));
}

// open: true = show how, also when it still waits for its ingredient ("show me now", or just answered on a
// recipe) · 'fold' = only the title and a button (it was waiting, and this recipe has the ingredient)
function tipHtml(card, open = false) {
  const button = (answer, label) =>
    `<button type="button" class="pill-button" data-tip-answer="${answer}">${label}</button>`;
  const link = /^https:\/\//.test(card.link?.url || '')
    ? `<a class="pill-button" href="${escapeHtml(card.link.url)}" target="_blank" rel="noopener">${icon('play', 'inline')} ${escapeHtml(card.link.label)}</a>` : '';
  const again = `<button type="button" class="text-button" data-tip-again>${TIP_WORDS.fix}</button>`;
  const line = text => `<p>${escapeHtml(text)}</p>`;
  let inside;
  if (card.kind === 'message') {
    inside = `${line(card.body)}<div class="tip-buttons">${link}</div>`;
  } else if (!card.answer) {
    inside = `${line(card.body)}<div class="tip-buttons">${button('yes', TIP_WORDS.yes)}${button('no', TIP_WORDS.no)}</div>`;
  } else if (card.answer !== 'no') {
    inside = line({ yes: TIP_WORDS.known, done: TIP_WORDS.tried }[card.answer] || TIP_WORDS.dropped) + again;
  } else if (card.needs && open !== true) {
    const show = `<div class="tip-buttons"><button type="button" class="pill-button" data-tip-open>${TIP_WORDS.showNow}</button></div>`;
    inside = open === 'fold' ? show : line(TIP_WORDS.waits(card.needs.what)) + show + again;
  } else {
    inside = `<ol>${(card.steps || []).map(step => `<li>${escapeHtml(step)}</li>`).join('')}</ol>
      ${card.note ? line(card.note) : ''}
      <div class="tip-buttons">${link}${button('done', TIP_WORDS.done)}${button('dull', TIP_WORDS.dull)}</div>`;
  }
  return `<div class="claude-ask tip-card"><span class="claude-ask-title">${escapeHtml(card.title)}</span>${inside}</div>`;
}

async function tipsFromServer(path) {
  const response = await fetch(`${SERVER}${path}`, { signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error(String(response.status));
  return response.json();
}

const markTip = (id, what, answer) => postToServer('/tips/mark', { id, what, ...(answer ? { answer } : {}) });

// Draw a card into a box and make its buttons work
let tipOpened = '';   // the page redraws after a sync: what was opened with "show me now" stays open
function drawTip(box, card, open = false) {
  box.innerHTML = tipHtml(card, open);
  box.onclick = async event => {
    if (event.target.closest('[data-tip-again]')) { drawTip(box, { ...card, answer: null }, open); return; }
    if (event.target.closest('[data-tip-open]')) { tipOpened = card.id; drawTip(box, card, true); return; }
    const answer = event.target.closest('[data-tip-answer]')?.dataset.tipAnswer;
    if (!answer) return;
    box.querySelectorAll('button').forEach(b => { b.disabled = true; });
    try {
      const result = await markTip(card.id, 'answer', answer);
      haptic();
      drawTip(box, result.card, open);
    } catch {
      showToast(TIP_WORDS.noServer);
      drawTip(box, card, open);
    }
  };
}

// "#/tip/<id>"
async function setupTipScreen(id) {
  const box = document.getElementById('tip-box');
  try {
    const { card } = await tipsFromServer(`/tips/card/${encodeURIComponent(id || '')}`);
    if (!box.isConnected) return;
    drawTip(box, card, tipOpened === card.id);
    markTip(card.id, 'opened').catch(() => {});
  } catch (error) {
    box.innerHTML = `<p class="footnote">${error.message === '404' ? TIP_WORDS.gone : TIP_WORDS.noServer}</p>`;
  }
}

// On a recipe: at most one, above it. It's outside the note's form, so nothing here can change the recipe.
async function showRecipeTip() {
  const form = document.getElementById('editor');
  if (!form || editor.group !== 'recipes' || !editor.id) return;
  const recipe = editor.draft;
  const status = await tipsFromServer('/tips').catch(() => null);
  const fits = (status?.on && status.recipes || []).filter(c => tipFits(c.needs, recipe));
  const card = fits.find(c => c.answer === 'no') || fits[0];
  if (!card || !form.isConnected || document.getElementById('tip-box')) return;
  const box = document.createElement('div');
  box.id = 'tip-box';
  form.before(box);
  drawTip(box, card, card.answer === 'no' ? 'fold' : true);
  if (!card.answer) markTip(card.id, 'seen').catch(() => {});
}

// ---------- The switch in the settings: one for all of it ----------

async function tipsSettingsHtml() {
  const status = await tipsFromServer('/tips').catch(() => null);
  return rowList([settingRow({ id: 'set-tips', iconName: 'bulb', title: TIP_WORDS.setting,
    sub: !status ? TEXT.syncNoServer : status.quiet ? TIP_WORDS.quiet : TIP_WORDS.settingSub,
    end: switchHtml('tips', status?.on, !status) })]);
}

async function changeTipsSetting(on) {
  const result = await postToServer('/tips/settings', { on });
  if (result.on !== on) throw new Error(TEXT.syncNoServer);
}
