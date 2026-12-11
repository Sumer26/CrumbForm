// A static-site smoke test that also catches case errors on Linux.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { cakes } from '../js/data/catalog.js';

const root = new URL('../', import.meta.url);
const read = file => readFileSync(new URL(file, root), 'utf8');
const pages = ['index.html', 'cakes.html', 'flavours.html', 'design.html', 'brief.html'];
const map = JSON.parse(read('design.html').match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
let checked = 0;

function check(file, reference, base = file) {
  const target = new URL(reference, new URL(base, root));
  assert(reference && !reference.startsWith('/') && target.href.startsWith(root.href),
    file + ' has a non-portable reference ' + reference);
  assert(statSync(target, { throwIfNoEntry: false })?.isFile(), file + ' cannot find ' + reference);
  checked++;
}

for (const file of pages) {
  const html = read(file);
  const ids = Array.from(html.matchAll(/\sid="([^"]+)"/g), m => m[1]);
  assert.equal(new Set(ids).size, ids.length, file + ' has duplicate IDs');
  assert.match(html, /<title>[^<]*Crumbform[^<]*<\/title>/);
  assert.equal((html.match(/<h1\b/g) || []).length, 1, file);
  const links = new Set();
  for (const [, ref] of html.matchAll(/\s(?:src|href)="([^"]*)"/g)) {
    check(file, ref);
    links.add(ref);
    if (ref.startsWith('#')) {
      if (file === 'design.html' && ref === '#estimate') {
        assert.match(read('js/cake-pricing.js'), /panel\.id = 'estimate'/);
      } else {
        assert(ids.includes(ref.slice(1)), file + ' has a broken section ' + ref);
      }
    }
  }
  for (const route of [...pages, 'js/features.js', 'css/crumbform.css']) {
    assert(links.has(route), file + ' is missing ' + route);
  }
  for (const [, tag] of html.matchAll(/(<a\b[^>]*aria-current="page"[^>]*>)/g)) {
    assert(tag.includes('href="' + file + '"'), file + ' marks another page as current');
  }
  for (const [, slug] of html.matchAll(/data-feature="([^"]+)"/g)) {
    assert(cakes.some(cake => cake[1] === slug), 'Missing featured cake ' + slug);
  }
}

for (const filename of readdirSync(new URL('css/', root)).filter(f => f.endsWith('.css'))) {
  const file = 'css/' + filename;
  for (const [, ref] of read(file).matchAll(/url\(\s*['"]?([^'")\s]+)['"]?\s*\)/g)) {
    if (!ref.startsWith('data:')) check(file, ref);
  }
}

for (const filename of readdirSync(new URL('js/', root), { recursive: true })) {
  if (!filename.endsWith('.js') || /^vendor[\\/]/.test(filename)) continue;
  const file = 'js/' + filename;
  const source = read(file);
  for (const [, ref] of source.matchAll(/\b(?:from\s+|import\s*\(?\s*)['"]([^'"]+)['"]/g)) {
    if (ref === 'three') check(file, map.three, 'design.html');
    else if (ref.startsWith('three/addons/')) {
      check(file, ref.replace('three/addons/', map['three/addons/']), 'design.html');
    } else check(file, ref);
  }
  for (const [, ref] of source.matchAll(/(?:script\.src\s*=\s*|\ssrc=)['"]([^'"]+)['"]/g)) {
    if (ref === 'assets/${file}.webp') {
      for (const [, slug] of cakes) check(file, 'assets/' + slug + '.webp', 'index.html');
    } else check(file, ref, 'index.html');
  }
}
console.log('Passed', pages.length, 'pages and', checked, 'local references.');
