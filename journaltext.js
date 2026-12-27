// ============================================================
// THE JOURNAL DAY'S TEXT
// What you type is kept as typed: the entry's "typed" [{ id, raw, text, at, q }] (q = the question it
// answered) and the older fields. Nothing here ever changes it. The text you read is one of:
//   the story  – written by the home server from your words and the day's facts (journal_story.py in
//                ~/notify). It lives there, not in the entry, so it can always be written again.
//   edited     – you changed the story by hand: "mine" is on and "edited" is the text. From then on a new
//                line is only added to it: Claude returns the sentence and a place, the code here inserts it.
//   happened   – a day from before the stories: your own text, added to in the same way. "rewrite" = you
//                asked for a story on such a day (your text stays, and you can go back to it).
// ============================================================

const STORY_FROM = '2026-12-22';   // the same day as FIRST_DAY in journal_story.py

function hasStory(entry) {
  return !entry.mine && ((entry.date || '') >= STORY_FROM || !!entry.rewrite);
}

// The field with the text that is yours on a day with no story
function textKey(entry) {
  return entry.mine ? 'edited' : 'happened';
}

// Your own words, as typed: [{ id?, text, question? }]. The first version (22.12) also put automatic sentences
// in the text ("auto"), and an older one "autoText": those aren't yours.
function ownLines(entry) {
  const typed = (entry.typed || []).filter(line => (line.raw || '').trim());
  const auto = [entry.autoText || '', ...Object.values(entry.auto || {}), ...typed.flatMap(line => [line.text || '', line.raw])];
  const known = new Set(daySentences(auto.join('\n')).map(s => s.text));
  const mine = daySentences(entry.happened || '').map(s => s.text).filter(text => !known.has(text)).join(' ');
  return [
    ...(mine && hasStory(entry) ? [{ text: mine }] : []),
    ...typed.map(line => ({ id: line.id, text: line.raw, question: line.q })),
  ];
}

// Lines you typed that aren't in your own text (added while it was a story, or on another device)
function linesOutside(entry) {
  const key = textKey(entry);
  const text = entry[key] || '';
  return (entry.typed || []).filter(line => (line.raw || '').trim() && line.placed !== key && takeOut(text, line.text || line.raw) === text);
}

// Everything on the screen is in the text from now on
function allPlaced(entry) {
  const key = textKey(entry);
  return (entry.typed || []).map(line => ({ ...line, placed: key }));
}

// What to read for this day. A line that isn't in it yet (no connection, no answer) is under it as typed.
function dayText(entry, story) {
  if (!hasStory(entry)) return [entry[textKey(entry)] || '', ...linesOutside(entry).map(line => line.raw)].filter(Boolean).join('\n');
  const lines = ownLines(entry);
  if (!story?.text) return lines.map(line => line.text).join('\n');
  const waiting = lines.filter(line => line.id && !(story.lines || []).includes(line.id));
  return [story.text, ...waiting.map(line => line.text)].join('\n');
}

// Is there something of yours the story doesn't know about?
function storyWaits(entry, story) {
  return hasStory(entry) && !!(story?.stale || ownLines(entry).some(line => line.id && !(story?.lines || []).includes(line.id)));
}

// ---------- Your own text: only ever added to ----------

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

// ---------- The same day on two devices ----------

// Your text changed in two places (another device wrote while this screen was open): this one, plus
// every sentence that is new in the other, at the end. (store.py does the same between devices.)
function mergeDayText(base, mine, theirs) {
  const known = new Set([...daySentences(base || ''), ...daySentences(mine || '')].map(s => s.text));
  const extra = daySentences(theirs || '').map(s => s.text).filter(sentence => !known.has(sentence));
  return [mine || '', ...extra].filter(Boolean).join('\n');
}

// Before saving: what another device wrote to this entry since it was opened here is kept
function joinStoredDay(editor, stored, form) {
  const { draft } = editor;
  if (!stored) return;
  let changed = false;
  for (const key of ['happened', 'edited']) {
    const [was, mine, theirs] = [(editor.saved || {})[key] || '', draft[key] || '', stored[key] || ''];
    if (theirs === was || theirs === mine) continue;
    // Nothing was written here: theirs as it is
    draft[key] = mine === was ? theirs : mergeDayText(was, mine, theirs);
    if (mine === was) editor.saved = { ...editor.saved, [key]: theirs };
    changed = true;
  }
  const saved = editor.saved || {};
  const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
  // Which text, photos and main photo the day shows: the other device's choice, unless it was changed here
  for (const key of ['mine', 'rewrite', 'editedFrom', 'photos', 'cover', 'hiddenPhotos']) {
    if (same(stored[key], saved[key]) || !same(draft[key], saved[key])) continue;
    draft[key] = stored[key];
    saved[key] = stored[key];
    changed = true;
  }
  if (JSON.stringify(stored.typed) !== JSON.stringify(saved.typed)) {
    const ids = lines => new Set((lines || []).map(line => line.id));
    const [had, here, there] = [saved.typed, draft.typed, stored.typed].map(ids);
    const before = new Map((saved.typed || []).map(line => [line.id, JSON.stringify(line)]));
    const lines = [...(stored.typed || []), ...(draft.typed || []).filter(line => !there.has(line.id) || before.get(line.id) !== JSON.stringify(line))]
      .filter(line => !had.has(line.id) || (here.has(line.id) && there.has(line.id)));   // taken out on one side: gone
    if (lines.length || draft.typed) draft.typed = [...new Map(lines.map(line => [line.id, line])).values()];
    changed = true;
  }
  editor.saved = saved;
  if (changed) form.dispatchEvent(new Event('day-joined'));
}

// A new day's screen, and the day turns out to have an entry already (another device): this screen
// continues that entry. Everything in it stays, and what was added here is added to it.
function joinExistingDay(editor, there, form) {
  const { draft } = editor;
  const empty = value => !value || (typeof value === 'object' && !Object.keys(value).length);
  for (const [key, value] of Object.entries(there)) {
    if (empty(draft[key])) draft[key] = value;
    else if (['happened', 'edited'].includes(key)) draft[key] = mergeDayText('', value, draft[key]);
    else if (Array.isArray(value) && Array.isArray(draft[key])) {
      draft[key] = [...new Map([...value, ...draft[key]].map(x => [x?.id || x, x])).values()];
    }
  }
  editor.id = there.id;
  editor.saved = { ...there };
  form.dispatchEvent(new Event('day-joined'));   // journal.js draws the day again
}

// ---------- The day's screen: the text and the box ----------

// save() → stored here and sent to the server. redraw() draws the day again (the text calls it too).
function setupDayText(form, editor, { save, redraw }) {
  const { draft } = editor;
  const text = form.querySelector('#day-text');
  const story = () => keptDrafts().days[draft.date]?.story;

  // Changing the text by hand makes it yours; what you typed before stays in "typed"
  text.addEventListener('input', () => {
    if (hasStory(draft)) {
      draft.mine = true;
      draft.editedFrom = story()?.text || '';
    }
    draft[textKey(draft)] = text.value;
    draft.typed = allPlaced(draft);   // they were all in the text you changed
    autoGrow(text);
    save(true);
  });

  // force: another device's words are in it now, so it's drawn even while you type (the cursor stays)
  function drawText(force) {
    const typing = document.activeElement === text;
    if (typing && !force) return;
    const day = keptDrafts().days[draft.date];
    const own = dayText(draft, story());
    // Nothing written yet: what is known so far, only to read
    const known = own || (hasStory(draft) && !dayIsOpen(draft.date)) || (!hasStory(draft) && editor.id) ? '' : day?.text || '';
    const caret = text.selectionStart;
    text.value = own || known;
    text.readOnly = !own;
    if (typing) text.setSelectionRange(caret, caret);
    text.hidden = !text.value;
    if (text.value) autoGrow(text);
  }

  let synced = true;
  const store = async () => { synced = await save(); };

  // Ask the server for the story. true = it has everything now
  async function ask(action) {
    const day = draft.date;
    if (!synced) return false;   // the server doesn't have your words yet
    const answer = await askForStory(day, action);
    if (answer && form.isConnected && draft.date === day) redraw();
    return answer && (['undo', 'again'].includes(action) || !storyWaits(draft, story()));
  }

  // Add the line to a text of your own: first as typed, at the end; then where it belongs, if nothing changed meanwhile
  async function addToOwnText(line) {
    const key = textKey(draft);
    const before = dayText({ ...draft, typed: draft.typed.filter(x => x.id !== line.id) });
    const asTyped = appendLine(before, line.raw);
    draft[key] = asTyped;
    draft.typed = allPlaced(draft);
    save();
    redraw();
    const found = await placeLine(before, line.raw);
    if (!found || !form.isConnected || textKey(draft) !== key || draft[key] !== asTyped || document.activeElement === text) return false;
    draft[key] = insertSentence(before, found.after, found.sentence);
    draft.typed = draft.typed.map(x => (x.id === line.id ? { ...x, text: found.sentence } : x));
    save();
    redraw();
    return true;
  }

  // The two boxes, each with its own הוספה: anything about the day, and the answer to the question.
  // One line at a time: while one is added the other can be typed in, but not sent.
  let adding = false;
  const boxes = [setupBox('day-add', 'journal-box'), setupBox('day-answer', 'journal-answer')];

  function setupBox(id, waitingName) {
    const around = form.querySelector(`#${id}-box`);
    const box = form.querySelector(`#${id}`);
    const button = form.querySelector(`#${id}-button`);
    const drawButton = () => { button.disabled = adding || !box.value.trim(); };
    // What's typed but not added yet waits on this device
    const waitingKey = () => `${waitingName}-${draft.date}`;
    const setBox = value => {
      box.value = value;
      drawButton();
      autoGrow(box);
      try { if (value) localStorage.setItem(waitingKey(), value); else localStorage.removeItem(waitingKey()); } catch { /* fine */ }
    };
    try { setBox(localStorage.getItem(waitingKey()) || ''); } catch { /* starts empty */ }
    box.addEventListener('input', () => setBox(box.value));

    const busy = on => {
      adding = on;
      box.disabled = on;
      button.textContent = on ? JOURNAL_WORDS.adding : JOURNAL_WORDS.add;
      if (on) around.dataset.busy = '1'; else delete around.dataset.busy;
      boxes.forEach(draw => draw());
    };

    button.addEventListener('click', async () => {
      const raw = box.value.trim();
      if (!raw || adding) return;
      const question = id === 'day-answer' ? form.querySelector('#day-answer-label').textContent : '';
      const line = { id: crypto.randomUUID(), raw, text: raw, at: Date.now(), ...(question ? { q: question } : {}) };
      draft.typed = [...(draft.typed || []), line];
      setBox('');
      haptic();
      busy(true);
      const own = !hasStory(draft);
      let done;
      if (own) done = await addToOwnText(line);
      else {
        redraw();
        await store();
        done = await ask();
      }
      if (!form.isConnected) return;
      busy(false);
      redraw();   // an answered question goes
      showToast(done ? JOURNAL_WORDS.addedLine : own ? JOURNAL_WORDS.addedAsTyped : JOURNAL_WORDS.addedWaits, {
        ms: 8000,
        action: TEXT.undo,
        onAction: async () => {
          const added = (draft.typed || []).find(x => x.id === line.id);
          if (!form.isConnected || !added) return;
          if (own) {
            const key = textKey(draft);
            const without = takeOut(draft[key] || '', added.text);
            if (without === (draft[key] || '')) return;   // changed by hand since: it stays
            draft[key] = without;
          }
          draft.typed = draft.typed.filter(x => x.id !== line.id);
          redraw();
          if (!box.value.trim()) setBox(raw);
          await store();
          if (!own && done) ask('undo');
        },
      });
    });
    return drawButton;
  }

  // Back from your own text to the story: what you wrote in it by hand becomes a line of yours, so the story has it too
  function backToStory() {
    const known = new Set([draft.editedFrom || '', ...(draft.typed || []).flatMap(line => [line.text || '', line.raw])]
      .flatMap(part => daySentences(part).map(s => s.text)));
    const raw = daySentences(draft.edited || '').map(s => s.text).filter(sentence => !known.has(sentence)).join(' ');
    if (raw) draft.typed = [...(draft.typed || []), { id: crypto.randomUUID(), raw, text: raw, at: Date.now() }];
    draft.mine = false;
  }

  return { drawText, ask, store, backToStory };
}

// Today, before the evening: what's there is only so far
function dayIsOpen(iso) {
  return iso === toISODate(new Date()) && !!keptDrafts().days[iso]?.open;
}

// ---------- The server ----------

async function postJournal(path, body, ms) {
  try {
    const response = await fetch(`${SERVER}${path}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(ms),
    });
    return response.ok ? await response.json() : null;
  } catch {
    return null;   // offline
  }
}

// The day's story, brought up to date (action: '' | 'again' | 'undo'). Kept here for when it's offline.
async function askForStory(day, action = '') {
  const answer = await postJournal('/journal/story', { date: day, action }, 90000);
  if (!answer?.story) return false;
  keepStory(day, answer.story);
  return true;
}

// Where a line belongs in your own text: { after, sentence }, or null
async function placeLine(text, line) {
  const answer = await postJournal('/journal/insert', { text, line }, 30000);
  const good = answer && Number.isInteger(answer.after) && answer.after >= 0 && answer.after <= daySentences(text).length &&
    typeof answer.sentence === 'string' && answer.sentence.trim();
  return good ? answer : null;
}
