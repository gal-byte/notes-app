// Discover (discover.js): the order works are shown in, and what a card holds. Made-up works.

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./load.js');

const { context: d } = loadApp(['icons.js', 'discover.js'], {
  escapeHtml: text => String(text ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'),
});
const work = (id, archive) => ({ id, archive, title: `t${id}`, img: `https://x/${id}.jpg`, link: `https://x/${id}`, shape: 1 });
const WORKS = ['a', 'b', 'c'].flatMap(name => [1, 2, 3].map(n => work(name + n, name)));

test('new works first, one from each archive before a second one', () => {
  for (let i = 0; i < 20; i++) {
    const order = d.discoverOrder(WORKS, ['a1', 'b1', 'c1']);
    assert.equal(order.length, 9);
    assert.equal(new Set(order.slice(0, 3).map(w => w.archive)).size, 3);
    assert.deepEqual([...order.slice(6).map(w => w.id)].sort(), ['a1', 'b1', 'c1']);
  }
});

test("what was shown is remembered for today's batch only", () => {
  d.rememberSeen(1, [WORKS[0]]);
  d.rememberSeen(1, [WORKS[1]]);
  assert.deepEqual([...d.seenWorks(1)], ['a1', 'a2']);
  assert.equal(d.seenWorks(2).length, 0);
});

test('a card links to the work, tells the archive nothing, and escapes names', () => {
  const html = d.discoverHtml([{ ...work('q', '<b>x'), title: '"y' }]);
  assert.ok(html.includes('href="https://x/q"') && html.includes('referrerpolicy="no-referrer"') && html.includes('noreferrer'));
  assert.ok(!html.includes('<b>x') && html.includes('&quot;y'));
});
