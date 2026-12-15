// =====================================
// CRUMBFORM — THE STUDIO POINTER
// =====================================

const fine = matchMedia(
  '(hover:hover) and ' +
  '(pointer:fine) and ' +
  '(prefers-reduced-motion:no-preference) and ' +
  '(forced-colors:none)'
);

// Load its own stylesheet automatically.

const css = document.createElement('link');

css.rel = 'stylesheet';

css.href = new URL(
  '../css/cursor.css',
  import.meta.url
);

css.onload = start;

document.head.append(css);

function start() {
  const ring = document.createElement('div');
  const dot = document.createElement('div');

  ring.id = 'cf-ring';
  dot.id = 'cf-dot';

  for (const element of [ring, dot]) {
    element.setAttribute('aria-hidden', 'true');
  }

  const label = document.createElement('span');

  // Magnifying lens.

  const lens = document.createElement('canvas');

  lens.width = 64;
  lens.height = 64;

  ring.append(lens, label);

  const zoom = lens.getContext('2d');

  const sample = document.createElement('canvas');

  sample.width = 512;
  sample.height = 512;

  const ctx = sample.getContext('2d', {
    willReadFrequently: true
  });

  let target;
  let source;
  let frame;

  let x;
  let y;

  let a;
  let b;

  let last;
  let mode;

  // =====================================
  // RESTORE NATIVE CURSOR
  // =====================================

  function hide() {
    target?.removeAttribute('data-cf-point');

    target = null;

    ring.remove();
    dot.remove();

    cancelAnimationFrame(frame);

    frame = 0;
  }

  // =====================================
  // GPU-FRIENDLY POSITIONING
  // =====================================

  function position(element, u, v) {
    element.style.transform =
      `translate3d(${u}px, ${v}px, 0)
       translate(-50%, -50%)`;
  }

  // =====================================
  // SMOOTH FOLLOWING MOVEMENT
  // =====================================

  function tick(now) {
    const factor =
      1 - Math.exp(
        -Math.max(1, now - last) / 52
      );

    last = now;

    a += (x - a) * factor;
    b += (y - b) * factor;

    const moving =
      Math.hypot(x - a, y - b) > 0.2;

    position(
      ring,
      moving ? a : x,
      moving ? b : y
    );

    frame = moving
      ? requestAnimationFrame(tick)
      : 0;
  }

  // =====================================
  // COLOUR SAMPLING LENS
  // =====================================

  function inspect(image) {
    if (
      !image.complete ||
      !image.naturalWidth ||
      !ctx ||
      !zoom
    ) {
      return false;
    }

    // Cache the current photograph.

    if (source !== image.src) {
      ctx.clearRect(0, 0, 512, 512);

      ctx.drawImage(
        image,
        0,
        0,
        512,
        512
      );

      source = image.src;
    }

    const rect = image.getBoundingClientRect();

    const scale = Math.max(
      rect.width / image.naturalWidth,
      rect.height / image.naturalHeight
    );

    // Account for object-fit: cover.

    const u = Math.floor(
      512 * (
        0.5 +
        (
          Math.floor(x) -
          rect.left -
          rect.width / 2
        ) /
        (scale * image.naturalWidth)
      )
    );

    const v = Math.floor(
      512 * (
        0.5 +
        (
          Math.floor(y) -
          rect.top -
          rect.height / 2
        ) /
        (scale * image.naturalHeight)
      )
    );

    const pixel = ctx.getImageData(
      u,
      v,
      1,
      1
    ).data;

    // Draw magnified pixels.

    zoom.clearRect(0, 0, 64, 64);

    zoom.imageSmoothingEnabled = false;

    zoom.drawImage(
      sample,
      u - 8,
      v - 8,
      17,
      17,
      0,
      0,
      64,
      64
    );

    // Convert sampled colour to HEX.

    label.textContent = pixel[3] < 128
      ? 'Clear'
      : '#' + Array.from(
          pixel.slice(0, 3),
          value => value
            .toString(16)
            .padStart(2, '0')
        ).join('').toUpperCase();

    return true;
  }

  // =====================================
  // CONTEXT-AWARE POINTER
  // =====================================

  function move(event) {
    const element = event.target;

    // Preserve native behaviour where needed.

    if (
      !fine.matches ||
      event.pointerType !== 'mouse' ||
      !(element instanceof Element) ||

      element.closest(
        'input, select, textarea, option, ' +
        '[contenteditable], :disabled, ' +
        '[aria-disabled=true], iframe, video, ' +
        'dialog:not([open])'
      ) ||

      element.matches('dialog') ||

      getComputedStyle(element).cursor === 'text'
    ) {
      return hide();
    }

    x = event.clientX;
    y = event.clientY;

    const art = element.closest('.art');

    const chip = element.closest(
      '.swatches button, ' +
      '.flavour-palette__swatches > *, ' +
      '.slice-parts button'
    )?.querySelector('i');

    // Keep native precision controls when
    // placing decorations and writing.

    if (
      art &&
      !element.closest('.slice-art') &&
      art.dataset.mode !== 'rotate'
    ) {
      return hide();
    }

    // Determine the current interaction.

    if (element.matches('.m-source img')) {
      mode = 'lens';

    } else if (art) {
      mode = event.buttons
        ? 'hold'
        : 'drag';

    } else if (
      element.closest(
        '.cake-card .cake-image, ' +
        '.inspiration-open'
      )
    ) {
      mode = 'view';

    } else if (chip) {
      mode = 'chip';

    } else if (
      element.closest(
        'a, button, summary, [role=button]'
      )
    ) {
      mode = 'link';

    } else {
      mode = 'idle';
    }

    // Update contextual text.

    if (mode === 'lens') {
      try {
        if (!inspect(element)) {
          return hide();
        }
      } catch {
        return hide();
      }

    } else {
      label.textContent =
        mode === 'view'
          ? 'VIEW ↗'
          : mode === 'drag'
            ? '↔ DRAG'
            : '';
    }

    // Match hovered colour swatches.

    if (chip) {
      ring.style.setProperty(
        '--chip',
        getComputedStyle(chip).backgroundColor
      );
    }

    // Keep pointer visible inside native
    // modal dialogs and Slice Reveal.

    const parent =
      element.closest('dialog[open]') ||
      document.body;

    if (ring.parentNode !== parent) {
      parent.append(ring, dot);

      a = x;
      b = y;
    }

    // Hide the browser cursor only after
    // the custom pointer is available.

    if (target !== element) {
      target?.removeAttribute('data-cf-point');

      target = element;

      element.setAttribute(
        'data-cf-point',
        ''
      );
    }

    if (ring.dataset.mode !== mode) {
      ring.dataset.mode = mode;
      dot.dataset.mode = mode;
    }

    // Centre dot follows the mouse exactly.

    position(dot, x, y);

    // Precision tools have no movement delay.

    if (
      mode === 'lens' ||
      mode === 'hold'
    ) {
      a = x;
      b = y;
    }

    position(ring, a, b);

    if (!frame) {
      last = performance.now();

      frame = requestAnimationFrame(tick);
    }
  }

  // =====================================
  // EVENT LISTENERS
  // =====================================

  for (const name of [
    'pointermove',
    'pointerdown',
    'pointerup',
    'pointerover'
  ]) {
    document.addEventListener(
      name,
      move,
      {
        passive: true,
        capture: true
      }
    );
  }

  document.addEventListener(
    'pointerout',
    event => {
      if (!event.relatedTarget) {
        hide();
      }
    },
    true
  );

  // Remove custom pointer when the user
  // switches tabs, scrolls or uses keyboard.

  for (const name of [
    'blur',
    'keydown',
    'pointercancel',
    'dragstart',
    'pagehide',
    'close',
    'scroll'
  ]) {
    window.addEventListener(
      name,
      hide,
      true
    );
  }

  fine.addEventListener('change', hide);
}