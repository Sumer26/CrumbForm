export function addExport(film, snapshot) {

  const open = document.createElement('button');

  open.className = 'export-open';
  open.textContent = 'Export film ↓';

  film.querySelector('header button').before(open);

  // Export window

  const box = document.createElement('dialog');

  box.id = 'reel';
  box.setAttribute('aria-label', 'Export cake film');

  box.innerHTML = `
    <canvas
      width="1080"
      height="1920"
      aria-hidden="true"
    ></canvas>

    <video
      hidden
      playsinline
      controls
      aria-label="Your finished film"
    ></video>

    <div>
      <small>CRUMBFORM　/　09 × 16</small>

      <h2></h2>

      <p role="status"></p>

      <progress
        max="15000"
        aria-label="Recording progress"
      ></progress>

      <a hidden></a>

      <button autofocus>Cancel</button>
    </div>
  `;

  document.body.append(box);

  const $ = selector => box.querySelector(selector);

  const canvas = $('canvas');
  const ctx = canvas.getContext('2d');

  const video = $('video');
  const link = $('a');
  const meter = $('progress');

  let job;
  let url;

  // ========================================
  // PORTRAIT FILM COMPOSITION
  // ========================================

  function paint(ms, titles) {

    const src = film.querySelector('.art canvas');

    const glow =
      film.style.getPropertyValue('--glow') ||
      '#ebada2';

    // Cinematic background

    const gradient = ctx.createRadialGradient(
      540, 935, 20,
      540, 935, 1020
    );

    gradient.addColorStop(0, '#48303c');
    gradient.addColorStop(1, '#110d13');

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1080, 1920);

    // Cake-inspired ambient colour

    ctx.globalAlpha = .16;
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1080, 1920);

    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';

    function text(
      value,
      font,
      y,
      ink = '#fff2e4'
    ) {
      ctx.fillStyle = ink;
      ctx.font = font;
      ctx.fillText(value, 540, y, 890);
    }

    // Brand signature

    text(
      'Crumbform',
      '72px "Instrument Serif", serif',
      235
    );

    // Chapter selection

    const i =
      ms < 4800 ? 0 :
      ms < 10200 ? 1 : 2;

    const [title, sub] = titles[i];

    // Smooth chapter fades

    const fade = Math.min(
      1,
      Math.abs(ms - 4800) / 460,
      Math.abs(ms - 10200) / 460
    );

    // Live cake composition

    const size =
      1040 +
      40 * Math.sin(Math.PI * ms / 15000);

    ctx.drawImage(
      src,
      540 - size / 2,
      920 - size / 2,
      size,
      size
    );

    ctx.globalAlpha = fade;

    // Chapter heading

    text(
      [
        '01   /   SILHOUETTE',
        '02   /   DETAIL',
        '03   /   THE FINAL FRAME'
      ][i],
      '26px "DM Mono", monospace',
      335,
      '#ffcfb9'
    );

    // Automatically fit personalised text

    ctx.font =
      'italic 130px "Instrument Serif", serif';

    const px = Math.min(
      130,
      115700 / Math.max(
        1,
        ctx.measureText(title).width
      )
    );

    text(
      title,
      'italic ' + px + 'px "Instrument Serif", serif',
      1510 + 22 * (1 - fade)
    );

    text(
      sub,
      '36px "DM Sans", sans-serif',
      1595
    );

    ctx.globalAlpha = 1;

    // Minimal film progress accent

    ctx.fillStyle = '#ffffff38';
    ctx.fillRect(410, 1680, 260, 3);

    ctx.fillStyle = '#ffcfb9';

    ctx.fillRect(
      410,
      1680,
      260 * ms / 15000,
      3
    );

    meter.value = ms;
  }

  // ========================================
  // RECORDING CLEANUP
  // ========================================

  function end() {

    const j = job;

    if (!j) return;

    job = null;

    cancelAnimationFrame(j.frame);
    clearTimeout(j.timeout);

    if (j.rec?.state === 'recording') {
      j.rec.stop();
    }

    j.stream?.getTracks().forEach(track => {
      track.stop();
    });

    film.classList.remove('recording');

    j.resize();

    // Restore previous film position.

    j.seek(j.elapsed);
  }

  function fail(message) {

    end();

    canvas.hidden = true;
    meter.hidden = true;
    video.hidden = true;
    link.hidden = true;

    $('h2').textContent = 'Export stopped';
    $('p').textContent = message;
    $('button').textContent = 'Back to film';
  }

  // ========================================
  // CLOSE AND CANCEL
  // ========================================

  $('button').onclick = () => box.close();

  box.onclose = () => {

    end();

    video.pause();
    video.removeAttribute('src');
    video.load();

    link.removeAttribute('href');

    if (url) {
      URL.revokeObjectURL(url);
    }

    url = null;

    open.focus();
  };

  document.addEventListener(
    'visibilitychange',
    () => {
      if (job && document.hidden) {
        fail(
          'Keep this tab visible and try again.'
        );
      }
    }
  );

  // ========================================
  // START EXPORT
  // ========================================

  open.onclick = async () => {

    const j = job = snapshot();

    box.showModal();

    canvas.hidden = false;
    meter.hidden = false;

    video.hidden = true;
    link.hidden = true;

    meter.value = 0;

    $('h2').textContent = 'Making your film';

    $('p').textContent =
      '15 seconds · 1080 × 1920 · Keep this tab visible.';

    $('button').textContent = 'Cancel';

    const error = () => {
      if (job === j) {
        fail(
          'Recording failed. Try a recent version of Chrome or Safari.'
        );
      }
    };

    try {

      // Prefer MP4 where supported.

      const mimeType = [
        'video/mp4;codecs=avc1.42E028',
        'video/mp4',
        'video/webm;codecs=vp8',
        'video/webm'
      ].find(type =>
        window.MediaRecorder?.isTypeSupported(type)
      );

      if (!mimeType || !canvas.captureStream) {
        return fail(
          'This browser cannot record the film. Try Chrome or Safari.'
        );
      }

      // Wait for the editorial fonts.

      await Promise.all([
        document.fonts.ready,
        document.fonts.load(
          'italic 130px "Instrument Serif"'
        )
      ]);

      if (job !== j) return;

      // Prepare a square source for the portrait film.

      film.classList.add('recording');

      j.resize();

      if (job !== j) return;

      // Capture at a target of 30 frames per second.

      j.stream = canvas.captureStream(30);

      const rec = j.rec = new MediaRecorder(
        j.stream,
        {
          mimeType,
          videoBitsPerSecond: 8000000
        }
      );

      const chunks = [];

      rec.ondataavailable = event => {
        if (event.data.size) {
          chunks.push(event.data);
        }
      };

      rec.onerror = error;

      // ====================================
      // FINISHED VIDEO
      // ====================================

      rec.onstop = () => {

        if (job !== j) return;

        if (!chunks.length || meter.value < 15000) {
          return error();
        }

        const type = rec.mimeType.split(';')[0];

        const ext =
          type === 'video/mp4'
            ? 'mp4'
            : 'webm';

        const blob = new Blob(chunks, {
          type
        });

        end();

        url = URL.createObjectURL(blob);

        video.src = url;
        link.href = url;

        link.download =
          'Crumbform-Studio.' + ext;

        link.textContent =
          'Download ' + ext.toUpperCase() + ' ↓';

        canvas.hidden = true;
        meter.hidden = true;

        video.hidden = false;
        link.hidden = false;

        $('h2').textContent =
          'Your film is ready';

        $('p').textContent =
          '1080 × 1920 · ' +
          (blob.size / 1e6).toFixed(1) +
          ' MB · Silent';

        $('button').textContent =
          'Back to film';

        link.focus();
      };

      // ====================================
      // RECORD THE CINEMATIC SEQUENCE
      // ====================================

      j.seek(0);

      paint(0, j.titles);

      rec.start();

      let start;
      let last = -100;

      j.timeout = setTimeout(error, 25000);

      function frame() {

        if (job !== j) return;

        try {

          const now = performance.now();

          start ??= now;

          if (now - last < 32) {
            j.frame = requestAnimationFrame(frame);
            return;
          }

          last = now;

          const ms = Math.min(
            15000,
            now - start
          );

          j.seek(ms);

          paint(ms, j.titles);

          // Hold the final frame briefly.

          if (now - start < 15250) {
            j.frame = requestAnimationFrame(frame);
          } else {
            rec.stop();
          }

        } catch {
          error();
        }
      }

      j.frame = requestAnimationFrame(frame);

    } catch {
      error();
    }
  };
}