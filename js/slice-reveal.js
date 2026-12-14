import { findFlavour } from './data/flavours.js';
import { getInterior } from './data/cake-interiors.js';

export function createSliceReveal(
  toolbar,
  getState,
  { host, getScene, rotate }
) {
  const entry = document.createElement('div');
  entry.className = 'slice-entry';

  entry.innerHTML = `
    <div>
      <span class="slice-eyebrow">BEYOND THE ICING</span>
      <p>Your cake. A closer look.</p>
      <small id="slice-availability"></small>
    </div>

    <button
      type="button"
      class="slice-launch"
      aria-haspopup="dialog"
      aria-describedby="slice-availability"
    >
      Explore inside
      <span aria-hidden="true">◔</span>
    </button>
  `;

  toolbar.before(entry);

  const launch = entry.querySelector('button');
  const dialog = document.createElement('dialog');

  dialog.className = 'slice-dialog slice-live';
  dialog.setAttribute('aria-labelledby', 'slice-title');

  dialog.innerHTML = `
    <button
      type="button"
      class="slice-close"
      aria-label="Close slice reveal"
      autofocus
    >×</button>

    <div class="slice-layout">
      <div class="slice-stage">
        <div class="slice-stage-head">
          <span class="slice-eyebrow">
            YOUR DESIGN, INSIDE & OUT
          </span>
          <span class="slice-tier"></span>
        </div>

        <div class="slice-art"></div>

        <p class="slice-interaction">
          Drag the cake to rotate · Scroll to zoom
        </p>

        <div class="slice-scrub">
          <div>
            <label for="slice-distance">
              Open your cake
            </label>

            <button type="button" class="slice-return">
              Return slice
            </button>
          </div>

          <input
            id="slice-distance"
            type="range"
            min="0"
            max="100"
            value="0"
            aria-label="Slice separation"
          >

          <div class="slice-endpoints">
            <span>Whole</span>
            <span>Revealed</span>
          </div>
        </div>
      </div>

      <div class="slice-copy">
        <span class="slice-eyebrow">THE INSIDE STORY</span>

        <h2 id="slice-title">
          Every layer.<br>
          <em>Still yours.</em>
        </h2>

        <p class="slice-select-label">
          Your selected flavour
        </p>

        <h3 class="slice-flavour-name"></h3>
        <p class="slice-description"></p>

        <div class="slice-parts"></div>

        <p class="slice-note">
          The exterior is your actual studio design, including
          its tiers, colours, piping, decorations and message.
          Interior layers are an illustrative interpretation
          of the selected flavour.
        </p>

        <p class="slice-feedback" role="status"></p>
      </div>
    </div>
  `;

  document.body.append(dialog);

  const $ = selector => dialog.querySelector(selector);
  const range = $('input');

  const reduced = matchMedia(
    '(prefers-reduced-motion: reduce)'
  );

  let progress = 0;
  let frame = 0;
  let busy = false;
  let available = false;

  let placeholder;
  let homeParent;
  let homeNext;
  let currentScene;

  function position(value) {
    progress = Math.max(0, Math.min(1, value));

    currentScene?.setSlice?.(progress);

    range.value = String(Math.round(progress * 100));

    range.setAttribute(
      'aria-valuetext',
      `${Math.round(progress * 100)} percent separated`
    );

    $('.slice-return').textContent = progress > .5
      ? 'Return slice'
      : 'Reveal slice';
  }

  function animateSlice(to) {
    cancelAnimationFrame(frame);

    if (reduced.matches) {
      position(to);
      return Promise.resolve();
    }

    const from = progress;
    const start = performance.now();

    return new Promise(resolve => {
      function tick(now) {
        const t = Math.min(1, (now - start) / 1300);
        const eased = t * t * (3 - 2 * t);

        position(from + (to - from) * eased);

        if (t < 1 && dialog.open) {
          frame = requestAnimationFrame(tick);
        } else {
          resolve();
        }
      }

      frame = requestAnimationFrame(tick);
    });
  }

  async function travel(from, to, reverse = false) {
    if (reduced.matches || !from.width || !to.width) return;

    const transform = `
      translate(
        ${from.left - to.left}px,
        ${from.top - to.top}px
      )
      scale(
        ${from.width / to.width},
        ${from.height / to.height}
      )
    `;

    const frames = [
      { transform },
      { transform: 'none' }
    ];

    const animation = host.animate(
      reverse ? frames.reverse() : frames,
      {
        duration: 850,
        easing: 'cubic-bezier(.22,1,.36,1)',
        fill: 'both'
      }
    );

    try {
      await animation.finished;
    } catch {
      // A cancelled transition should still allow cleanup.
    }

    animation.cancel();
  }

  function restore() {
    cancelAnimationFrame(frame);
    currentScene?.endSlice?.();

    if (placeholder?.isConnected) {
      placeholder.replaceWith(host);
    } else if (homeParent) {
      homeParent.insertBefore(
        host,
        homeNext?.parentNode === homeParent ? homeNext : null
      );
    }

    currentScene?.resize?.();

    dialog.classList.remove('is-arriving', 'is-leaving');

    busy = false;
    launch.focus({ preventScroll: true });
  }

  async function close() {
    if (busy || !dialog.open) return;

    busy = true;
    range.disabled = true;
    $('.slice-return').disabled = true;

    if (available) {
      await animateSlice(0);
    }

    currentScene?.endSlice?.();
    dialog.classList.add('is-leaving');

    await travel(
      placeholder.getBoundingClientRect(),
      host.getBoundingClientRect(),
      true
    );

    dialog.close();
  }

  launch.addEventListener('click', async () => {
    const state = getState();
    const flavour = findFlavour(state.flavour);

    if (busy || state.shape !== 'Round' || !flavour) return;

    busy = true;
    currentScene = getScene();

    homeParent = host.parentNode;
    homeNext = host.nextSibling;

    const origin = host.getBoundingClientRect();

    // Preserve the studio layout while its live canvas is in the dialog.
    placeholder = document.createElement('div');
    placeholder.style.height = `${origin.height}px`;
    placeholder.setAttribute('aria-hidden', 'true');

    host.before(placeholder);
    $('.slice-art').append(host);

    const profile = getInterior(flavour);

    $('.slice-flavour-name').textContent = flavour.name;

    $('.slice-tier').textContent = state.tiers === 'Two'
      ? 'Both tiers · Your complete design'
      : 'Your complete design';

    $('.slice-description').textContent =
      flavour.category === 'dry'
        ? 'The crumb and finish of your selected flavour.'
        : 'Sponge, filling and cream, revealed through every tier.';

    $('.slice-parts').replaceChildren(
      ...profile.parts.map(part => {
        const row = document.createElement('div');
        const swatch = document.createElement('i');
        const label = document.createElement('span');

        swatch.style.setProperty('--layer-colour', part.colour);
        label.textContent = part.name;

        row.append(swatch, label);

        return row;
      })
    );

    dialog.classList.add('is-arriving');
    dialog.showModal();

    currentScene?.resize?.();

    // Keep the existing camera angle and cake appearance.
    available = !!currentScene?.beginSlice?.(profile);

    if (!available) {
      rotate();
    }

    range.disabled = !available;
    $('.slice-return').disabled = !available;

    $('.slice-feedback').textContent = available
      ? ''
      : 'Your browser is using the 2D preview. You can rotate this same cake, but the cutaway needs WebGL.';

    $('.slice-interaction').textContent = available
      ? 'Drag the cake to rotate · Scroll to zoom'
      : 'Drag the cake to rotate';

    progress = 0;
    position(0);

    await travel(origin, host.getBoundingClientRect());

    dialog.classList.remove('is-arriving');
    busy = false;

    if (available) {
      animateSlice(1);
    }
  });

  range.addEventListener('input', () => {
    cancelAnimationFrame(frame);
    position(Number(range.value) / 100);
  });

  $('.slice-return').addEventListener('click', () => {
    if (!busy && available) {
      animateSlice(progress > .5 ? 0 : 1);
    }
  });

  $('.slice-close').addEventListener('click', close);

  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    close();
  });

  dialog.addEventListener('close', restore);

  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;

    const rect = dialog.getBoundingClientRect();

    const outside =
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom;

    if (outside) close();
  });

  return {
    update(state) {
      const hasFlavour = !!findFlavour(state.flavour);

      launch.disabled =
        state.shape !== 'Round' || !hasFlavour;

      entry.querySelector('small').textContent =
        state.shape !== 'Round'
          ? 'Choose Round to explore its layers.'
          : !hasFlavour
            ? 'Choose a flavour in the studio first.'
            : 'The same cake, from a different perspective.';
    }
  };
}