import { cakes } from './data/catalog.js';
import { createCanvasScene } from './cake-renderer.js';

const hex = rgb =>
  '#' + Array.from(rgb)
    .slice(0, 3)
    .map(value =>
      Math.round(value)
        .toString(16)
        .padStart(2, '0')
    )
    .join('');

// Extract distinctive colours from an image.
// CRUMBFORM — Advanced colour extraction

export function palette(
  data,
  width = data.length / 4
) {
  if (!width) {
    throw new Error('Empty image');
  }

  const height = data.length / (4 * width);

  const bins = new Map();

  // Step 1 — Collect image colours.
  // Give more importance to the central subject.

  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;

    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const key =
      (r >> 4) * 256 +
      (g >> 4) * 16 +
      (b >> 4);

    const x =
      ((i / 4) % width + 0.5) / width;

    const y =
      (Math.floor(i / 4 / width) + 0.5) /
      height;

    const edge = Math.min(
      x,
      y,
      1 - x,
      1 - y
    );

    const weight = height === 1
      ? 1
      : 0.25 + Math.min(1, edge * 4);

    const bin = bins.get(key) || [
      0, 0, 0, 0, 0
    ];

    bin[0] += r * weight;
    bin[1] += g * weight;
    bin[2] += b * weight;
    bin[3] += weight;

    // Track colours concentrated around
    // the photograph's outer edges.

    if (edge < 0.07 && height > 1) {
      bin[4] += weight;
    }

    bins.set(key, bin);
  }

  if (!bins.size) {
    throw new Error('No visible colours');
  }

  // Step 2 — Group visually similar colours.

  const groups = [];

  const distance = (a, b) =>
    Math.hypot(
      (a.y - b.y) * 0.66,
      a.u - b.u,
      a.v - b.v
    );

  const sortedBins = [...bins.values()]
    .sort((a, b) => b[3] - a[3]);

  for (const [
    r,
    g,
    b,
    count,
    border
  ] of sortedBins) {

    // Separate brightness from colour.

    const y = (
      0.299 * r +
      0.587 * g +
      0.114 * b
    ) / count;

    const u = r / count - y;
    const v = b / count - y;

    const chroma = Math.hypot(u, v);

    const point = {
      y,
      u,
      v,
      c: chroma,

      rgb: [
        r / count,
        g / count,
        b / count
      ],

      mass: 0
    };

    let group = groups.find(
      item => distance(item, point) < 23
    );

    if (!group) {
      group = point;
      groups.push(group);
    }

    // Retain natural highlights for piping.

    if (
      count > group.mass * 0.025 &&
      y > (group.light ?? -1)
    ) {
      group.light = y;
      group.highlight = point.rgb;
    }

    // Reduce the influence of backgrounds.

    group.mass += count * Math.max(
      0.08,
      1 - 4 * border / count
    );
  }

  // Step 3 — Rank meaningful colours.

  function score(point) {
    const saturation =
      1 + Math.min(point.c, 65) / 42;

    const exposure =
      point.y < 24 || point.y > 246
        ? 0.1
        : 1;

    return (
      Math.sqrt(point.mass) *
      saturation *
      exposure
    );
  }

  function best(list, rank) {
    return list.reduce(
      (current, candidate) => {
        if (
          !current ||
          rank(candidate) > rank(current)
        ) {
          return candidate;
        }

        return current;
      },
      null
    );
  }

  // Step 4 — Identify the main icing colour.

  const base = best(groups, score);

  const others = groups.filter(
    point => distance(point, base) > 28
  );

  // Step 5 — Find a suitable complementary trim.

  const trim = best(
    groups,
    point =>
      point.mass ** 0.25 *
      (
        0.02 +
        (point.light / 255) ** 5
      ) *
      (point === base ? 0.8 : 1) *
      (point.light > 249 ? 0.45 : 1)
  );

  // Step 6 — Find distinctive accent details.
  // Cherries, flowers, ribbons and similar details.

  const accentCandidates = others.filter(
    point =>
      point !== trim &&
      distance(point, trim) > 26 &&
      point.mass > base.mass * 0.002
  );

  const accent = best(
    accentCandidates,
    point =>
      score(point) *
      (1 + point.c / 24) *
      Math.min(
        100,
        distance(point, base)
      )
  ) || (
    trim !== base && trim.c > 35
      ? trim
      : null
  );

  // Step 7 — Handle photographs with
  // limited colour variation.

  const trimColour =
    (
      trim === base &&
      trim.light - base.y < 12
    ) ||
    trim === accent
      ? base.rgb.map(
          value => 160 + value * 0.35
        )
      : trim.highlight;

  const accentColour =
    accent?.rgb ||
    base.rgb.map(value =>
      base.y < 35
        ? 52 + value * 0.5
        : value * 0.48
    );

  return [
    base.rgb,
    trimColour,
    accentColour
  ].map(hex);
}

export function inspire(read, apply) {
  const launch = document.createElement('button');

  launch.id = 'inspire';
  launch.type = 'button';

  launch.innerHTML = `
    <i></i>
    Inspiration to cake ↗
  `;

  document
    .querySelector('.cake-customizer .intro p')
    .append(launch);

  const dialog = document.createElement('dialog');

  dialog.id = 'muse';

  dialog.setAttribute(
    'aria-labelledby',
    'm-title'
  );

  dialog.innerHTML = `
    <div class="m-grid">

      <div class="m-source">
        <img alt="" draggable="false">

        <button class="m-upload">
          Choose a photo ↑
        </button>

        <small>
          Private · processed on your device
        </small>

        <input
          type="file"
          hidden
          accept="image/jpeg,image/png,image/webp"
        >
      </div>

      <section>

        <button
          class="m-close"
          aria-label="Close inspiration"
        >×</button>

        <small>
          CRUMBFORM / COLOUR STUDY
        </small>

        <h2 id="m-title">
          One muse.
          <em>Three cakes.</em>
        </h2>

        <select aria-label="Choose your inspiration">

          <optgroup label="Colour stories">
            <option>Rosewater</option>
            <option>Coastal mist</option>
            <option>Midnight fig</option>
          </optgroup>

          <optgroup label="The collection">
          </optgroup>

        </select>

        <p role="status"></p>

        <div class="m-inks">

          <label>
            <input type="color">
            Base
          </label>

          <label>
            <input type="color">
            Trim
          </label>

          <label>
            <input type="color">
            Accent
          </label>

          <button class="m-reset">
            Reset
          </button>

        </div>

        <div class="m-cards"></div>

        <button class="m-apply"></button>

        <p>
          Your flavour and message stay.
          Undo restores your previous design.
        </p>

      </section>

    </div>
  `;

  document.body.append(dialog);

  const $ = selector =>
    dialog.querySelector(selector);

  const pic = $('img');
  const file = $('[type=file]');
  const menu = $('select');

  const inks = [
    ...dialog.querySelectorAll('[type=color]')
  ];

  const moods = [
    [
      'ribbon-club',
      '#de8fa4',
      '#fff1db',
      '#83324a'
    ],
    [
      'sea-glass',
      '#9cbebd',
      '#fff4d9',
      '#365668'
    ],
    [
      'black-tie',
      '#553144',
      '#ecbd91',
      '#291829'
    ]
  ];

  for (const [name, id] of cakes) {
    menu.lastElementChild.append(
      new Option(name, id)
    );
  }

  let original;
  let designs;
  let selected = 0;
  let revision = 0;
  let photo;
  let source;

  const say = text => {
    $('[role=status]').textContent = text;
  };

  // Three individual cake previews.
  const cards = [
    'Romantic',
    'Minimal',
    'Statement'
  ].map((name, index) => {
    const button = document.createElement('button');

    button.innerHTML = `
      <span></span>
      ${name}
      <small></small>
    `;

    $('.m-cards').append(button);

    button.onclick = () => choose(index);

    return {
      button,
      name,
      scene: createCanvasScene(
        button.querySelector('span')
      )
    };
  });

  function choose(index) {
    selected = index;

    cards.forEach(({ button }, i) => {
      button.setAttribute(
        'aria-pressed',
        String(i === index)
      );
    });

    $('.m-apply').textContent =
      `Edit ${cards[index].name} in studio ↗`;
  }

  function draw() {
    const [base, trim, accent] =
      inks.map(input => input.value);

    const cake = read();

    const softened = hex(
      [1, 3, 5].map(index =>
        parseInt(
          base.slice(index, index + 2),
          16
        ) * 0.4 +
        parseInt(
          trim.slice(index, index + 2),
          16
        ) * 0.6
      )
    );

    const concepts = [
      [
        'Heart',
        'One',
        'Piping',
        base,
        trim,
        'Pearls'
      ],
      [
        'Round',
        'One',
        'Smooth',
        softened,
        accent,
        'None'
      ],
      [
        'Square',
        'Two',
        'Chocolate drip',
        base,
        accent,
        'Cherries'
      ]
    ];

    designs = concepts.map((concept, index) => {
      const [
        shape,
        tiers,
        finish,
        icingColour,
        detail,
        topping
      ] = concept;

      const placements = [];

      if (index !== 1) {
        for (const z of [-0.47, 0.47]) {
          const positions = index === 0
            ? [-0.24, 0, 0.24]
            : [-0.43, 0.43];

          for (const x of positions) {
            placements.push({
              x,
              z,
              y: 1,
              type: topping,
              tier: index === 2 ? 1 : 0,
              surface: 'top'
            });
          }
        }
      }

      const appearance = {
        ...cake.appearance,
        icingColour,
        pipingColour: detail,
        dripColour: accent,
        pearlColour: accent,
        cherryColour: trim,
        messageColour: ''
      };

      const design = {
        ...cake,
        shape,
        tiers,
        finish,
        appearance,
        topping,
        placements
      };

      const { button, scene } = cards[index];

      button.querySelector('small').textContent =
        `${shape} / ${tiers} tier${index === 2 ? 's' : ''}`;

      button.style.setProperty(
        '--tint',
        icingColour
      );

      scene.update(design);

      return design;
    });

    choose(selected);
  }

  function reset() {
    inks.forEach((input, index) => {
      input.value = original[index];
    });

    draw();
  }

  function change() {
    revision++;

    const index = menu.selectedIndex;

    if (menu.value === 'photo') {
      original = photo.colors;
      source = photo.img;
    } else {
      const cake = cakes.find(
        item => item[1] === menu.value
      );

      const [, id, , , base, trim] = cake || [];

      const [slug, ...colors] = moods[index] || [
        id,
        base,
        trim,
        '#693544'
      ];

      original = colors;

      source = new Image();
      source.src = `assets/${slug}.webp`;
    }

    pic.src = source.src;

    pic.alt =
      menu.selectedOptions[0].textContent +
      ' colour reference';

    say(
      'Tap the image to sample a base colour, or edit the swatches.'
    );

    reset();
  }

  function sample(image, width, height) {
    const canvas = document.createElement('canvas');

    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext('2d');

    context.drawImage(
      image,
      0,
      0,
      width,
      height
    );

    return context;
  }

  // Pick a colour directly from the photograph.
  pic.onclick = event => {
    if (!pic.naturalWidth) return;

    const rect = pic.getBoundingClientRect();

    const scale = Math.max(
      rect.width / pic.naturalWidth,
      rect.height / pic.naturalHeight
    );

    const x = 0.5 + (
      event.clientX -
      rect.left -
      rect.width / 2
    ) / (scale * pic.naturalWidth);

    const y = 0.5 + (
      event.clientY -
      rect.top -
      rect.height / 2
    ) / (scale * pic.naturalHeight);

    const pixel = sample(pic, 512, 512)
      .getImageData(
        x * 512,
        y * 512,
        1,
        1
      ).data;

    if (pixel[3] < 128) return;

    inks[0].value = hex(pixel);

    draw();

    say(
      `Sampled ${inks[0].value.toUpperCase()} · Tap another spot to refine.`
    );
  };

  // Process uploaded photographs locally.
  async function load(upload) {
    if (!upload) return;

    const token = ++revision;

    const supported =
      /^image\/(png|jpeg|webp)$/.test(upload.type);

    if (
      !supported ||
      upload.size > 15 * 1024 * 1024
    ) {
      say('Choose a PNG, JPEG or WebP up to 15 MB.');
      return;
    }

    const image = new Image();

    image.src = URL.createObjectURL(upload);

    say('Finding colours…');

    try {
      await image.decode();

      if (token !== revision) return;

      // High-resolution colour analysis.
// Preserve the photograph's aspect ratio.

const maxDimension = 360;

const ratio = Math.min(
  1,
  maxDimension / Math.max(
    image.naturalWidth,
    image.naturalHeight
  )
);

const width = Math.max(
  1,
  Math.round(image.naturalWidth * ratio)
);

const height = Math.max(
  1,
  Math.round(image.naturalHeight * ratio)
);

const pixels = sample(
  image,
  width,
  height
).getImageData(
  0,
  0,
  width,
  height
).data;

const colors = palette(pixels, width);

      if (photo) {
        URL.revokeObjectURL(photo.img.src);
      } else {
        menu.add(
          new Option(
            'Your photo · on this device',
            'photo'
          )
        );
      }

      photo = {
        img: image,
        colors
      };

      menu.value = 'photo';

      change();

    } catch {
      if (token === revision) {
        say(
          'Could not read this photo. Try a different image.'
        );
      }
    } finally {
      if (photo?.img !== image) {
        URL.revokeObjectURL(image.src);
      }
    }
  }

  file.onchange = () => {
    load(file.files[0]);
    file.value = '';
  };

  $('.m-upload').onclick = () => file.click();

  dialog.ondragover = event => {
    event.preventDefault();
  };

  dialog.ondrop = event => {
    event.preventDefault();
    load(event.dataTransfer.files[0]);
  };

  inks.forEach(input => {
    input.oninput = draw;
  });

  menu.onchange = change;

  $('.m-reset').onclick = reset;

  $('.m-close').onclick = () => {
    dialog.close();
  };

  dialog.onclose = () => {
    revision++;
  };

  $('.m-apply').onclick = () => {
    dialog.close();
    apply(designs[selected]);
  };

  launch.onclick = () => {
    dialog.showModal();

    if (original) {
      draw();
    } else {
      change();
    }

    cards.forEach(card => card.scene.resize());
  };

  const slug = new URLSearchParams(
    location.search
  ).get('inspire');

  if (cakes.some(cake => cake[1] === slug)) {
    menu.value = slug;
    launch.click();
  }
}