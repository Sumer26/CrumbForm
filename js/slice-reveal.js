import { findFlavour } from './data/flavours.js';
import { getInterior } from './data/cake-interiors.js';
import { previewTransform } from './slice-motion.js';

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
  let available = false;

  let phase = 'closed';
  let closeRequested = false;
  let revealTimer = 0;

  let finishSlice;
  let flightAnimation;

  let placeholder;
  let homeParent;
  let homeNext;
  let currentScene;

  function setPhase(value) {
    phase = value;
    dialog.dataset.phase = value;
  }

  function position(value) {
    progress = Math.max(0, Math.min(1, value));

    currentScene?.setSlice?.(progress);

    range.value = String(
      Math.round(progress * 100)
    );

    range.setAttribute(
      'aria-valuetext',
      `${Math.round(progress * 100)} percent separated`
    );

    $('.slice-return').textContent =
      progress > 0.5
        ? 'Return slice'
        : 'Reveal slice';
  }

  function stopSlice() {
    clearTimeout(revealTimer);
    cancelAnimationFrame(frame);

    frame = 0;

    const done = finishSlice;
    finishSlice = null;

    done?.();
  }

  // Smooth acceleration and deceleration.
  function animateSlice(to) {
    stopSlice();

    if (
      reduced.matches ||
      Math.abs(progress - to) < 0.001
    ) {
      position(to);
      return Promise.resolve();
    }

    const from = progress;
    const start = performance.now();

    const duration = to === 0 ? 680 : 1450;

    return new Promise(resolve => {
      finishSlice = resolve;

      function tick(now) {
        const t = Math.min(
          1,
          (now - start) / duration
        );

        // Smootherstep easing.
        const eased =
          t * t * t * (t * (t * 6 - 15) + 10);

        position(
          from + (to - from) * eased
        );

        if (t < 1 && dialog.open) {
          frame = requestAnimationFrame(tick);
        } else {
          frame = 0;
          finishSlice = null;
          resolve();
        }
      }

      frame = requestAnimationFrame(tick);
    });
  }

  // Move the actual cake between the studio and reveal.
  async function travel(from, to, reverse = false) {
    if (reduced.matches) return;

    const transform = previewTransform(
      from,
      to,
      currentScene?.sliceZoom === false
    );

    if (transform === 'none') return;

    const frames = [
      {
        transform
      },
      {
        transform: 'translate3d(0,0,0) scale(1)'
      }
    ];

    host.classList.add('slice-in-flight');

    flightAnimation = host.animate(
      reverse ? frames.reverse() : frames,
      {
        duration: reverse ? 820 : 1050,
        easing: 'cubic-bezier(.32,.05,.16,1)',
        fill: 'both'
      }
    );

    try {
      await flightAnimation.finished;
    } catch {
      // Animation was interrupted.
    }
  }

  function finishFlight() {
    flightAnimation?.cancel();
    flightAnimation = null;

    host.classList.remove('slice-in-flight');
  }

  // Return the live cake to its original location.
  function restore() {
    stopSlice();

    currentScene?.endSlice?.({
      keepView: true
    });

    if (placeholder?.isConnected) {
      placeholder.replaceWith(host);
    } else if (homeParent) {
      homeParent.insertBefore(
        host,
        homeNext?.parentNode === homeParent
          ? homeNext
          : null
      );
    }

    finishFlight();

    currentScene?.resize?.();

    dialog.classList.remove(
      'is-arriving',
      'is-leaving'
    );

    closeRequested = false;

    setPhase('closed');

    launch.focus({
      preventScroll: true
    });
  }

  // Reverse the experience when closing.
  async function close() {
    if (!dialog.open || phase === 'closing') {
      return;
    }

    if (phase === 'opening') {
      closeRequested = true;
      return;
    }

    setPhase('closing');

    range.disabled = true;
    $('.slice-return').disabled = true;

    stopSlice();

    // First return the slice into the cake.
    if (available) {
      await animateSlice(0);
    }

    currentScene?.endSlice?.({
      keepView: true
    });

    dialog.classList.add('is-leaving');

    // Then move the complete cake back into the studio.
    await travel(
      placeholder.getBoundingClientRect(),
      host.getBoundingClientRect(),
      true
    );

    dialog.close();

    restore();
  }

  // Open the Slice Reveal.
  launch.addEventListener('click', async () => {
    const state = getState();
    const flavour = findFlavour(state.flavour);

    if (
      phase !== 'closed' ||
      state.shape !== 'Round'
    ) {
      return;
    }

    if (!flavour) {
      const browser = document.querySelector(
        '.flavour-browser'
      );

      if (browser) {
        browser.open = true;
      }

      document
        .getElementById('studio-flavour-search')
        ?.focus();

      return;
    }

    setPhase('opening');

    closeRequested = false;
    currentScene = getScene();

    homeParent = host.parentNode;
    homeNext = host.nextSibling;

    const origin = host.getBoundingClientRect();

    // Preserve the original preview's space.
    placeholder = document.createElement('div');

    placeholder.style.height = `${origin.height}px`;

    placeholder.setAttribute(
      'aria-hidden',
      'true'
    );

    host.before(placeholder);

    // Move the existing live canvas.
    $('.slice-art').append(host);

    const profile = getInterior(flavour);

    $('.slice-flavour-name').textContent =
      flavour.name;

    $('.slice-tier').textContent =
      state.tiers === 'Two'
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

        swatch.style.setProperty(
          '--layer-colour',
          part.colour
        );

        const label = document.createElement('span');

        label.textContent = part.name;

        row.append(swatch, label);

        return row;
      })
    );

    dialog.classList.add('is-arriving');

    dialog.showModal();

    dialog.scrollTop = 0;
    $('.slice-copy').scrollTop = 0;

    // Expand the window from the original cake position.
    const panel =
      $('.slice-layout').getBoundingClientRect();

    dialog.style.setProperty(
      '--slice-origin',
      `${origin.left + origin.width / 2 - panel.left}px
       ${origin.top + origin.height / 2 - panel.top}px`
    );

    currentScene?.resize?.();

    available = !!currentScene?.beginSlice?.(
      profile
    );

    if (!available) {
      rotate();
    }

    range.disabled = true;
    $('.slice-return').disabled = true;

    $('.slice-feedback').textContent =
      available
        ? ''
        : 'The preview is not ready. Close this window and try again.';

    $('.slice-interaction').textContent =
      available && currentScene.sliceZoom !== false
        ? 'Drag the cake to rotate · Scroll to zoom'
        : 'Drag the cake to rotate';

    progress = 0;

    position(0);

    // Cinematic expansion.
    await travel(
      origin,
      host.getBoundingClientRect()
    );

    finishFlight();

    dialog.classList.remove('is-arriving');

    setPhase('open');

    range.disabled = !available;
    $('.slice-return').disabled = !available;

    if (closeRequested) {
      close();
      return;
    }

    // Allow the cake to settle before revealing its interior.
    if (available) {
      revealTimer = setTimeout(() => {
        if (phase === 'open') {
          animateSlice(1);
        }
      }, reduced.matches ? 0 : 320);
    }
  });

  // Manual slider interaction.
  range.addEventListener('input', () => {
    stopSlice();

    position(Number(range.value) / 100);
  });

  // Return or reveal the slice.
  $('.slice-return').addEventListener(
    'click',
    () => {
      if (phase === 'open' && available) {
        animateSlice(progress > 0.5 ? 0 : 1);
      }
    }
  );

  $('.slice-close').addEventListener(
    'click',
    close
  );

  // Escape key.
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    close();
  });

  dialog.addEventListener('close', () => {
    if (!dialog.open && phase !== 'closed') {
      restore();
    }
  });

  // Clicking outside the window.
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;

    const rect = dialog.getBoundingClientRect();

    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    ) {
      close();
    }
  });

  return {
    update(state) {
      const hasFlavour = !!findFlavour(
        state.flavour
      );

      launch.disabled = state.shape !== 'Round';

      entry.querySelector('small').textContent =
        state.shape !== 'Round'
          ? 'Choose Round to explore its layers.'
          : !hasFlavour
            ? 'Choose a flavour in the studio first.'
            : 'The same cake, from a different perspective.';
    }
  };
}