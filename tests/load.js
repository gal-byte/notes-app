// Loads the app's plain <script> files into a box of their own, so tests can call their functions.
// Nothing real is touched: no browser, no network (fetch must be given by the test), made-up notes only.

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');

function loadApp(files, extra = {}) {
  const kept = new Map([['testServer', 'http://test.invalid']]);
  const localStorage = {
    getItem: key => (kept.has(key) ? kept.get(key) : null),
    setItem: (key, value) => kept.set(key, String(value)),
    removeItem: key => kept.delete(key),
  };
  const nothing = () => {};
  const context = vm.createContext({
    console, URL, URLSearchParams, Blob, AbortSignal, structuredClone, crypto: globalThis.crypto,
    localStorage,
    location: { hash: '#/home' },
    navigator: { userAgent: 'test' },
    history: { state: null },
    document: { addEventListener: nothing, querySelector: () => null, getElementById: () => null, visibilityState: 'hidden' },
    window: { addEventListener: nothing },
    setTimeout: nothing, clearTimeout: nothing, setInterval: nothing,
    fetch: () => Promise.reject(new Error('no network in tests')),
    ...extra,
  });
  for (const file of files) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), context, { filename: file });
  }
  return {
    context, localStorage,
    run: code => vm.runInContext(code, context),        // also reaches the files' const / let
  };
}

// Objects made inside the box have their own Object, so compare plain copies
const plain = value => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)));

module.exports = { loadApp, plain, ROOT };
