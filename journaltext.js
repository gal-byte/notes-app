// ============================================================
// THE JOURNAL DAY'S TEXT
// One text ("happened"), made of three kinds of sentences:
//   automatic – from what the server knows; the entry's "auto" keeps
//               { key: sentence } as they were put in. Later data
//               (steps, photos) replaces only such an exact sentence.
//   added     – a line you typed in the box, which Claude Haiku turned
//               into a sentence and gave a place (journal_ai.py in
//               ~/notify). "typed" keeps [{ id, raw, text, at }].
//   your own  – anything you wrote in the text by hand.
// The rule: nothing that is there is ever reordered, removed or changed,
// except an automatic sentence that has newer numbers. Claude returns only
// a new sentence and a position; the code here does the inserting.
// ============================================================

const AUTO_FROM = '2026-12-22';   // days from here on write themselves; earlier entries stay as they are

function isAutoDay(entry) {
  return !!entry.auto || (!(entry.happened || '').trim() && (!entry.id || (entry.date || '') >= AUTO_FROM));
}

// The sentences and where each one starts and ends (the server tells them apart the same way, store.py)
function daySentences(text) {
  const found = [];
  let start = 0;
  const add = end => {
    const piece = text.slice(start, end);
    if (piece.trim()) {
      const from = start + piece.length - piece.trimStart().length;
      found.push({ text: piece.trim(), start: from, end: from + piece.trim().length });
    }
  };
  for (const gap of text.matchAll(/(?<=[.!?…])\s+|\n+/g)) {
    add(gap.index);
    start = gap.index + gap[0].length;
  }
  add(text.length);
  return found;
}

// A new sentence after the first `after` ones. Only adds: taking it out again gives the same text.
function insertSentence(text, after, sentence) {
  const there = daySentences(text);
  if (!there.length) return sentence;
  if (after <= 0) return `${text.slice(0, there[0].start)}${sentence} ${text.slice(there[0].start)}`;
  const { end } = there[Math.min(after, there.length) - 1];
  // After something with no full stop, a new line keeps the two apart
  const gap = /[.!?…]$/.test(text.slice(0, end)) ? ' ' : '\n';
  return `${text.slice(0, end)}${gap}${sentence}${text.slice(end)}`;
}

// Your line as you typed it, at the end
function appendLine(text, line) {
  return (text || '').trim() ? `${text}\n${line}` : line;
}

// Only that sentence goes (whole sentences, never a part of yours): the opposite of the two above
function takeOut(text, sentence) {
  const there = daySentences(text);
  const wanted = daySentences(sentence).map(s => s.text);
  const at = there.findIndex((_, i) => wanted.length && wanted.every((piece, n) => there[i + n]?.text === piece));
  if (at === -1) return text;
  const last = at + wanted.length - 1;
  if (at > 0) return text.slice(0, there[at].start - 1) + text.slice(there[last].end);
  return there[last + 1] ? text.slice(0, there[0].start) + text.slice(there[last + 1].start) : '';
}

// Bring the automatic sentences up to date. auto = { key: sentence } as put in, latest = [[key, sentence]].
// An automatic sentence you changed or deleted by hand is yours: it stays that way.
function refreshAuto(happened, auto, latest) {
  let text = happened || '';
  const kept = { ...(auto || {}) };
  const place = sentence => daySentences(text).findIndex(s => s.text === sentence);   // a whole sentence only
  let after = 0;    // a new one goes after the automatic one before it
  for (const [key, sentence] of latest || []) {
    if (kept[key] === undefined) {
      text = insertSentence(text, after, sentence);
      after += daySentences(sentence).length;
    } else {
      const at = place(kept[key]);
      if (at === -1) continue;
      if (kept[key] !== sentence) {
        const { start, end } = daySentences(text)[at];
        text = text.slice(0, start) + sentence + text.slice(end);
      }
      after = at + 1;
    }
    kept[key] = sentence;
  }
  return { text, auto: kept };
}

// The same day's text changed in two places (another device wrote while this screen was open):
// this one, plus every sentence that is new in the other, at the end. (store.py does the same between devices.)
function mergeDayText(base, mine, theirs, autos = []) {
  const known = new Set([...daySentences(base || ''), ...daySentences(mine || '')].map(s => s.text));
  for (const auto of autos) Object.values(auto || {}).forEach(sentence => known.add(sentence));
  const extra = daySentences(theirs || '').map(s => s.text).filter(sentence => !known.has(sentence));
  return [mine || '', ...extra].filter(Boolean).join('\n');
}

// Before saving: what another device wrote to this entry since it was opened here is kept
function joinStoredDay(editor, stored, form) {
  const { draft } = editor;
  const saved = editor.saved || {};
  if (!stored) return;
  const theirs = stored.happened || '';
  if (theirs !== (saved.happened || '') && theirs !== (draft.happened || '')) {
    // Nothing was written here (at most the automatic numbers were brought up to date): theirs as it is
    const untouched = [saved.happened || '', editor.refreshedText].includes(draft.happened || '');
    if (untouched) {
      draft.happened = theirs;
      if (stored.auto) draft.auto = stored.auto;
      editor.saved = { ...saved, happened: theirs, auto: draft.auto };
    } else {
      draft.happened = mergeDayText(saved.happened, draft.happened, theirs, [stored.auto, saved.auto, draft.auto]);
    }
    showDayText(form, draft.happened);
  }
  if (JSON.stringify(stored.typed) !== JSON.stringify(saved.typed)) {
    const ids = lines => new Set((lines || []).map(line => line.id));
    const [had, here, there] = [saved.typed, draft.typed, stored.typed].map(ids);
    const lines = [...(stored.typed || []), ...(draft.typed || [])]
      .filter(line => !had.has(line.id) || (here.has(line.id) && there.has(line.id)));   // taken out on one side: gone
    if (lines.length || draft.typed) draft.typed = [...new Map(lines.map(line => [line.id, line])).values()];
  }
}

// A new day's screen, and the day turns out to have an entry already (another device): this screen
// continues that entry. Everything in it stays, and what was added here is added to it.
function joinExistingDay(editor, there, form) {
  const { draft } = editor;
  const empty = value => !value || (typeof value === 'object' && !Object.keys(value).length);
  const theirs = there.happened || '';
  let { happened = '', auto } = draft;
  if (theirs.trim() || !isAutoDay(there)) {
    // Of this screen's text only your own sentences: the entry has its own automatic ones, or is from before them
    const known = new Set(daySentences(theirs).map(s => s.text));
    const own = daySentences(Object.values(auto || {}).reduce(takeOut, happened)).map(s => s.text).filter(s => !known.has(s));
    happened = [theirs, ...own].filter(Boolean).join('\n');
    auto = there.auto;
  }
  for (const [key, value] of Object.entries(there)) {
    if (empty(draft[key])) draft[key] = value;
    else if (Array.isArray(value) && Array.isArray(draft[key])) {
      draft[key] = [...new Map([...value, ...draft[key]].map(x => [x?.id || x, x])).values()];
    }
  }
  draft.happened = happened;
  if (auto) draft.auto = auto; else delete draft.auto;
  editor.id = there.id;
  editor.saved = { ...there };
  showDayText(form, happened);
  form.dispatchEvent(new Event('day-joined'));   // journal.js draws the score, photos and names again
}

function showDayText(form, value) {
  const box = form.querySelector('textarea[data-key="happened"]');
  box.value = value;
  autoGrow(box);
}

// ---------- The day's screen: the text and the box ----------

function setupDayText(form, editor, saveSoon) {
  const { draft } = editor;
  const text = form.querySelector('textarea[data-key="happened"]');
  const box = form.querySelector('#day-add');
  const button = form.querySelector('#day-add-button');
  // What's typed but not added yet waits on this device
  const waitingKey = () => `journal-box-${draft.date}`;
  const keepWaiting = value => {
    try { if (value) localStorage.setItem(waitingKey(), value); else localStorage.removeItem(waitingKey()); } catch { /* fine */ }
  };
  const setBox = value => {
    box.value = value;
    button.disabled = !value.trim();
    autoGrow(box);
    keepWaiting(value);
  };
  const setText = value => {
    draft.happened = value;
    text.value = value;
    autoGrow(text);
  };
  if (isAutoDay(draft) && !draft.auto) draft.auto = {};
  try { setBox(localStorage.getItem(waitingKey()) || ''); } catch { /* starts empty */ }
  box.addEventListener('input', () => setBox(box.value));

  button.addEventListener('click', async () => {
    const raw = box.value.trim();
    if (!raw) return;
    // First as typed, at the end, and saved: whatever happens next, it's there
    const before = text.value;
    const asTyped = appendLine(before, raw);
    const line = { id: crypto.randomUUID(), raw, text: raw, at: Date.now() };
    const note = change => { draft.typed = (draft.typed || []).map(x => (x.id === line.id ? { ...x, ...change } : x)); };
    setText(asTyped);
    draft.typed = [...(draft.typed || []), line];
    setBox('');
    saveSoon();
    haptic();
    box.disabled = true;
    button.textContent = JOURNAL_WORDS.adding;
    let placed = false;
    try {
      const response = await fetch(`${SERVER}/journal/insert`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: before, line: raw }), signal: AbortSignal.timeout(30000),
      });
      const answer = response.ok ? await response.json() : {};
      const good = Number.isInteger(answer.after) && answer.after >= 0 && answer.after <= daySentences(before).length &&
        typeof answer.sentence === 'string' && answer.sentence.trim();
      // Something else was written meanwhile, or the screen was left: it stays as typed
      if (good && form.isConnected && text.value === asTyped) {
        setText(insertSentence(before, answer.after, answer.sentence));
        note({ text: answer.sentence });
        placed = true;
        saveSoon();
      }
    } catch { /* offline or no answer: it stays as typed */ }
    if (!form.isConnected) return;
    box.disabled = false;
    button.textContent = JOURNAL_WORDS.add;
    showToast(placed ? JOURNAL_WORDS.addedLine : JOURNAL_WORDS.addedAsTyped, {
      ms: 8000,
      action: TEXT.undo,
      onAction: () => {
        const added = (draft.typed || []).find(x => x.id === line.id);
        if (!form.isConnected || !added) return;
        const without = takeOut(text.value, added.text);
        if (without === text.value) return;   // changed by hand since: it stays
        setText(without);
        draft.typed = draft.typed.filter(x => x.id !== line.id);
        if (!box.value.trim()) setBox(raw);
        saveSoon();
      },
    });
  });

  return {
    // Another date was picked: the old day's automatic sentences go, yours stay
    clearAuto() {
      if (!draft.auto) return;
      setText(Object.values(draft.auto).reduce(takeOut, text.value));
      draft.auto = {};
    },
    // New data came. Only shown for now: it is saved together with the next thing you do here.
    // fresh: straight from the server. The copy kept on this device may be older than the entry's
    // own sentences, so it only adds the ones that are missing.
    refresh(latest, fresh) {
      if (!latest?.length || !isAutoDay(draft) || document.activeElement === text || box.disabled) return;
      const now = refreshAuto(text.value, draft.auto,
        fresh ? latest : latest.map(([key, sentence]) => [key, draft.auto?.[key] ?? sentence]));
      if ([editor.saved?.happened || '', editor.refreshedText].includes(text.value)) editor.refreshedText = now.text;
      draft.auto = now.auto;
      if (now.text !== text.value) setText(now.text);
    },
  };
}
