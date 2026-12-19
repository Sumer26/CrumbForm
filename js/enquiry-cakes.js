import { cakes } from './data/catalog.js';
import { getSavedCakes } from './saved-cakes.js';
import { choices, initial, designKey, toppingName } from './config.js';
import {
  cleanPlan,
  servings
} from './cake-pricing.js';

import { findFlavour } from './data/flavours.js';

export function initialiseCakePicker(form) {
  const root = form.querySelector('#enquiry-cake-picker');

  if (!root) {
    throw new Error('The enquiry cake picker container is missing.');
  }

  const savedNames = new Set(getSavedCakes());
  const favourites = cakes.filter(cake => savedNames.has(cake[0]));
  const design = readDesign();

  root.innerHTML = `
    <label class="studio-field" for="enquiry-cake-source">
      Start with
      <select id="enquiry-cake-source" name="cake-source">
        <option value="collection">From our collection</option>
        <option value="favourites">My favourites</option>
        <option value="design">My custom design</option>
      </select>
    </label>

    <div data-cake-panel="collection">
      <label class="studio-field" for="enquiry-collection-cake">
        Choose a cake
        <select
          id="enquiry-collection-cake"
          name="collection-cake"
          required
        >
          <option value="">Select a cake…</option>
        </select>
      </label>

      <figure class="enquiry-cake-preview" hidden>
        <img alt="" loading="lazy">
        <figcaption></figcaption>
      </figure>
    </div>

    <div data-cake-panel="favourites" hidden>
      <p class="enquiry-cake-help">
        Pick the designs to include in your brief.
      </p>
      <div class="enquiry-favourites"></div>
    </div>

    <div data-cake-panel="design" hidden></div>

    <p
      class="enquiry-cake-error"
      role="alert"
      tabindex="-1"
      hidden
    ></p>
  `;

  const source = root.querySelector('#enquiry-cake-source');
  const collection = root.querySelector('#enquiry-collection-cake');
  const preview = root.querySelector('.enquiry-cake-preview');
  const favouriteList = root.querySelector('.enquiry-favourites');
  const designPanel = root.querySelector('[data-cake-panel="design"]');
  const error = root.querySelector('.enquiry-cake-error');

  cakes.forEach(([name]) => {
    collection.add(new Option(name, name));
  });

  if (favourites.length) {
    favourites.forEach(([name, file]) => {
      const label = document.createElement('label');
      label.className = 'enquiry-favourite';

      const input = document.createElement('input');
      input.type = 'checkbox';
      input.name = 'favourite-cakes';
      input.value = name;

      const image = document.createElement('img');
      image.src = `assets/${file}.webp`;
      image.alt = '';
      image.loading = 'lazy';

      const title = document.createElement('span');
      title.textContent = name;

      label.append(input, image, title);
      favouriteList.append(label);
    });
  } else {
    addEmptyState(
      favouriteList,
      'You haven’t saved any cakes yet.',
      'Explore the collection',
      'cakes.html'
    );
  }

  if (design) {
    const heading = document.createElement('p');
    heading.className = 'enquiry-design-title';
    heading.textContent = `${design.icingColour || design.colour} / ${design.shape}`;

    const details = document.createElement('p');
    details.className = 'enquiry-cake-help';
    details.textContent = describeDesign(design);

    const message = document.createElement('p');
    message.className = 'enquiry-cake-help';
    message.textContent = `Cake message: ${design.message || 'None'}`;

    const edit = document.createElement('a');
    edit.className = 'enquiry-cake-link';
    edit.href = 'design.html' + location.hash;
    edit.textContent = 'Edit my design';

    designPanel.append(heading, details, message, edit);
  } else {
    addEmptyState(
      designPanel,
      'You don’t have a saved design in this browser yet.',
      'Create your cake',
      'design.html'
    );
  }

  function selectedFavourites() {
    return [...favouriteList.querySelectorAll('input:checked')]
      .map(input => input.value);
  }

  function updatePanels() {
    root.querySelectorAll('[data-cake-panel]').forEach(panel => {
      const active = panel.dataset.cakePanel === source.value;

      panel.hidden = !active;

      panel.querySelectorAll('input, select').forEach(control => {
        control.disabled = !active;
      });
    });

    clearError();
  }

  function clearError() {
    error.hidden = true;
    error.textContent = '';
  }

  function updatePreview() {
    const cake = cakes.find(item => item[0] === collection.value);

    preview.hidden = !cake;

    if (!cake) return;

    const image = preview.querySelector('img');

    image.src = `assets/${cake[1]}.webp`;
    image.alt = `${cake[0]} cake`;
    preview.querySelector('figcaption').textContent = cake[0];

    form.dispatchEvent(new CustomEvent('reference-changed', { detail: cake[0] }));
  }

  function pickCake(id) {
    const cake = cakes.find(item => item[1] === id);
    if (!cake) return;
    source.value = 'collection';
    collection.value = cake[0];
    updatePanels();
    updatePreview();
  }

  const query = new URLSearchParams(location.search);
  if (query.get('source') === 'favourites' && favourites.length) {
    source.value = 'favourites';
    favouriteList.querySelectorAll('input').forEach(input => { input.checked = true; });
  } else if (
  query.get('source') === 'design' &&
  design
) {

  source.value = 'design';

  if (design.plan) {

    const guests = form.elements.namedItem(
      'studio-guests'
    );

    const n = String(design.plan.guests);

    const original = design.plan;

    guests.add(
      new Option(n, n, true, true)
    );

    guests.onchange = () => {

      design.plan =
        guests.value === n
          ? original
          : null;

      designPanel.querySelector(
        '.enquiry-cake-help'
      ).textContent = describeDesign(design);
    };
  }
}
 else {
    pickCake(query.get('cake'));
  }

  source.addEventListener('change', updatePanels);
  collection.addEventListener('change', updatePreview);
  root.addEventListener('change', clearError);

  updatePanels();

  return {
    pickCake,
    flavour() {
      return source.value === 'design' && design ? findFlavour(design.flavour) : null;
    },
    summary() {
      if (source.value === 'favourites') {
        const names = selectedFavourites();

        return names.length
          ? `Favourites: ${names.join(', ')}`
          : 'Favourites: choose your cakes';
      }

      if (source.value === 'design') {
        return design
          ? `My design: ${describeDesign(design)} Writing: ${
              design.message || 'None'
            }.`
          : 'My design: no saved design yet';
      }

      return collection.value
        ? `Collection: ${collection.value}`
        : 'Collection: choose a cake';
    },

    validate() {
      let message = '';

      if (source.value === 'collection' && !collection.value) {
        message = 'Please choose a cake from the collection.';
      }

      if (source.value === 'favourites' && !selectedFavourites().length) {
        message = favourites.length
          ? 'Please select at least one favourite.'
          : 'Save a cake from the collection, or choose another starting point.';
      }

      if (source.value === 'design' && !design) {
        message = 'Create a cake design first, or choose another starting point.';
      }

      if (!message) {
        clearError();
        return true;
      }

      error.textContent = message;
      error.hidden = false;
      error.focus();

      return false;
    }
  };
}

function readDesign() {
  try {
    const shared = new URLSearchParams(location.hash.slice(1)).get('design');
    const saved = JSON.parse(shared || localStorage.getItem(designKey));

    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) {
      return null;
    }

    const valid = Object.entries(choices).every(([key, options]) =>
      options.includes(saved[key])
    );

    if (!valid) return null;

    return {
      ...initial,
      plan: cleanPlan(saved.plan),
      flavour: findFlavour(saved.flavour)?.id || '',
      icingColour: /^#[0-9a-f]{6}$/i.test(saved.appearance?.icingColour) ? saved.appearance.icingColour : '',
      placements: Array.isArray(saved.placements)
        ? saved.placements.slice(0, 60).filter(item => item && choices.topping.includes(item.type) && item.type !== 'None')
        : [],
      ...Object.fromEntries(
        Object.keys(choices).map(key => [key, saved[key]])
      ),
      message: typeof saved.message === 'string'
        ? saved.message.slice(0, 28)
        : ''
    };
  } catch {
    return null;
  }
}

function describeDesign(design) {
  const counts = new Map();
  for (const { type } of design.placements) counts.set(type, (counts.get(type) || 0) + 1);
  return [
    ...(design.plan
  ? [
      servings(design).label +
      ' incl. ' +
      servings(design).count +
      ' kitchen cake(s)'
    ]
  : []),
    (design.tiers === 'Two' ? 'Two-tier ' : 'Single-tier ') + design.shape.toLowerCase(),
    (design.icingColour || design.colour) + ' icing',
    design.finish.toLowerCase(),
    ...Array.from(counts, ([name, n]) => n + ' × ' + toppingName(name, n))
  ].join(', ') + '.';
}

function addEmptyState(container, message, linkText, href) {
  const paragraph = document.createElement('p');
  paragraph.className = 'enquiry-cake-help';
  paragraph.textContent = message;

  const link = document.createElement('a');
  link.className = 'enquiry-cake-link';
  link.href = href;
  link.textContent = linkText;

  container.append(paragraph, link);
}
