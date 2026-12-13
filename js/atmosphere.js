(() => {
  const root = document.documentElement;
  const moods = [
  'rose',
  'apricot',
  'cocoa',
  'botanical',
  'blue'
];
  const key = 'crumbform.atmosphere.v1';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');

  const page =
    location.pathname.split('/').pop() || 'index.html';

  const browsing = [
    'index.html',
    'cakes.html',
    'flavours.html'
  ].includes(page);

  const interval = 20000;

  let timer;
  let transition;
  let lastInteraction = -Infinity;

  function remembered() {
    try {
      const value =
        sessionStorage.getItem(key) ||
        localStorage.getItem(key);

      return moods.includes(value) ? value : 'rose';
    } catch {
      return 'rose';
    }
  }

  root.dataset.atmosphere = remembered();

  function updateChrome() {
    const colour = getComputedStyle(root)
      .getPropertyValue('--theme-background')
      .trim();

    if (colour.startsWith('#')) {
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', colour);
    }
  }

  function stop() {
    clearTimeout(timer);
    transition?.skipTransition();
  }

  function schedule(delay = interval) {
    clearTimeout(timer);

    if (browsing && !motion.matches && !document.hidden) {
      timer = setTimeout(advance, delay);
    }
  }

  async function advance() {
    if (!browsing || motion.matches || document.hidden) return;

    const focused = document.activeElement;

    if (
      document.querySelector('dialog[open]') ||
      focused?.matches('input, select, textarea') ||
      focused?.isContentEditable ||
      performance.now() - lastInteraction < 4000 ||
      root.classList.contains('crumbform-theme-reveal') ||
      root.classList.contains('crumbform-theme-fade')
    ) {
      schedule(5000);
      return;
    }

    const current = moods.indexOf(root.dataset.atmosphere);
    const next = moods[(current + 1) % moods.length];

    const apply = () => {
      root.dataset.atmosphere = next;

      try {
        sessionStorage.setItem(key, next);
      } catch {
        // Continue when browser storage is unavailable.
      }

      updateChrome();
    };

    try {
      if (typeof document.startViewTransition === 'function') {
        root.classList.add('atmosphere-dissolve');

        transition = document.startViewTransition(apply);
        await transition.finished.catch(() => {});
      } else {
        root.classList.add('atmosphere-changing');

        // Activate transition styles before changing the palette.
        void root.offsetWidth;

        apply();

        await new Promise(resolve => {
          setTimeout(resolve, 3700);
        });
      }
    } catch {
      apply();
    } finally {
      transition = null;

      root.classList.remove(
        'atmosphere-dissolve',
        'atmosphere-changing'
      );

      schedule();
    }
  }

  // The visitor's next action takes priority over decorative motion.
  ['pointerdown', 'keydown', 'scroll'].forEach(type => {
    window.addEventListener(type, () => {
      lastInteraction = performance.now();
      transition?.skipTransition();
    }, { passive: true });
  });

  document.addEventListener('visibilitychange', () => {
    stop();
    schedule();
  });

  motion.addEventListener('change', () => {
    stop();
    schedule();
  });

  window.addEventListener('pagehide', stop);

  window.addEventListener('pageshow', () => {
    root.dataset.atmosphere = remembered();
    updateChrome();
    schedule();
  });

  window.addEventListener('crumbform:themechange', () => {
    stop();
    updateChrome();
    schedule();
  });

  function start() {
    updateChrome();
    schedule();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, {
      once: true
    });
  } else {
    start();
  }
})();