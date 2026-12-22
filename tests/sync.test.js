// Sync and merge: the rules that keep notes from getting lost (backup.js, sync.js, db.js)

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp, plain } = require('./load.js');

// ---------- planMerge ----------

const { context: merge } = loadApp(['backup.js']);
const side = (items = [], deleted = [], groups = []) => ({ items, deleted, groups });
const plan = (local, theirs) => plain(merge.planMerge(local, theirs));

test('a note that is only there is added, one that is only here stays', () => {
  const found = plan(side([{ id: 'mine', updatedAt: 5 }]), side([{ id: 'theirs', updatedAt: 5 }]));
  assert.deepEqual(found.putItems.map(x => x.id), ['theirs']);
  assert.deepEqual(found.removeItems, []);
});

test('the newer version wins; the same or an older one changes nothing', () => {
  const here = side([{ id: 'a', title: 'here', updatedAt: 10 }]);
  assert.equal(plan(here, side([{ id: 'a', title: 'there', updatedAt: 11 }])).putItems[0].title, 'there');
  assert.equal(plan(here, side([{ id: 'a', title: 'there', updatedAt: 10 }])).changes, 0);
  assert.equal(plan(here, side([{ id: 'a', title: 'there', updatedAt: 9 }])).changes, 0);
});

test('a deletion there removes the note here, unless it was edited here later', () => {
  const gone = [{ id: 'a', deletedAt: 10 }];
  assert.deepEqual(plan(side([{ id: 'a', updatedAt: 9 }]), side([], gone)).removeItems, ['a']);
  assert.deepEqual(plan(side([{ id: 'a', updatedAt: 11 }]), side([], gone)).removeItems, []);
});

test('a note deleted here does not come back, unless it was edited there later', () => {
  const here = side([], [{ id: 'a', deletedAt: 10 }]);
  assert.equal(plan(here, side([{ id: 'a', updatedAt: 9 }])).putItems.length, 0);
  assert.equal(plan(here, side([{ id: 'a', updatedAt: 11 }])).putItems.length, 1);
});

test('a photo and recordings from here stay when the other copy came without them', () => {
  const here = side([{ id: 'a', updatedAt: 1, photo: 'P', voices: ['V'] }]);
  const kept = plan(here, side([{ id: 'a', updatedAt: 2 }])).putItems[0];
  assert.deepEqual([kept.photo, kept.voices], ['P', ['V']]);
  const removed = plan(here, side([{ id: 'a', updatedAt: 2, photo: null, voices: [] }])).putItems[0];
  assert.deepEqual([removed.photo, removed.voices], [null, []]);
});

test('groups follow the same rules, and the later deletion date is kept', () => {
  const found = plan(side([], [{ id: 'x', deletedAt: 3 }], [{ id: 'g-1', updatedAt: 1 }]),
                     side([], [{ id: 'x', deletedAt: 7 }, { id: 'g-1', deletedAt: 2 }], [{ id: 'g-2', updatedAt: 1 }]));
  assert.deepEqual([found.putGroups.map(g => g.id), found.removeGroups], [['g-2'], ['g-1']]);
  assert.equal(found.deleted.find(d => d.id === 'x').deletedAt, 7);
});

// ---------- One round with the server ----------

// A device with these notes, talking to a pretend server. Sync is off until the test calls runSync.
function device({ items = [], groups = [], deleted = [], answer } = {}) {
  const store = { items: new Map(items.map(x => [x.id, x])), groups: new Map(groups.map(x => [x.id, x])),
                  deleted: new Map(deleted.map(x => [x.id, x])) };
  const sent = [];
  const app = loadApp(['backup.js', 'sync.js'], {
    uploadPendingPhotos: async () => {}, loadGroups: async () => {}, showScreen: () => {}, creamiSheetOpen: () => false,
    withoutFlag: ({ custom, ...rest }) => rest,
    getAllItems: async () => [...store.items.values()], getCustomGroups: async () => [...store.groups.values()],
    getDeletedRecords: async () => [...store.deleted.values()],
    putItem: async x => { store.items.set(x.id, x); }, removeItemRecord: async id => { store.items.delete(id); },
    saveCustomGroup: async x => { store.groups.set(x.id, x); }, removeGroupRecord: async id => { store.groups.delete(id); },
    getItemsInGroup: async id => [...store.items.values()].filter(x => x.group === id),
    updateItem: async (id, changes) => { store.items.set(id, { ...store.items.get(id), ...changes }); },
    rememberDeleted: async (id, deletedAt) => { store.deleted.set(id, { id, deletedAt }); },
    fetch: async (url, options) => {
      assert.ok(url.startsWith('http://test.invalid/'), url);
      if (!answer) throw new Error('offline');
      const body = JSON.parse(options.body);
      sent.push(body);
      return { ok: true, json: async () => answer(body) };
    },
  });
  const setting = name => Number(app.localStorage.getItem(name)) || 0;
  // sync.js tries once by itself when it loads; wait for it and start clean
  const ready = app.run('syncRunning').then(() => {
    for (const name of ['syncMark', 'syncSeq', 'syncLast']) app.localStorage.removeItem(name);
    sent.length = 0;
  });
  return { ...app, store, sent, setting, ready };
}
const quiet = body => ({ seq: body.since, before: body.since, changes: [] });

test('only what changed since the last sync is sent, with the version it started from', async () => {
  const d = device({ answer: quiet, items: [
    { id: 'old', updatedAt: 50 }, { id: 'edited', updatedAt: 150, syncBase: 90 },
    { id: 'from-server', updatedAt: 160, syncBase: 160 }, { id: 'new', updatedAt: 170 },
  ], deleted: [{ id: 'g-1', deletedAt: 180 }, { id: 'note', deletedAt: 20 }] });
  await d.ready;
  const changes = plain(await d.context.localChangesSince(100));
  assert.deepEqual(changes.map(c => [c.kind, c.id, c.base, !!c.deleted]),
    [['item', 'edited', 90, false], ['item', 'new', undefined, false], ['group', 'g-1', undefined, true]]);
  assert.equal('syncBase' in changes[0].data, false);
  assert.equal((await d.context.localChangesSince(0)).length, 6);   // a full resend sends everything
});

test("the server's note is saved, marked as the server's version, and not sent back", async () => {
  const d = device({ answer: body => ({ seq: 7, before: 7, changes: body.since < 7
    ? [{ kind: 'item', id: 'a', updatedAt: 40, data: { id: 'a', title: 'x', updatedAt: 40 } }] : [] }) });
  await d.ready;
  d.store.items.clear();
  assert.equal(await d.context.runSync(), 'ok');
  assert.equal(d.store.items.get('a').syncBase, 40);
  assert.equal(d.setting('syncSeq'), 7);
  await d.context.runSync();
  assert.deepEqual([d.sent.at(-1).since, d.sent.at(-1).changes], [7, []]);
});

test('offline: nothing is marked as sent, so it goes next time', async () => {
  const d = device({ items: [{ id: 'a', updatedAt: 150 }] });
  await d.ready;
  d.localStorage.setItem('syncMark', '100');
  d.localStorage.setItem('syncSeq', '5');
  assert.equal(await d.context.runSync(), 'offline');
  assert.deepEqual([d.setting('syncMark'), d.setting('syncSeq')], [100, 5]);
  assert.equal(d.store.items.size, 1);
});

test('a server restored from a backup: everything is sent and asked for again', async () => {
  const d = device({ answer: () => ({ seq: 3, before: 3, changes: [] }), items: [{ id: 'a', updatedAt: 1 }] });
  await d.ready;
  d.localStorage.setItem('syncMark', '100');
  d.localStorage.setItem('syncSeq', '50');
  await d.context.runSync();
  assert.deepEqual([d.setting('syncMark'), d.setting('syncSeq')], [0, 0]);
  await d.context.runSync();
  assert.deepEqual([d.sent.at(-1).since, d.sent.at(-1).changes.map(c => c.id)], [0, ['a']]);
});

test("a group deleted elsewhere: its notes move to לא ממוין, they aren't deleted", async () => {
  const d = device({ groups: [{ id: 'g-1', updatedAt: 1 }], items: [{ id: 'a', group: 'g-1', updatedAt: 1 }],
    answer: () => ({ seq: 2, before: 0, changes: [{ kind: 'group', id: 'g-1', updatedAt: 9, deleted: true }] }) });
  await d.ready;
  await d.context.runSync();
  assert.equal(d.store.items.get('a').group, 'inbox');
  assert.equal(d.store.groups.size, 0);
});
