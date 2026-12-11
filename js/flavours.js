import { money } from './config.js';
import { getFlavourPalette } from './data/flavour-palettes.js';
import {
  flavours,
  findFlavour,
  saveFlavour,
  savedFlavour
} from './data/flavours.js';

const list = document.getElementById('menu-list');

if (list) {
  const switches = [...document.querySelectorAll('[data-menu]')];
  let selected = savedFlavour()?.id || '';

  let category = findFlavour(selected)?.category ||
    switches.find(button => button.classList.contains('selected'))
      ?.dataset.menu || 'cream';

  const selection = document.createElement('div');
  selection.className = 'flavour-selection';

  selection.innerHTML = `
    <div>
      <p class="flavour-selection__label">YOUR PALETTE</p>
      <p class="flavour-selection__name" role="status"></p>
    </div>
    <div class="flavour-samples"></div>
    <a class="flavour-selection__link">Try in the studio</a>
  `;

  function updateSelection() {
    const flavour = findFlavour(selected);
    const active = list.querySelector('button[aria-pressed="true"]');
    if (!flavour || !active) {
      selection.remove();
      return;
    }

    const palette = getFlavourPalette(selected);
    const samples = selection.querySelector('.flavour-samples');
    selection.querySelector('.flavour-selection__name').textContent = palette.name;

    samples.replaceChildren(...['Icing', 'Piping', 'Drip', 'Writing'].map(label => {
      const colour = palette.appearance[label === 'Writing' ? 'messageColour' : label.toLowerCase() + 'Colour'];
      const chip = document.createElement('span');
      chip.style.setProperty('--sample', colour);
      chip.textContent = label;
      chip.title = label + ' · ' + colour;
      return chip;
    }));

    const link = selection.querySelector('a');
    link.setAttribute('aria-label', 'Design a cake with ' + flavour.name);
    link.href = 'design.html?flavour=' + encodeURIComponent(flavour.id);
    active.after(selection);
  }

  function render() {
    const matches = flavours.filter(item => item.category === category);

    list.replaceChildren();

    matches.forEach((flavour, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'menu-row flavour-choice';
      button.style.setProperty('--sample', getFlavourPalette(flavour.id).accent);
      button.setAttribute('aria-pressed', String(selected === flavour.id));

      const number = document.createElement('span');
      number.className = 'menu-count';
      number.setAttribute('aria-hidden', 'true');
      number.textContent = String(index + 1).padStart(2, '0');

      const name = document.createElement('span');
      name.className = 'menu-name';
      name.textContent = flavour.name;

      const price = document.createElement('span');
      price.className = 'menu-price';
      price.textContent = money.format(flavour.price);

      const mark = document.createElement('span');
      mark.className = 'flavour-choice__mark';
      mark.setAttribute('aria-hidden', 'true');
      mark.textContent = selected === flavour.id ? '✓' : '+';

      button.append(number, name, price, mark);

      button.addEventListener('click', () => {
        selected = flavour.id;
        saveFlavour(selected);

        // Update in place so keyboard focus stays on the selected row.
        list.querySelectorAll('button.flavour-choice').forEach((row, rowIndex) => {
          const active = matches[rowIndex].id === selected;

          row.setAttribute('aria-pressed', String(active));
          row.querySelector('.flavour-choice__mark').textContent =
            active ? '✓' : '+';
        });

        updateSelection();
      });

      list.append(button);
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        button.animate(
          [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
          {
            duration: 340, delay: Math.min(index, 6) * 25,
            easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards'
          }
        );
      }
    });

    switches.forEach(button => {
      const active = button.dataset.menu === category;

      button.classList.toggle('selected', active);
      button.setAttribute('aria-pressed', String(active));
    });

    updateSelection();
  }

  switches.forEach(button => {
    button.addEventListener('click', () => {
      category = button.dataset.menu;
      render();
    });
  });

  render();
}
