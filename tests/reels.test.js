// The רילס screen: tiles by topic, finished reels hidden. Run: node --test tests/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const { loadApp, plain } = require('./load.js');

const { context } = loadApp(['icons.js', 'sections.js', 'media.js'], {
  JOURNAL_FIELDS: [], rowDateKey: null, escapeHtml: text => String(text ?? ''), TEXT: { nothingHere: '-', untitled: '-' },
});
const reel = (id, reelTopic, more = {}) => ({ id, title: id, group: 'reels', reelStatus: 'done', reelTopic, ...more });
const items = [
  reel('a1', 'ai'), reel('w1', 'watch'), reel('a2', 'ai'), reel('f1', 'food'), reel('a3', 'ai'), reel('f2', 'food'),
  reel('x1', 'no-such-topic'), reel('f3', 'food', { tags: 'עוף, טופל' }), reel('n1', undefined, { reelStatus: 'failed' }),
];

test('topics: biggest first, a single one waits under other, finished and unread ones are left out', () => {
  assert.deepStrictEqual(plain(context.reelTopics(items)).map(([topic, reels]) => [topic, reels.map(r => r.id)]),
    [['ai', ['a1', 'a2', 'a3']], ['food', ['f1', 'f2']], ['other', ['w1', 'x1']]]);
});

test('the main screen has the tiles, the unread reel and the finished one folded; a topic has only its own', () => {
  const main = context.reelsList(items);
  assert.match(main, /#\/group\/reels\/ai/);
  assert.ok(!main.includes('#/item/a1') && main.includes('#/item/n1'));
  assert.ok(main.indexOf('#/item/f3') > main.indexOf('<details'));
  const food = context.reelsList(items, 'food');
  assert.ok(food.includes('#/item/f1') && !food.includes('#/item/f3') && !food.includes('#/item/a1'));
  assert.ok(context.reelsList(items, 'watch').includes('#/item/w1'));   // the last one of its topic
});
