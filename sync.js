// ============================================================
// SYNC BETWEEN DEVICES
// Your notes live on each device (db.js) AND on the home server.
// Every device syncs with the server:
//   1. sends what changed here since the last sync
//   2. gets back what changed on other devices, and merges it
//      with the same rules as restoring a backup (backup.js):
//      the newer change wins, deletions spread to all devices.
//
// So the app keeps working with no connection (it just syncs
// later), and the phone and the tablet see the same notes.
//
// When: when the app opens, a moment after every change, when you
// come back to the app, and every minute while it's open.
// The server is reachable only over Tailscale.
// ============================================================

// (localStorage 'testServer' points a test copy of the app at a test server)
const SERVER = (() => {
  try { return localStorage.getItem('testServer') || 'https://home-server.tail7870b4.ts.net:8443'; }
  catch { return 'https://home-server.tail7870b4.ts.net:8443'; }
})();
const SYNC_WAIT_MS = 1500;     // after a change, wait for a moment of quiet
const SYNC_EVERY_MS = 60000;   // while the app is open

function syncSetting(name, fallback = 0) {
  try { return Number(localStorage.getItem(name)) || fallback; } catch { return fallback; }
}
function setSyncSetting(name, value) {
  try { localStorage.setItem(name, String(value)); } catch { /* not important */ }
}

function syncOn() {
  try { return localStorage.getItem('syncOff') !== 'yes'; } catch { return true; }
}

// Send everything again next time (after restoring a backup)
function resendEverything() {
  setSyncSetting('syncMark', 0);
}

// Is this note, as it is here, the same version the server has? (Then its updatedAt is the
// base for the next edit, see updateItem in db.js.) Either it came from the server, or it
// was last changed before the last sync started.
function inSyncWithServer(item) {
  return item.syncBase === item.updatedAt || (item.updatedAt || 0) <= syncSetting('syncMark');
}

// What changed here since the last sync ("mark" = when it started)
async function localChangesSince(mark) {
  const changes = [];
  for (const item of await getAllItems()) {
    if ((item.updatedAt || 0) <= mark) continue;
    if (mark && item.syncBase === item.updatedAt) continue;   // (a full resend, mark 0, sends it all)
    const { syncBase, ...data } = item;   // syncBase is this device's own bookkeeping
    if (item.photo instanceof Blob) data.photo = await blobToDataUrl(item.photo);
    if (Array.isArray(item.voices)) data.voices = await voicesToText(item.voices);
    // base: the version this edit started from; the server merges if its copy changed since
    const change = { kind: 'item', id: item.id, updatedAt: item.updatedAt, data };
    if (typeof syncBase === 'number') change.base = syncBase;
    changes.push(change);
  }
  for (const group of await getCustomGroups()) {
    if ((group.updatedAt || 0) <= mark) continue;
    changes.push({ kind: 'group', id: group.id, updatedAt: group.updatedAt || 0, data: withoutFlag(group) });
  }
  for (const record of await getDeletedRecords()) {
    if (record.deletedAt <= mark) continue;
    // Your own groups have ids starting with "g-"
    changes.push({ kind: record.id.startsWith('g-') ? 'group' : 'item', id: record.id,
                   updatedAt: record.deletedAt, deleted: true });
  }
  return changes;
}

// Every version sent since the server's last answer about it: { id: [updatedAt] }. The server may already have
// one of them (the answer got lost, or you kept typing meanwhile). Then it is this device's own earlier text
// and not another device's, and the server starts from it instead of merging it in (store.py).
function addSentVersions(changes) {
  let before = {};
  try { before = JSON.parse(localStorage.getItem('syncSent')) || {}; } catch { /* starts empty */ }
  const now = {};   // only what is still on its way: the rest is done
  for (const change of changes) {
    if (change.kind !== 'item' || change.deleted) continue;
    const sent = before[change.id] || [];
    if (sent.length) change.sent = sent;
    now[change.id] = [...sent.filter(at => at !== change.updatedAt), change.updatedAt].slice(-20);
  }
  setSyncSetting('syncSent', JSON.stringify(now));
}

let syncRunning = null;
let syncAgain = false;
let applyingRemote = false;   // our own merge shouldn't start another sync

// Returns 'ok', 'off' or 'offline'
function syncNow() {
  if (!syncOn()) return Promise.resolve('off');
  if (syncRunning) { syncAgain = true; return syncRunning; }
  syncRunning = runSync().finally(() => {
    syncRunning = null;
    if (syncAgain) { syncAgain = false; syncNow(); }
  });
  return syncRunning;
}

async function runSync() {
  const startedAt = Date.now() - 1;
  try {
    // Journal photos first, so another device finds them when the entry arrives
    await uploadPendingPhotos().catch(() => {});
    const changes = await localChangesSince(syncSetting('syncMark'));
    addSentVersions(changes);
    const response = await fetch(`${SERVER}/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ since: syncSetting('syncSeq'), changes }),
    });
    if (!response.ok) throw new Error(String(response.status));
    const result = await response.json();

    // The server went back in time (restored from a backup): send it
    // everything again and take everything it has, on the next round
    if ((result.before ?? result.seq) < syncSetting('syncSeq')) {
      setSyncSetting('syncSeq', 0);
      setSyncSetting('syncMark', 0);
      syncAgain = true;
      return 'ok';
    }

    // Merge what came back, like a restore (backup.js)
    const theirs = { items: [], groups: [], deleted: [] };
    for (const change of result.changes) {
      if (change.deleted) theirs.deleted.push({ id: change.id, deletedAt: change.updatedAt });
      // syncBase: this is the server's version (also stops it being sent back next time)
      else if (change.kind === 'item') theirs.items.push({ ...change.data, syncBase: change.updatedAt });
      else if (change.kind === 'group') theirs.groups.push(change.data);
    }
    const local = {
      items: await getAllItems(),
      groups: (await getCustomGroups()).map(withoutFlag),
      deleted: await getDeletedRecords(),
    };
    const plan = planMerge(local, theirs);
    if (plan.changes) {
      applyingRemote = true;
      try { await applyMerge(plan); } finally { applyingRemote = false; }
    }

    setSyncSetting('syncMark', startedAt);
    setSyncSetting('syncSeq', result.seq);
    setSyncSetting('syncLast', Date.now());
    if (plan.changes) redrawAfterSync();
    return 'ok';
  } catch {
    return 'offline';  // no Tailscale / server down: try again later
  }
}

// Show what came from the other device, unless you're in the middle of editing
function redrawAfterSync() {
  const page = location.hash.replace('#/', '').split('/')[0];
  if (['item', 'new', 'group-settings', 'add', 'discover'].includes(page)) return;   // discover: the works would swap
  if (creamiSheetOpen()) return;   // don't wipe a Creami form you're filling in
  // Typing in a box on the screen (search, a quick field...): redrawing now
  // would throw the box away and close the phone keyboard. Wait until you leave it.
  if (typingOnScreen()) {
    if (!redrawWaiting) {
      redrawWaiting = true;
      document.addEventListener('focusout', function later() {
        setTimeout(() => {
          if (typingOnScreen()) return;   // moved to another box: keep waiting
          document.removeEventListener('focusout', later);
          redrawWaiting = false;
          redrawAfterSync();
        }, 300);
      });
    }
    return;
  }
  showScreen(true);
}
let redrawWaiting = false;

function typingOnScreen() {
  const box = document.activeElement;
  return !!box && !!box.closest('#screen') &&
    (box.matches('input:not([type=checkbox]):not([type=radio]):not([type=button]), textarea, select') || box.isContentEditable);
}

// Called by db.js after every save or delete
let syncTimer = null;
function notesChanged() {
  if (applyingRemote) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(syncNow, SYNC_WAIT_MS);
}

// When the app opens, comes back to the front, or gets a connection
syncNow();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') syncNow();
});
window.addEventListener('online', () => syncNow());
setInterval(() => { if (document.visibilityState === 'visible') syncNow(); }, SYNC_EVERY_MS);
