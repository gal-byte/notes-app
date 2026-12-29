// ============================================================
// ITEM SCREEN
// Looks like a page, not a form: the title in big letters, a few
// small rows (date, time, place…) and open space for the text.
// Every change is saved automatically a moment after you stop.
// ============================================================

let editor = null;        // { id, group, draft } for the item on screen
let flushEditor = null;   // app.js calls this before leaving, to save the last change

async function itemScreen(id) {
  const item = await getItem(id);
  if (!item) return null;
  editor = { id: item.id, group: item.group, draft: { ...item }, saved: { ...item } };
  await loadCreamiPage(item);   // a Creami flavor shows its base's ingredients too (creami.js)
  return editorHtml();
}

// Only what was changed on this screen since it was opened or saved. The rest may be newer in the
// database by now (written on another device while the screen was open) and must stay.
function changedFields(draft, saved = {}) {
  return Object.fromEntries(Object.entries(draft).filter(([key, value]) => value !== saved[key]));
}

// startDate (optional) comes from the calendar, like "2026-11-20"
function newItemScreen(groupId, startDate) {
  const defaults = NEW_ITEM_DEFAULTS[groupId];
  editor = { id: null, group: groupId, draft: defaults ? defaults() : {} };
  if (startDate && /^\d{4}-\d{2}-\d{2}$/.test(startDate)) editor.draft.date = startDate;
  return editorHtml();
}

// A note written without a title is called by its first line, so it isn't lost.
// '' when there is nothing in it at all.
const UNTITLED_MAX = 40;
function titleFromContent(group, draft) {
  for (const field of fieldsFor(group).filter(f => f.type === 'textarea')) {
    const line = String(draft[field.key] || '').split('\n').map(l => l.replace(/^[\s\-*•☐✓]+/, '').trim()).find(Boolean);
    if (!line) continue;
    return line.length > UNTITLED_MAX ? line.slice(0, UNTITLED_MAX).trimEnd() + '…' : line;
  }
  const now = new Date();
  return draft.photo ? `תמונה ${now.getDate()}.${now.getMonth() + 1}` : '';
}

function fieldHtml(field, value) {
  const key = `data-key="${field.key}"`;
  const name = `<span class="prop-name">${field.label}</span>`;

  switch (field.type) {
    case 'title':
      return `<textarea class="title-input" ${key} dir="auto" rows="1" placeholder="${field.placeholder || TEXT.titlePlaceholder}">${escapeHtml(value)}</textarea>`;

    case 'text':
      return `<label class="prop">${icon(field.icon)}${name}
        <input type="text" class="prop-input" ${key} dir="auto" value="${escapeHtml(value)}" placeholder="${field.hint || ''}"${field.inputmode ? ` inputmode="${field.inputmode}"` : ''}></label>`;

    case 'textarea':
      return `<label class="text-block">
        <span class="label">${field.label}</span>
        <textarea ${key} dir="auto" rows="${field.big ? 10 : 3}" class="${field.big ? 'big' : ''}" placeholder="${field.hint || ''}">${escapeHtml(value)}</textarea></label>`;

    case 'date':
      return `<label class="prop">${icon(field.icon)}${name}
        <input type="date" class="prop-input" ${key} value="${escapeHtml(value)}"></label>`;

    // A normal text box (not a clock), so you can type "1020" like in quick-add.
    // inputmode="decimal" shows a number keyboard that also has a dot.
    // With "בדיוק / בערך" at the end, shown once there is a time
    case 'time': {
      const flex = field.flex ? segmentedHtml(field.flex.key, field.flex.options, editor.draft[field.flex.key],
        `data-only="time"${value ? '' : ' hidden'}`) : '';
      return `<div class="prop">${icon(field.icon)}${name}
        <input type="text" class="prop-input" ${key} data-time inputmode="decimal" dir="ltr"
               value="${escapeHtml(value)}" placeholder="${TEXT.timeHint}">${flex}</div>`;
    }

    // Where: chosen from the bus app's places (places.js)
    case 'place':
      return placeFieldHtml(field, value);

    case 'checkbox':
      return `<label class="prop">${icon(field.icon)}${name}
        <input type="checkbox" class="switch" role="switch" ${key} ${value ? 'checked' : ''}></label>`;

    case 'choice':
      return `<div class="prop">${icon(field.icon)}${name}${segmentedHtml(field.key, field.options, value)}</div>`;

    case 'rating': {
      const buttons = [1, 2, 3, 4, 5].map(n =>
        `<button type="button" data-value="${n}" class="${n <= (value || 0) ? 'on' : ''}" aria-label="${n}">★</button>`
      ).join('');
      return `<div class="prop">${icon(field.icon)}${name}<div class="stars" ${key}>${buttons}</div></div>`;
    }

    case 'photo':
      return `<div class="photo-field" ${key}>${photoFieldInner(value)}</div>`;
  }
  return '';
}

// Small buttons side by side; nothing chosen yet = the first one
function segmentedHtml(key, options, value, extra = '') {
  const current = value in options ? value : Object.keys(options)[0];
  const buttons = Object.entries(options).map(([optionValue, text]) =>
    `<button type="button" data-value="${optionValue}" class="${optionValue === current ? 'selected' : ''}">${text}</button>`
  ).join('');
  return `<div class="segmented" data-key="${key}" ${extra}>${buttons}</div>`;
}

function photoFieldInner(blob) {
  if (!blob) {
    return `<label class="prop prop-link">${icon('camera')}<span class="prop-name">${TEXT.addPhoto}</span>
      <input type="file" accept="image/*" hidden></label>`;
  }
  return `
    <img class="photo-preview" src="${photoUrl(blob)}" alt="">
    <div class="photo-buttons">
      <label class="text-button">${TEXT.changePhoto}<input type="file" accept="image/*" hidden></label>
      <button type="button" class="text-button" data-remove-photo>${TEXT.removePhoto}</button>
    </div>`;
}

function editorHtml() {
  const { group, draft } = editor;
  if (group === 'journal') return journalEditorHtml(draft);
  if (isCreamiRecipe(group, draft)) return creamiEditorHtml(draft);   // its own calm page (creami.js)
  const fields = fieldsFor(group);
  const title = fields.filter(f => f.type === 'title').map(f => fieldHtml(f, draft[f.key])).join('');
  const props = fields.filter(f => !['title', 'textarea', 'photo'].includes(f.type)).map(f => fieldHtml(f, draft[f.key])).join('');
  const photo = fields.filter(f => f.type === 'photo').map(f => fieldHtml(f, draft[f.key])).join('');
  // Recipes: the "for how many?" strip goes right under the ingredients
  let texts = fields.filter(f => f.type === 'textarea').map(f =>
    fieldHtml(f, draft[f.key]) + (group === 'recipes' && f.key === 'ingredients' ? '<div id="scaler"></div>' : '')).join('');
  // Recipes: the engineer-style table on top, its text (folded) at the bottom (recipetable.js)
  if (group === 'recipes') {
    texts = `<div id="recipe-table"></div>${texts}
      <details class="reel-more recipe-table-edit"><summary>${TABLE_WORDS.edit}</summary>
        <label class="text-block"><textarea data-key="table" dir="auto" rows="3" placeholder="${escapeHtml(TABLE_WORDS.hint)}">${escapeHtml(draft.table)}</textarea></label>
      </details>`;
  }

  // The shopping list: its lines as checkboxes, the text folded underneath (food.js)
  if (isShoppingList(group, draft)) texts = shopListHtml(texts, draft.text);

  // A request in קלוד: a clear "הרצה עכשיו" button under the title instead of the small קלוד one
  const claudeTask = isClaudeGroup(findGroup(group));

  const groupOptions = GROUPS.map(g =>
    `<option value="${g.id}" ${g.id === group ? 'selected' : ''}>${groupTitle(g)}</option>`
  ).join('');


  return `
    <form class="editor" id="editor">
      ${group === 'movies' || group === 'shows' ? posterHead(editor.id, title) : title}
      ${draft.draft ? `<div class="draft-line">${DRAFT_BADGE}</div>` : ''}
      ${claudeTask ? `<div class="claude-run-line"><button type="button" class="pill-button approve" id="claude-button">▶ ${ASK_CLAUDE_WORDS.runNow}</button></div>` : ''}
      ${isMealsGroup(group) ? mealPickerHtml(draft) : ''}
      ${group === 'reels' ? reelHtml(draft) : ''}
      ${group === 'recipes' && (draft.url || draft.cover) ? recipeLinkHtml(draft) : ''}
      <div class="props">
        ${props}
        <label class="prop">${groupBadge(findGroup(group), 'tiny')}<span class="prop-name">${TEXT.moveToGroup}</span>
          <select class="prop-input" id="group-select">${groupOptions}</select></label>
      </div>
      ${group === 'movies' || group === 'shows' ? `<div class="movie-more" id="movie-more">${movieMoreHtml(editor.id, editor.id ? movieCached(editor.id) : null)}</div>` : ''}
      ${photo}
      ${voiceFieldHtml(draft.voices)}
      ${texts}
      <div class="editor-actions">
        <button type="button" class="text-button" id="share-button">${icon('share', 'inline')} ${TEXT.share}</button>
        ${claudeTask ? '' : `<button type="button" class="text-button" id="claude-button">${icon('sparkle', 'inline')} ${ASK_CLAUDE_WORDS.button}</button>`}
        <button type="button" class="text-button danger" id="delete-button">${TEXT.deleteItem}</button>
      </div>
      ${noteDatesHtml(draft)}
    </form>
  `;
}

// ============================================================
// SHARING
// Sends a note as neat text (and its photo, when there is one)
// through the phone's share sheet: WhatsApp, mail, anything.
// Nothing becomes public; it's like copying and pasting.
// ============================================================

function shareText(group, item) {
  if (group === 'journal') item = { ...item, happened: dayText(item, keptDrafts().days[item.date]?.story) };   // the day as you read it
  const lines = [];
  if (item.title) lines.push(item.title);
  for (const field of fieldsFor(group)) {
    const value = item[field.key];
    if (field.type === 'title' || field.type === 'photo' || value === undefined || value === '' || value === null || value === false) continue;
    if (field.type === 'textarea') {
      if (String(value).trim()) lines.push('', `${field.label}:`, String(value).trim());
    } else if (field.type === 'choice') {
      if (field.options[value]) lines.push(`${field.label}: ${field.options[value]}`);
    } else if (field.type === 'rating') {
      if (value) lines.push(`${field.label}: ${stars(value)}`);
    } else if (field.type === 'score') {
      if (value) lines.push(`${field.label}: ${value}/10`);
    } else if (Array.isArray(value)) {
      if (value.length && typeof value[0] === 'string') lines.push(`${field.label}: ${value.join(', ')}`);
    } else if (field.type === 'checkbox') {
      lines.push(field.label);
    } else if (field.type === 'date') {
      const [y, m, d] = String(value).split('-');
      if (d) lines.push(`${field.label}: ${Number(d)}.${Number(m)}.${y}`);
    } else if (field.type === 'place') {
      if (value.name) lines.push(`${field.label}: ${value.name}`);
    } else if (typeof value === 'string' || typeof value === 'number') {
      lines.push(`${field.label}: ${value}`);
    }
  }
  return lines.join('\n').trim();
}

async function shareItem(group, item) {
  const text = shareText(group, item);
  const data = { text };
  const blobs = item.photo instanceof Blob ? [item.photo] : [];
  // Journal photos live on the server; this device has a copy once they were shown
  for (const id of item.photos || []) {
    const blob = await journalPhotoBlob(id, false);
    if (blob) blobs.push(blob);
  }
  const files = blobs.map((blob, i) => new File([blob], `photo${i + 1}.jpg`, { type: blob.type || 'image/jpeg' }));
  if (files.length && navigator.canShare && navigator.canShare({ files })) data.files = files;
  if (navigator.share) {
    try {
      await navigator.share(data);
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;  // closed the share sheet
      if (data.files) {  // some apps take only text
        try { await navigator.share({ text }); return; } catch (e) { if (e.name === 'AbortError') return; }
      }
    }
  }
  // No share sheet (a computer): copy the text instead
  try {
    await navigator.clipboard.writeText(text);
    showToast(TEXT.copied);
  } catch {
    prompt('', text);
  }
}

// ============================================================
// "קלוד" BUTTON (note page)
// In the group קלוד it is a "▶ הרצה עכשיו" pill under the title: asks the server to run the to-do list now (same run-todo action as the
// "Claude now" bar; the runner takes the oldest open note first). Anywhere else: opens Claude
// (claude.ai/new, or the Claude app if it handles the link) with the note's text as the message.
// ============================================================

const ASK_CLAUDE_WORDS = {
  button: 'קלוד',
  runNow: 'הרצה עכשיו',
  started: 'קלוד מתחיל עכשיו',
  queued: n => `קלוד מתחיל; קודם ${n} ישנות יותר ברשימה`,
  working: 'קלוד כבר עובד על זה',
  done: 'כבר טופל (הסר את התגית טופל כדי להריץ שוב)',
  noTitle: 'כתוב כותרת קודם',
  offline: 'השרת לא עונה (מחוץ ל-Tailscale?)',
  intro: 'זו פתקה מאפליקציית הפתקים שלי:',
};
const CLAUDE_NEW_CHAT = 'https://claude.ai/new?q=';
const CLAUDE_MAX_TEXT = 6000;   // long links get cut by browsers; the rest goes to the clipboard

// How many open notes in קלוד are older than this one (the runner does those first)
function claudeQueueAhead(items, groupId, item) {
  return items.filter(other => other.group === groupId && other.id !== item.id
    && !parseTags(other.tags).some(tag => tag === 'טופל' || tag === 'בעבודה')
    && (other.createdAt || 0) < (item.createdAt || Date.now())).length;
}

function claudeChatUrl(group, item) {
  let text = `${ASK_CLAUDE_WORDS.intro}\n\n${shareText(group, item)}`;
  if (text.length > CLAUDE_MAX_TEXT) text = text.slice(0, CLAUDE_MAX_TEXT) + '…';
  return CLAUDE_NEW_CHAT + encodeURIComponent(text);
}

async function askClaude(group, item, saveFirst) {
  haptic(8);
  if (!isClaudeGroup(findGroup(group))) {
    window.open(claudeChatUrl(group, item), '_blank', 'noopener');
    return;
  }
  const tags = parseTags(item.tags);
  if (tags.includes('בעבודה')) { showToast(escapeHtml(ASK_CLAUDE_WORDS.working)); return; }
  if (tags.includes('טופל')) { showToast(escapeHtml(ASK_CLAUDE_WORDS.done)); return; }
  if (!(item.title || '').trim()) { showToast(escapeHtml(ASK_CLAUDE_WORDS.noTitle)); return; }
  const id = await saveFirst();            // a brand-new note gets its id here
  item = (id && await getItem(id)) || item;
  await syncNow().catch(() => {});         // the server must have it before the run starts
  let message;
  try {
    const response = await fetch(`${SERVER}/dashboard/action`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'run-todo' }), signal: AbortSignal.timeout(10000),
    });
    const reply = await response.json();
    if (reply.ok) {
      const ahead = claudeQueueAhead(await getAllItems(), group, item);
      message = ahead ? ASK_CLAUDE_WORDS.queued(ahead) : ASK_CLAUDE_WORDS.started;
    } else {
      message = reply.message || reply.error || '✗';
    }
  } catch {
    message = ASK_CLAUDE_WORDS.offline;
  }
  showToast(escapeHtml(message));
}

// Textareas grow with their text instead of scrolling inside.
// Measuring means shrinking the box for a moment, which makes the page
// shorter and the browser scroll up — then it jumps back. To stop that
// "jumping text", the page keeps its height while we measure.
function autoGrow(textarea) {
  const scrollY = window.scrollY;
  const page = document.documentElement;
  page.style.minHeight = page.scrollHeight + 'px';
  textarea.style.height = 'auto';
  textarea.style.height = textarea.scrollHeight + 'px';
  page.style.minHeight = '';
  if (window.scrollY !== scrollY) window.scrollTo(0, scrollY);
  // Typing on the last line: keep that line in view (above the keyboard), or it slips under it
  if (document.activeElement === textarea && !textarea.value.slice(textarea.selectionEnd).includes('\n')) {
    const view = window.visualViewport;
    const visibleBottom = view ? view.offsetTop + view.height : window.innerHeight;
    const overflow = textarea.getBoundingClientRect().bottom + 24 - visibleBottom;
    if (overflow > 0) window.scrollBy(0, overflow);
  }
}

function setupItemScreen() {
  const form = document.getElementById('editor');
  let timer = null;
  let saving = Promise.resolve();  // saves happen one after another, never at the same time

  async function save() {
    const { draft } = editor;
    // Journal: the title is the day; an entry with nothing in it isn't saved
    if (editor.group === 'journal') {
      draft.title = journalTitle(draft.date);
      if ((draft.answer || '').trim() && !draft.question) draft.question = questionFor(draft.date);
      if (!editor.id && !journalHasContent(draft)) return;
      if (!editor.id) {
        // The day got an entry meanwhile (another device): this one joins it, instead of a second one
        const there = await journalEntryFor(draft.date);
        if (there) joinExistingDay(editor, there, form);   // journaltext.js
      }
      if (editor.id) joinStoredDay(editor, await getItem(editor.id), form);   // journaltext.js
    }
    if (editor.group === 'movies' || editor.group === 'shows') markWatchDate(draft, form, editor.seenBefore);
    if (!editor.id) {
      // A recording with no title yet gets one ("הקלטה 18.11"), so it isn't lost
      if (!(draft.title || '').trim() && draft.voices?.length) {
        const now = new Date();
        draft.title = `${VOICE_WORDS.record} ${now.getDate()}.${now.getMonth() + 1}`;
        const titleBox = form.querySelector('.title-input');
        if (titleBox && !titleBox.value.trim()) titleBox.value = draft.title;
      }
      // A meal that is only a photo: "ארוחה 13:05" (food.js)
      if (!(draft.title || '').trim() && draft.photo && isMealsGroup(editor.group)) {
        draft.title = mealTitle();
        const titleBox = form.querySelector('.title-input');
        if (titleBox && !titleBox.value.trim()) titleBox.value = draft.title;
      }
    }
    // No title typed: the first line is the title, and follows it until you write your own
    if (editor.group !== 'journal' && (editor.autoTitle ? draft.title === editor.autoTitle : !editor.id && !(draft.title || '').trim())) {
      const auto = titleFromContent(editor.group, draft);
      if (auto && auto !== draft.title) {
        draft.title = editor.autoTitle = auto;
        const titleBox = form.querySelector('.title-input');
        if (titleBox) { titleBox.value = auto; autoGrow(titleBox); }
      }
    }
    if (!editor.id) {
      if (!(draft.title || '').trim()) return;  // nothing written: no item
      const created = await addItem(editor.group, draft);
      editor.id = created.id;
      editor.saved = { ...created };
      // Change the address quietly (unless this save happened while leaving)
      if (location.hash.startsWith('#/new/')) quietAddress(`#/item/${created.id}`);
    } else {
      const changes = editor.group === 'journal' ? changedFields(draft, editor.saved) : draft;
      editor.saved = { ...editor.saved, ...changes };   // before the wait: what's typed meanwhile is saved next time
      await updateItem(editor.id, { ...changes, group: editor.group });
    }

    // A gift item with a birthday keeps a yearly reminder (gifts.js)
    if (editor.group === 'gifts') {
      const reminderId = await syncGiftReminder(editor.id, draft);
      if (reminderId !== (draft.reminderId || '')) {
        draft.reminderId = reminderId;
        await updateItem(editor.id, { reminderId });
      }
    }
  }

  function saveNow() {
    clearTimeout(timer);
    timer = null;
    saving = saving.catch(() => {}).then(save);   // one failed save must not stop the next ones
    saving.catch(error => { console.error(error); showToast(TEXT.saveFailed); });
    return saving;
  }

  function saveSoon() {
    clearTimeout(timer);
    timer = setTimeout(saveNow, 400);
  }

  // Recordings: saved into the note when one finishes
  const finishVoice = setupVoiceField(form, () => editor.draft.voices || [], voices => {
    editor.draft.voices = voices;
    saveSoon();
  });

  // leaving = going to another screen (then a recording still going is
  // stopped and kept). Switching apps keeps a recording going.
  flushEditor = async (leaving = false) => {
    if (leaving) await finishVoice();
    return timer ? saveNow() : saving;
  };

  form.addEventListener('submit', event => event.preventDefault());

  // The pin in the top bar
  document.getElementById('pin-button')?.addEventListener('click', event => {
    const button = event.currentTarget;
    editor.draft.pinned = !editor.draft.pinned;
    const label = editor.draft.pinned ? TEXT.unpin : TEXT.pin;
    button.classList.toggle('on', editor.draft.pinned);
    button.setAttribute('aria-pressed', editor.draft.pinned);
    button.setAttribute('aria-label', label);
    button.title = label;
    showToast(editor.draft.pinned ? TEXT.pinnedTitle : TEXT.unpin);
    haptic(5);
    saveNow();
  });

  // A row that only makes sense with another field (בדיוק/בערך needs a time)
  function updateDependentRows() {
    form.querySelectorAll('[data-only]').forEach(element => {
      element.hidden = !editor.draft[element.dataset.only];
    });
  }

  // Typing in text boxes, dates and switches
  form.addEventListener('input', event => {
    const element = event.target;
    const key = element.dataset.key;
    if (!key) return;

    // Time box: only save once it makes sense ("1020" → "10:20")
    if ('time' in element.dataset) {
      const time = normalizeTime(element.value);
      const empty = !element.value.trim();
      element.classList.toggle('invalid', !empty && !time);
      if (!empty && !time) return;  // still typing, or a mistake
      editor.draft[key] = empty ? '' : time;
      updateDependentRows();
      saveSoon();
      return;
    }

    editor.draft[key] = element.type === 'checkbox' ? element.checked : element.value;
    if (element.tagName === 'TEXTAREA') autoGrow(element);
    if (key === 'servings' || key === 'ingredients') scaler.update(key === 'servings');
    if (key === 'ingredients' || key === 'table') recipeTable.update();
    saveSoon();
  });

  // Buttons inside the form
  form.addEventListener('click', async event => {
    const option = event.target.closest('.segmented button');
    if (option) {
      const box = option.parentElement;
      editor.draft[box.dataset.key] = option.dataset.value;
      box.querySelectorAll('button').forEach(b => b.classList.toggle('selected', b === option));
      saveSoon();
      return;
    }

    const star = event.target.closest('.stars button');
    if (star) {
      const box = star.parentElement;
      let rating = Number(star.dataset.value);
      if (editor.draft[box.dataset.key] === rating) rating = 0;  // tap the same star again to clear
      editor.draft[box.dataset.key] = rating;
      box.querySelectorAll('button').forEach(b => b.classList.toggle('on', Number(b.dataset.value) <= rating));
      saveSoon();
      return;
    }

    const finishButton = event.target.closest('[data-reel-finish]');
    if (finishButton) {
      const tags = parseTags(editor.draft.tags).filter(tag => tag !== REEL_DONE_TAG);
      if (!reelFinished(editor.draft)) tags.unshift(REEL_DONE_TAG);
      editor.draft.tags = tags.join(', ');
      const tagsBox = form.querySelector('[data-key="tags"]');
      if (tagsBox) tagsBox.value = editor.draft.tags;
      finishButton.innerHTML = reelFinishLabel(editor.draft);
      saveNow();
      return;
    }

    if (event.target.closest('[data-reel-retry]')) {
      editor.draft.reelStatus = 'new';
      editor.draft.reelError = '';
      event.target.closest('.reel-state').textContent = REEL_WORDS.retrying;
      saveNow();
      return;
    }

    if (event.target.closest('[data-recipe-retry]')) {
      editor.draft.recipeStatus = 'new';
      editor.draft.recipeError = '';
      event.target.closest('.reel-state').textContent = RECIPE_LINK_WORDS.retrying;
      saveNow();
      return;
    }

    if (event.target.closest('[data-remove-photo]')) {
      setPhoto(null);
      return;
    }

    if (event.target.closest('#share-button')) {
      shareItem(editor.group, editor.draft);
      return;
    }

    if (event.target.closest('#claude-button')) {
      askClaude(editor.group, editor.draft, async () => { await saveNow(); return editor.id; });
      return;
    }

    if (event.target.closest('#delete-button')) {
      if (!editor.id) { leaveScreen(backFor(editor.group, editor.draft)); return; }  // never saved → just leave
      if (!confirm(TEXT.confirmDelete)) return;
      clearTimeout(timer);
      await saving;
      const back = backFor(editor.group, editor.draft);   // a Creami recipe goes back to קרימי
      await deleteItem(editor.id);
      flushEditor = null;
      leaveScreen(back);
    }
  });

  // When you leave the time box, show the tidy version ("1020" → "10:20")
  form.addEventListener('focusout', event => {
    const element = event.target;
    if (!('time' in (element.dataset || {}))) return;
    const time = normalizeTime(element.value);
    if (time) element.value = time;
  });

  // Choosing a photo (journal photos are handled in journal.js)
  form.addEventListener('change', async event => {
    if (event.target.type !== 'file' || !event.target.files[0] || event.target.matches('[data-journal-photo], [data-journal-video]')) return;
    try {
      setPhoto(await shrinkPhoto(event.target.files[0]));
    } catch {
      alert(TEXT.photoError);
    }
  });

  function setPhoto(blob) {
    editor.draft.photo = blob;
    form.querySelector('.photo-field').innerHTML = photoFieldInner(blob);
    saveSoon();
  }

  // Moving to another group: save, then redraw the form with that group's fields
  document.getElementById('group-select')?.addEventListener('change', async event => {
    editor.group = event.target.value;
    if (editor.id) await saveNow();
    else quietAddress(`#/new/${editor.group}`);
    document.getElementById('back-button').href = backFor(editor.group, editor.draft);
    document.getElementById('screen').innerHTML = editorHtml();
    setupItemScreen();
  });

  form.querySelectorAll('textarea').forEach(autoGrow);
  setupPlaceField(form, saveSoon);
  const recipeTable = setupRecipeTable(form, () => editor.draft);
  const scaler = setupScaler(form, () => editor.draft, factor => recipeTable.update(factor));
  form.querySelector('.recipe-table-edit')?.addEventListener('toggle', event =>
    event.currentTarget.querySelectorAll('textarea').forEach(autoGrow));
  if (editor.group === 'journal') setupJournalEditor(form, editor, saveSoon);
  if (isShoppingList(editor.group, editor.draft)) setupShopList(form);
  if (isMealsGroup(editor.group) || isCreamiRecipe(editor.group, editor.draft)) setupMealPicker(form, editor, saveSoon);
  if (isCreamiRecipe(editor.group, editor.draft)) setupCreamiPage(form, editor);
  if (editor.group === 'movies' || editor.group === 'shows') {
    editor.seenBefore = !!editor.id && isSeen(editor.draft);
    markWatchDate(editor.draft, form);   // the "מתי ראיתי" row only once it's seen
    tintFromPoster(form);
    form.addEventListener('click', event => {
      const button = event.target.closest('[data-play-tv]');
      if (button && editor.id) playOnTv(editor.id);
    });
  }

  // A brand-new item: start typing the title right away
  if (!editor.id) form.querySelector('.title-input')?.focus();
}
