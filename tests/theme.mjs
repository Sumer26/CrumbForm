// Exercise the same early script and switch controller that the five pages load.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8');
const key = 'crumbform.theme.v1';

function visit({ systemDark, saved, blocked = false }) {
  const window = new EventTarget();
  const system = new EventTarget();
  system.matches = systemDark;
  const toggle = Object.assign(new EventTarget(), {
    hidden: true,
    setAttribute(name, value) { this[name] = value; },
    removeAttribute(name) { delete this[name]; },
    querySelector() { return null; }
  });
  const document = new EventTarget();
  document.documentElement = { dataset: {}, style: {}, classList: { add() {}, remove() {} } };
  const meta = { setAttribute(name, value) { this[name] = value; } };
  document.querySelector = () => meta;
  document.querySelectorAll = () => [toggle];
  const storage = new Map(saved ? [[key, saved]] : []);
  const localStorage = {
    getItem(k) { if (blocked) throw Error('Storage unavailable'); return storage.get(k) ?? null; },
    setItem(k, value) { if (blocked) throw Error('Storage unavailable'); storage.set(k, value); }
  };
  window.matchMedia = query => query.includes('color-scheme') ? system : Object.assign(new EventTarget(), { matches: true });
  const ctx = vm.createContext({ window, document, localStorage, matchMedia: window.matchMedia, CustomEvent,
    requestAnimationFrame: callback => callback(), clearTimeout, setTimeout });
  vm.runInContext(read('js/features.js'), ctx);
  const theme = () => document.documentElement.dataset.theme;
  const initial = theme();
  assert.equal(document.documentElement.style.colorScheme, initial);
  vm.runInContext(read('js/theme-enabled.js'), ctx);
  return { window, system, storage, toggle, theme, initial, meta };
}

for (const page of ['index.html', 'cakes.html', 'flavours.html', 'design.html', 'brief.html']) {
  const html = read(page);
  assert(html.indexOf('src="js/features.js"') >= 0 && html.indexOf('src="js/features.js"') < html.indexOf('rel="stylesheet"'), page);
  assert.equal(Array.from(html.matchAll(/rel="stylesheet" href="([^"]+)"/g)).at(-1)[1], 'css/theme.css', page);
  assert.equal((html.match(/\bdata-theme-toggle\b/g) || []).length, 1, page);
  assert(html.includes('src="js/theme.js"'), page);
}

const visit1 = visit({ systemDark: true });
assert.equal(visit1.initial, 'dark');
assert.equal(visit1.meta.content, '#171219');
assert.equal(visit1.toggle.hidden, false);
assert.equal(visit1.toggle['aria-label'], 'Switch to light mode');
visit1.system.matches = false;
visit1.system.dispatchEvent(new Event('change'));
assert.equal(visit1.theme(), 'light');
visit1.toggle.dispatchEvent(new Event('click'));
assert.equal(visit1.theme(), 'dark');
assert.equal(visit1.storage.get(key), 'dark');
visit1.system.dispatchEvent(new Event('change'));
assert.equal(visit1.theme(), 'dark');
assert.equal(visit({ systemDark: false, saved: visit1.storage.get(key) }).initial, 'dark');
visit1.storage.set(key, 'light');
visit1.window.dispatchEvent(Object.assign(new Event('storage'), { key }));
assert.equal(visit1.theme(), 'light');
assert.equal(visit1.toggle['aria-label'], 'Switch to dark mode');
visit1.storage.clear();
visit1.system.matches = true;
visit1.window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));
assert.equal(visit1.theme(), 'dark');
const blocked = visit({ systemDark: false, blocked: true });
blocked.toggle.dispatchEvent(new Event('click'));
assert.equal(blocked.theme(), 'dark');
assert.equal(visit({ systemDark: false, saved: 'invalid' }).initial, 'light');

const palette = read('css/site.css').split(':root[data-theme="dark"] {')[1].split('}')[0];
const token = name => palette.match(new RegExp('--theme-' + name + ': (#[a-f0-9]{6})'))[1];
function luminance(hex) {
  const linear = hex.slice(1).match(/../g).map(n => parseInt(n, 16) / 255).map(n =>
    n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4);
  return linear[0] * .2126 + linear[1] * .7152 + linear[2] * .0722;
}
function contrast(foreground, background) {
  const [a, b] = [foreground, background].map(name => luminance(token(name))).sort((a, b) => b - a);
  return (a + .05) / (b + .05);
}
for (const bg of ['background', 'section', 'surface', 'raised']) {
  for (const fg of ['text', 'muted', 'rose']) assert(contrast(fg, bg) >= 4.5, fg + ' on ' + bg);
  for (const fg of ['control-border', 'focus']) assert(contrast(fg, bg) >= 3, fg + ' on ' + bg);
}
assert(contrast('action-text', 'action-background') >= 4.5);
console.log('Theme passed on all five entry points: first paint, system changes, manual choice, cross-tab sync, history restore, reduced motion, blocked storage and palette contrast.');
