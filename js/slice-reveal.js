import {
  flavours,
  findFlavour
} from './data/flavours.js';

import {
  getInterior
} from './data/cake-interiors.js';

import {
  colours,
  dripColours
} from './config.js';

const escape = value => String(value).replace(
  /[&<>"']/g,
  character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]
);

// Project a circular cake into an illustrated perspective.
const point = (angle, depth = 0) => [
  300 + 185 * Math.cos(angle),
  205 + 76 * Math.sin(angle) + depth
];

const arc = (from, to, depth = 0) => Array.from(
  { length: 65 },
  (_, index) => point(
    from + (to - from) * index / 64,
    depth
  )
);

const path = points => (
  `M${points.map(
    coordinates => coordinates.map(
      value => value.toFixed(2)
    ).join(',')
  ).join(' L')} Z`
);

const a = -0.35;
const b = 1.12;
const height = 166;

function illustration(profile, state) {
  const icing =
    state.appearance?.icingColour ||
    colours[state.colour] ||
    colours.Ivory;

  const glaze = dripColours[state.finish]
    ? state.appearance?.dripColour || dripColours[state.finish]
    : icing;

  const bandSizes = profile.bands.length === 2
    ? [0.06, 0.94]
    : [0.26, 0.055, 0.055, 0.26, 0.055, 0.055, 0.26];

  function face(angle) {
    let depth = 0;

    return profile.bands.map((part, index) => {
      const next = depth + height * bandSizes[index];

      const d = path([
        [300, 205 + depth],
        point(angle, depth),
        point(angle, next),
        [300, 205 + next]
      ]);

      depth = next;

      return `
        <g data-part="${part}">
          <path
            d="${d}"
            fill="${profile.parts[part].colour}"
          />
          <path
            d="${d}"
            fill="url(#slice-crumb)"
            opacity="${part === 0 ? '0.34' : '0.06'}"
          />
        </g>
      `;
    }).join('');
  }

  function skirt(from, to) {
    const d = path([
      ...arc(from, to),
      ...arc(to, from, height)
    ]);

    return `
      <path d="${d}" fill="${icing}" />
      <path d="${d}" fill="url(#slice-shade)" />
    `;
  }

  function top(from, to) {
    const d = path([
      [300, 205],
      ...arc(from, to)
    ]);

    return `
      <path d="${d}" fill="${glaze}" />
      <path
        d="${d}"
        fill="url(#slice-toplight)"
        stroke="${glaze}"
        stroke-width="3"
        stroke-linejoin="round"
      />
    `;
  }

  function finish(from, to) {
    if (state.finish === 'Piping') {
      const count = Math.ceil((to - from) * 11);

      return Array.from({ length: count }, (_, index) => {
        const angle =
          from + (index + 0.5) * (to - from) / count;

        const [x, y] = point(angle);

        const piping =
          state.appearance?.pipingColour || icing;

        return `
          <ellipse
            cx="${x}"
            cy="${y - 2}"
            rx="7"
            ry="5"
            fill="${piping}"
            stroke="#6a4c321f"
          />
        `;
      }).join('');
    }

    if (!dripColours[state.finish]) return '';

    const count = Math.ceil((to - from) * 7);

    return Array.from({ length: count }, (_, index) => {
      const angle =
        from + (index + 0.5) * (to - from) / count;

      const [x, y] = point(angle);

      const length =
        12 + (Math.sin(angle * 19) + 1) * 17;

      return `
        <path
          d="M${x - 5},${y}
             Q${x},${y + 8} ${x},${y + length}"
          fill="none"
          stroke="${glaze}"
          stroke-width="7"
          stroke-linecap="round"
        />
      `;
    }).join('');
  }

  return `
    <svg
      viewBox="0 0 720 540"
      role="img"
      aria-label="Illustrated cake cross-section with a removable slice"
    >
      <defs>
        <linearGradient id="slice-shade">
          <stop stop-color="#24170c" stop-opacity="0.22" />
          <stop
            offset="0.6"
            stop-color="#fff"
            stop-opacity="0.05"
          />
          <stop
            offset="1"
            stop-color="#24170c"
            stop-opacity="0.18"
          />
        </linearGradient>

        <linearGradient
          id="slice-toplight"
          x2="0"
          y2="1"
        >
          <stop stop-color="#fff" stop-opacity="0.23" />
          <stop
            offset="1"
            stop-color="#fff"
            stop-opacity="0"
          />
        </linearGradient>

        <pattern
          id="slice-crumb"
          width="19"
          height="17"
          patternUnits="userSpaceOnUse"
        >
          <circle
            cx="4" cy="5" r="1.2"
            fill="#3c251b"
          />
          <circle
            cx="14" cy="11" r="0.8"
            fill="#3c251b"
          />
          <circle
            cx="9" cy="2" r="0.7"
            fill="#fff8e9"
          />
          <path
            d="M2 13l3 1"
            stroke="#fff8e9"
            stroke-width="1.3"
          />
        </pattern>

        <filter id="slice-shadow">
          <feGaussianBlur stdDeviation="10" />
        </filter>
      </defs>

      <ellipse
        cx="332"
        cy="406"
        rx="248"
        ry="75"
        fill="#000"
        opacity="0.14"
        filter="url(#slice-shadow)"
      />

      <ellipse
        cx="325"
        cy="393"
        rx="250"
        ry="93"
        fill="#b9a992"
      />

      <ellipse
        cx="325"
        cy="387"
        rx="250"
        ry="93"
        fill="#eee7db"
      />

      <g class="slice-cut">
        ${face(a)}
        ${face(b)}
      </g>

      <g class="slice-wedge">
        <ellipse
          cx="368"
          cy="375"
          rx="105"
          ry="25"
          fill="#000"
          opacity="0.13"
          filter="url(#slice-shadow)"
        />

        <g class="slice-cut">
          ${face(b)}
        </g>

        ${skirt(0, b)}
        ${top(a, b)}
        ${finish(0, b)}
      </g>

      ${top(b, a + Math.PI * 2)}
      ${skirt(b, Math.PI)}
      ${finish(b, Math.PI)}
    </svg>
  `;
}

export function createSliceReveal(
  toolbar,
  getState,
  applyFlavour
) {
  const entry = document.createElement('div');
  entry.className = 'slice-entry';

  entry.innerHTML = `
    <div>
      <span class="slice-eyebrow">BEYOND THE ICING</span>
      <p>Beauty, all the way through.</p>
      <small id="slice-availability">
        A closer look at your cake’s layers.
      </small>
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

  dialog.className = 'slice-dialog';
  dialog.setAttribute('aria-labelledby', 'slice-title');

  dialog.innerHTML = `
    <button
      type="button"
      class="slice-close"
      aria-label="Close slice reveal"
      autofocus
    >
      ×
    </button>

    <div class="slice-layout">
      <div class="slice-stage">
        <div class="slice-stage-head">
          <span class="slice-eyebrow">THE INSIDE STORY</span>
          <span class="slice-tier"></span>
        </div>

        <div class="slice-art"></div>

        <div class="slice-scrub">
          <div>
            <label for="slice-distance">
              Pull a little closer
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
        <span class="slice-eyebrow">A STUDY IN FLAVOUR</span>

        <h2 id="slice-title">
          Worth a<br><em>closer look.</em>
        </h2>

        <label
          class="slice-select-label"
          for="slice-flavour"
        >
          Explore a flavour
        </label>

        <select id="slice-flavour"></select>

        <p class="slice-description"></p>

        <div
          class="slice-parts"
          aria-label="Illustrated layers"
        ></div>

        <button type="button" class="slice-apply">
          Use this flavour
        </button>

        <p class="slice-feedback" role="status"></p>

        <p class="slice-note">
          Illustrative interiors for our concept menu.
          Colours and layers are an artistic interpretation,
          not a recipe. Decorations stay in your studio preview.
        </p>
      </div>
    </div>
  `;

  document.body.append(dialog);

  const $ = selector => dialog.querySelector(selector);

  const select = $('select');
  const range = $('input');
  const art = $('.slice-art');
  const apply = $('.slice-apply');

  for (const [category, label] of [
    ['cream', 'Layer cakes'],
    ['dry', 'Tea cakes']
  ]) {
    const group = document.createElement('optgroup');
    group.label = label;

    flavours
      .filter(flavour => flavour.category === category)
      .forEach(flavour => {
        group.append(new Option(flavour.name, flavour.id));
      });

    select.append(group);
  }

  let progress = 0;
  let frame = 0;
  let target = 1;

  const reduced = matchMedia(
    '(prefers-reduced-motion: reduce)'
  );

  function position(value) {
    progress = Math.max(0, Math.min(1, value));

    const x = progress * 118;
    const y =
      progress * 52 - Math.sin(progress * Math.PI) * 7;

    $('.slice-wedge')?.setAttribute(
      'transform',
      `translate(${x} ${y})`
    );

    range.value = String(Math.round(progress * 100));

    range.setAttribute(
      'aria-valuetext',
      `${Math.round(progress * 100)} percent separated`
    );

    $('.slice-return').textContent = progress > 0.5
      ? 'Return slice'
      : 'Reveal slice';
  }

  function animate(to) {
    cancelAnimationFrame(frame);
    target = to;

    if (reduced.matches) {
      position(to);
      return;
    }

    const start = performance.now();
    const from = progress;

    function tick(now) {
      const time = Math.min(1, (now - start) / 1500);

      const eased = time < 0.5
        ? 4 * time * time * time
        : 1 - Math.pow(-2 * time + 2, 3) / 2;

      position(from + (to - from) * eased);

      if (time < 1 && dialog.open) {
        frame = requestAnimationFrame(tick);
      }
    }

    frame = requestAnimationFrame(tick);
  }

  function draw() {
    const flavour = findFlavour(select.value);
    const profile = getInterior(flavour);
    const state = getState();

    art.innerHTML = illustration(profile, state);

    $('.slice-tier').textContent = state.tiers === 'Two'
      ? 'Inside the upper tier'
      : 'Your round cake';

    $('.slice-description').textContent =
      flavour.category === 'dry'
        ? 'A tender crumb, finished with a delicate glaze.'
        : 'Soft sponge. A ribbon of filling. A little cream between each layer.';

    $('.slice-parts').innerHTML = profile.parts.map(
      (part, index) => `
        <button
          type="button"
          data-part="${index}"
          aria-pressed="false"
        >
          <i style="--layer-colour:${part.colour}"></i>
          <span>${escape(part.name)}</span>
        </button>
      `
    ).join('');

    apply.disabled = state.flavour === select.value;

    apply.textContent = apply.disabled
      ? 'Your current flavour'
      : 'Use this flavour';

    $('.slice-feedback').textContent = '';

    position(progress);
  }

  launch.addEventListener('click', () => {
    if (getState().shape !== 'Round') return;

    select.value =
      findFlavour(getState().flavour)?.id ||
      flavours[0].id;

    progress = 0;
    draw();
    dialog.showModal();
    animate(1);
  });

  select.addEventListener('change', () => {
    cancelAnimationFrame(frame);
    draw();
    animate(1);
  });

  range.addEventListener('input', () => {
    cancelAnimationFrame(frame);
    position(Number(range.value) / 100);
  });

  $('.slice-return').addEventListener('click', () => {
    animate(progress > 0.5 ? 0 : 1);
  });

  $('.slice-parts').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;

    const active =
      button.getAttribute('aria-pressed') !== 'true';

    $('.slice-parts')
      .querySelectorAll('button')
      .forEach(item => {
        item.setAttribute(
          'aria-pressed',
          String(active && item === button)
        );
      });

    art.querySelectorAll('[data-part]').forEach(group => {
      const dimmed =
        active &&
        group.dataset.part !== button.dataset.part;

      group.style.opacity = dimmed ? '0.25' : '1';
    });
  });

  apply.addEventListener('click', () => {
    applyFlavour(select.value);

    apply.disabled = true;
    apply.textContent = 'Your current flavour';

    $('.slice-feedback').textContent =
      `${findFlavour(select.value).name} is now in your design.`;
  });

  $('.slice-close').addEventListener('click', () => {
    dialog.close();
  });

  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;

    const rect = dialog.getBoundingClientRect();

    const outside =
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom;

    if (outside) dialog.close();
  });

  dialog.addEventListener('close', () => {
    cancelAnimationFrame(frame);
    launch.focus({ preventScroll: true });
  });

  reduced.addEventListener('change', () => {
    if (reduced.matches && dialog.open) {
      cancelAnimationFrame(frame);
      position(target);
    }
  });

  return {
    update(state) {
      launch.disabled = state.shape !== 'Round';

      entry.querySelector('small').textContent =
        launch.disabled
          ? 'Choose Round to explore the interior.'
          : 'A closer look at your cake’s layers.';
    }
  };
}