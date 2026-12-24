// Questions and little messages (tips.js): what each answer shows, and which recipe a card fits. Made-up cards.

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./load.js');

const { context: t } = loadApp(['icons.js', 'tips.js'], {
  escapeHtml: text => String(text ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'),
});
const CARD = { id: 'x', kind: 'question', title: 'כותרת <b>', body: 'שאלה?', steps: ['צעד ראשון'], note: 'הערה',
  link: { url: 'https://example.com/a', label: 'סרטון' }, needs: null, answer: null };

test('a question has one tap for yes and one for no, and the steps only after no', () => {
  const asked = t.tipHtml(CARD);
  assert.equal(asked.match(/data-tip-answer/g).length, 2);
  assert.ok(!asked.includes('צעד ראשון') && asked.includes('&lt;b>'));
  const no = t.tipHtml({ ...CARD, answer: 'no' });
  assert.ok(no.includes('צעד ראשון') && no.includes('href="https://example.com/a"') && no.includes('data-tip-answer="done"'));
  assert.ok(!t.tipHtml({ ...CARD, answer: 'yes' }).includes('צעד ראשון'));
});

test('a no that needs something waits, and opens on its recipe', () => {
  const card = { ...CARD, answer: 'no', needs: { what: 'גבינה', match: ['גבינה'], not: ['תנור'] } };
  assert.ok(!t.tipHtml(card).includes('צעד ראשון') && t.tipHtml(card).includes('גבינה'));
  assert.ok(t.tipHtml(card, true).includes('צעד ראשון'));
  assert.ok(!t.tipHtml(card, 'fold').includes('צעד ראשון') && t.tipHtml(card, 'fold').includes('data-tip-open'));
  assert.equal(t.tipFits(card.needs, { title: 'כריך', ingredients: '100 גרם גבינה' }), true);
  assert.equal(t.tipFits(card.needs, { title: 'כריך', ingredients: '100 גרם גבינה', steps: 'תנור חם' }), false);
  assert.equal(t.tipFits(card.needs, { title: 'סלט' }), false);
  assert.equal(t.tipFits(null, { title: 'סלט' }), false);
});

test('a message has nothing to answer, and only https links are shown', () => {
  const message = t.tipHtml({ ...CARD, kind: 'message', link: { url: 'javascript:alert(1)', label: 'x' } });
  assert.ok(!message.includes('data-tip-answer') && !message.includes('javascript:'));
});
