// ============================================================
// SETTINGS
// Plain rows with switches: sync, notifications and the morning
// summary. A short status line appears under a row only when
// there's something to say. (The work itself is in sync.js,
// push.js and backup.js.)
// ============================================================

function settingRow({ id, iconName, title, sub = '', end = '' }) {
  return `
    <div class="row setting" id="${id}">
      <span class="badge small plain">${icon(iconName)}</span>
      <span class="row-main"><span class="row-title">${title}</span>
        <span class="row-sub" data-status>${sub}</span></span>
      ${end}
    </div>`;
}

function switchHtml(name, on, disabled = false) {
  return `<input type="checkbox" class="switch" role="switch" data-switch="${name}" ${on ? 'checked' : ''} ${disabled ? 'disabled' : ''}>`;
}

function actionRow(name, iconName, title, sub = '') {
  return `
    <button type="button" class="row setting" data-action="${name}">
      <span class="badge small plain">${icon(iconName)}</span>
      <span class="row-main"><span class="row-title">${title}</span>
        <span class="row-sub" data-status>${sub}</span></span>
    </button>`;
}

async function settingsScreen() {
  const items = await getAllItems();
  const photos = items.filter(item => item.photo instanceof Blob).length;
  const last = syncSetting('syncLast');

  const pushAvailable = pushSupported();
  const pushIsOn = pushAvailable && pushOn() && (nativeApp() || Notification.permission === 'granted');
  const summaryIsOn = notificationsSupported() && dailySummaryOn() && Notification.permission === 'granted';

  const general = [
    settingRow({ id: 'set-sync', iconName: 'sync', title: TEXT.syncTitle,
      sub: syncOn() ? (last ? TEXT.syncLast(timeAgo(last)) : TEXT.syncNever) : '',
      end: switchHtml('sync', syncOn()) }),
    settingRow({ id: 'set-push', iconName: 'bell', title: TEXT.pushTitle,
      sub: pushAvailable ? '' : TEXT.notifyUnsupported, end: switchHtml('push', pushIsOn, !pushAvailable) }),
    settingRow({ id: 'set-summary', iconName: 'sparkle', title: TEXT.notifyTitle,
      sub: notificationsSupported() ? '' : TEXT.notifyUnsupported, end: switchHtml('summary', summaryIsOn, !notificationsSupported()) }),
  ];
  if (pushIsOn) general.push(actionRow('push-test', 'phone', TEXT.notifyTest));

  const [tips, journal] = await Promise.all([tipsSettingsHtml(), journalSettingsHtml()]);
  return `
    ${rowList(general)}
    ${tips}
    ${journal}
    <p class="footnote">${TEXT.itemCounts(items.length, photos)} · גרסה ${APP_VERSION} · ${nativeApp() ? 'אפליקציה' : window.Capacitor ? 'אפליקציה (בלי חיבור לטלפון)' : 'דפדפן'}</p>
  `;
}

function setupSettings() {
  const statusOf = element => element.closest('.setting').querySelector('[data-status]');

  document.querySelectorAll('[data-switch]').forEach(box => {
    box.addEventListener('change', async () => {
      const status = statusOf(box);
      const on = box.checked;
      try {
        if (box.dataset.switch === 'sync') {
          try { on ? localStorage.removeItem('syncOff') : localStorage.setItem('syncOff', 'yes'); } catch { /* not important */ }
          if (on) {
            status.textContent = TEXT.working;
            status.textContent = (await syncNow()) === 'ok' ? TEXT.syncLast(TEXT.justNow) : TEXT.syncNoServer;
          } else {
            status.textContent = '';
          }
        }
        if (box.dataset.switch === 'push') {
          status.textContent = on ? TEXT.working : '';
          if (on) await turnOnPush(); else await turnOffPush();
          status.textContent = '';
        }
        if (box.dataset.switch === 'tips') await changeTipsSetting(on);
        if (box.dataset.switch.startsWith('journal-')) {
          await changeJournalSetting(box.dataset.switch, on);
        }
        if (box.dataset.switch === 'summary') {
          if (on) {
            if (await Notification.requestPermission() !== 'granted') throw new Error(TEXT.notifyBlocked);
            try { localStorage.setItem('dailySummary', 'on'); } catch { /* not important */ }
            turnOnBackgroundCheck();
          } else {
            try { localStorage.removeItem('dailySummary'); } catch { /* not important */ }
            const registration = await navigator.serviceWorker.ready;
            if ('periodicSync' in registration) await registration.periodicSync.unregister('daily-summary');
          }
        }
        haptic();
        if (['push', 'tips'].includes(box.dataset.switch)) showScreen(true);
      } catch (error) {
        box.checked = !on;
        status.textContent = error.message || TEXT.syncNoServer;
      }
    });
  });

  document.querySelectorAll('[data-action]').forEach(button => {
    button.addEventListener('click', async () => {
      const action = button.dataset.action;
      const status = statusOf(button);
      try {
        if (await healthAction(action, status)) return;
        if (await phoneTimeAction(action)) return;
        if (await stravaAction(action, status)) return;
        if (action === 'push-test') {
          status.textContent = TEXT.working;
          const result = await postToServer('/push/test', {});
          status.textContent = result.ok ? TEXT.notifyTestSent : TEXT.syncNoServer;
          return;
        }
      } catch (error) {
        status.textContent = error.message || TEXT.syncNoServer;
      }
    });
  });
}
