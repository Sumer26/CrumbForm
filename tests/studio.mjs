import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { cakes, labels, remixURL } from '../js/data/catalog.js';
import { flavours, findFlavour } from '../js/data/flavours.js';
import { flavourPalettes, getFlavourPalette } from '../js/data/flavour-palettes.js';
import { initial, colours, choices, dripColours, defaultAppearance } from '../js/config.js';
import { contrast, writingColour } from '../js/lettering.js';
import { calculatePrice, PRICING } from '../js/cake-pricing.js';

const assets = new URL('../assets/', import.meta.url);
const checkArt = slug => assert(existsSync(new URL(slug + '.webp', assets)), slug);
assert.equal(cakes.length, 17);
assert.equal(new Set(cakes.map(c => c[1])).size, cakes.length);

for (const cake of cakes) {
  const [name, slug, category, , icingColour, pipingColour, tiers, finish = 'Piping'] = cake;
  checkArt(slug);
  assert(labels[category], name);
  assert(choices.finish.includes(finish) && choices.tiers.includes(tiers));
  const url = new URL(remixURL(cake), 'https://example.invalid/');
  const design = JSON.parse(new URLSearchParams(url.hash.slice(1)).get('design'));
  assert.deepEqual(design.appearance, { icingColour, pipingColour });
  assert.equal(design.tiers, tiers);
  assert.equal(design.finish, finish);
}
for (let i = 0; i < 4; i++) checkArt('build-' + i);
assert.equal(flavours.length, 20);
assert.deepEqual(flavours.map(f => f.id).sort(), Object.keys(flavourPalettes).sort());
assert.equal(new Set(flavours.map(f => getFlavourPalette(f.id).accent)).size, flavours.length);
assert.equal(findFlavour('unknown'), null);
let combinations = 0;
for (const { id, price } of flavours) {
  assert(price > 0);
  assert.equal(findFlavour(id).price, price);
  const palette = getFlavourPalette(id);
  for (const value of Object.values(palette.appearance)) assert.match(value, /^#[0-9a-f]{6}$/i);
  const appearance = { ...palette.appearance, messageColour: '' };
  for (const finish of choices.finish) {
    const state = { ...initial, flavour: id, appearance, finish };
    const top = dripColours[finish] ? appearance.dripColour : appearance.icingColour;
    assert(contrast(top, writingColour(state)) >= 4.5, id + ' / ' + finish);
    combinations++;
  }
}
for (const colour of Object.keys(colours)) {
  const automatic = { ...initial, colour, appearance: defaultAppearance };
  assert(contrast(colours[colour], writingColour(automatic)) >= 4.5);
}
assert.equal(writingColour({ ...initial, appearance: { messageColour: '#331424' } }), '#331424');
assert.equal(PRICING.demo, true);
const sample = { ...initial, placements: [] };
assert.equal(calculatePrice(sample).total, 89);
assert.equal(calculatePrice({ ...sample, message: '  ', finish: 'Smooth' }).total, 68);
const decorated = { ...sample, tiers:'Two', finish:'Chocolate drip', placements:[{ type:'Cherries' }] };
const estimate = calculatePrice(decorated);
assert.equal(estimate.total, 167);
assert.equal(estimate.lines.find(row => row.label === '1 × cherry').amount, 2);
for (const flavour of flavours) assert.equal(calculatePrice({ ...decorated, flavour: flavour.id }).total, 167);
console.log('Passed', cakes.length, 'collection remixes,', flavours.length, 'flavours,', combinations, 'automatic writing combinations and itemised estimates.');
