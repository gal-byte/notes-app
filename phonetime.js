// ============================================================
// PHONE APP TIME
// Minutes per app per day, for the home server's result list
// (phonetime.py in ~/notify). Only the phone app (APK 1.11+) can
// read it, and only while "usage access" is on in Android's
// settings. It sends when it opens and every few hours in the
// background. Nothing is shown here except the settings row.
// ============================================================

const PHONETIME_WORDS = {
  title: 'זמן באפליקציות',
  on: when => `הגישה פועלת${when ? ` · ${when}` : ''}`,
  off: 'הגישה כבויה · לחיצה פותחת את ההגדרות',
};

const PHONETIME_EVERY_MS = 30 * 60 * 1000;   // the phone app sends again after half an hour

function phoneTimePlugin() {
  const plugin = nativeApp();
  return plugin && typeof plugin.usageSync === 'function' ? plugin : null;
}

function phoneTimeStatusText(state) {
  return state.access
    ? PHONETIME_WORDS.on(state.lastSync ? TEXT.syncLast(timeAgo(state.lastSync)) : '')
    : PHONETIME_WORDS.off;
}

function showPhoneTimeState(state) {
  const status = document.querySelector('[data-action="phonetime-open"] [data-status]');
  if (status) status.textContent = phoneTimeStatusText(state);
}

// When the app opens or comes back (also from Android's settings), if access is on
async function phoneTimeAutoSync() {
  const plugin = phoneTimePlugin();
  if (!plugin) return;
  try {
    const state = await plugin.usageStatus();
    showPhoneTimeState(state);   // first: sending can take long when the server can't be reached
    if (state.access && Date.now() - state.lastSync > PHONETIME_EVERY_MS) {
      await plugin.usageSync({ server: SERVER });
      showPhoneTimeState(await plugin.usageStatus());
    }
  } catch { /* no internet now: next time */ }
}
document.addEventListener('DOMContentLoaded', phoneTimeAutoSync);   // SERVER is in sync.js, loaded later
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') phoneTimeAutoSync();
});

// ---------- Settings (journal section, phone app only) ----------

async function phoneTimeSettingsRows() {
  const plugin = phoneTimePlugin();
  if (!plugin) return [];
  try {
    return [actionRow('phonetime-open', 'phone', PHONETIME_WORDS.title, phoneTimeStatusText(await plugin.usageStatus()))];
  } catch { return []; }
}

// The same screen turns it on and off
async function phoneTimeAction(action) {
  const plugin = phoneTimePlugin();
  if (!plugin || action !== 'phonetime-open') return false;
  await plugin.usageOpen({ server: SERVER });
  return true;
}
