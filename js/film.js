import { addExport } from './film-export.js';
import { findFlavour } from './data/flavours.js';
import { colours } from './config.js';

export function installFilm(stage, scene, read) {
  const launch = document.createElement('button');

  launch.type = 'button';
  launch.className = 'film-launch';
  launch.setAttribute('aria-haspopup', 'dialog');
  launch.textContent = '▶   Cinematic reveal';

  stage.append(launch);

  const d = document.createElement('dialog');

  d.id = 'film';
  d.setAttribute('aria-label', 'Cinematic cake reveal');

  d.innerHTML = `
    <header>
      <span>Crumbform　/　Studio film</span>

      <button aria-label="Back to studio" autofocus>
        ×
      </button>
    </header>

    <div class="screen"></div>

    <section>
      <small></small>
      <h2></h2>
      <p></p>
    </section>

    <footer>
      <button>Pause</button>

      <input
        aria-label="Film position"
        type="range"
        min="0"
        max="15000"
        step="100"
      >

      <time></time>
    </footer>
  `;

  document.body.append(d);

  const get = selector => d.querySelector(selector);

  const bar = get('input');
  const play = get('footer button');

  const reduced = matchMedia(
    '(prefers-reduced-motion: reduce)'
  );

  let frame;
  let playing;
  let start;
  let elapsed;
  let marker;
  let titles;
  let chapter;

  function seek(ms) {
    elapsed = Math.min(ms, 15000);

    bar.value = elapsed;

    get('time').textContent =
      '0:' +
      String(Math.floor(elapsed / 1000)).padStart(2, '0') +
      ' / 0:15';

    bar.setAttribute(
      'aria-valuetext',
      (elapsed / 1000).toFixed(1) + ' of 15 seconds'
    );

    const t = elapsed / 15000;

    const i = t < .32 ? 0 : t < .68 ? 1 : 2;

    // Cinematic chapter transitions.

    if (i !== chapter) {
      chapter = i;

      get('small').textContent = [
        '01   /   Silhouette',
        '02   /   Detail',
        '03   /   The final frame'
      ][i];

      get('h2').textContent = titles[i][0];
      get('p').textContent = titles[i][1];

      if (!reduced.matches && playing) {
        get('section').animate(
          [
            {
              opacity: 0,
              transform: 'translateY(12px)'
            },
            {
              opacity: 1,
              transform: 'none'
            }
          ],
          {
            duration: 700,
            easing: 'ease-out'
          }
        );
      }
    }

    // Continuous camera choreography.

    const detail = Math.sin(Math.PI * t) ** 4;

    const arc = (
      1 - Math.cos(Math.PI * t)
    ) / 2;

    scene.film({
      angle: -1.38 + 1.68 * arc,
      pitch: .18 + .29 * arc + .49 * detail,
      zoom: 1.03 + .48 * detail,
      focus: .46 + .48 * detail
    });
  }

  function pause() {
    cancelAnimationFrame(frame);

    playing = false;

    play.textContent =
      elapsed >= 15000 ? 'Replay' : 'Play';
  }

  function tick() {
    seek(performance.now() - start);

    if (elapsed >= 15000) {
      pause();
    } else {
      frame = requestAnimationFrame(tick);
    }
  }

  function run() {
    if (elapsed >= 15000) {
      elapsed = 0;
    }

    playing = true;
    play.textContent = 'Pause';

    start = performance.now() - elapsed;

    tick();
  }

  play.onclick = () => {
    playing ? pause() : run();
  };

  bar.oninput = () => {
    playing = false;
    seek(bar.valueAsNumber);
    pause();
  };

  get('header button').onclick = () => d.close();

  document.addEventListener('visibilitychange', () => {
    if (d.open && document.hidden) {
      pause();
    }
  });

  launch.onclick = () => {
    const s = read();

    const name =
      findFlavour(s.flavour)?.name ||
      s.shape + ' cake';

    titles = [
      [
        s.shape,
        s.tiers === 'Two' ? 'Two tiers' : 'Single tier'
      ],
      [
        s.finish,
        [
          ...new Set(s.placements.map(p => p.type))
        ].join(' · ') || s.colour
      ],
      [
        s.message.trim() || name,
        s.message.trim() ? name : s.finish
      ]
    ];

    chapter = -1;

    d.style.setProperty(
      '--glow',
      s.appearance?.icingColour || colours[s.colour]
    );

    // Preserve the studio's original layout.

    marker = document.createElement('div');
    marker.style.height = stage.offsetHeight + 'px';

    stage.before(marker);

    d.showModal();

    // Move the actual live cake into the film.

    get('.screen').append(stage);

    scene.resize();

    elapsed = 0;

    if (reduced.matches) {
      seek(15000);
      pause();
    } else {
      run();
    }
  };
  // Connect cinematic playback to film export.

addExport(d, () => {

  pause();

  return {
    seek,
    elapsed,
    titles,
    resize: () => scene.resize()
  };

});
  d.onclose = () => {
    pause();

    marker.replaceWith(stage);

    scene.film(null);
    scene.resize();

    launch.focus({
      preventScroll: true
    });
  };
}