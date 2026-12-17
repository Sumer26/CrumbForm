// CRUMBFORM — Continuous sprinkle brush

export function sprinkleBrush(canvas, stamp, reject) {
  let pen;

  function dab(event) {
    const error = stamp(event, pen);

    if (error) {
      pen.error = error;
    }
  }

  function move(event) {
    if (
      !pen ||
      event.pointerId !== pen.id
    ) return;

    const dx = event.clientX - pen.x;
    const dy = event.clientY - pen.y;

    const distance = Math.hypot(dx, dy);

    const steps = Math.min(
      64,
      Math.floor(distance / pen.gap)
    );

    for (
      let i = 0;
      i < steps && !pen.full;
      i++
    ) {
      pen.x += dx * pen.gap / distance;
      pen.y += dy * pen.gap / distance;

      dab({
        clientX: pen.x,
        clientY: pen.y
      });
    }

    if (steps === 64) {
      pen.x = event.clientX;
      pen.y = event.clientY;
    }
  }

  function end(event) {
    if (
      !pen ||
      pen.id !== event.pointerId
    ) return;

    if (event.type === 'pointerup') {
      move(event);
    }

    if (!pen.count && pen.error) {
      reject(pen.error);
    }

    pen = null;
  }

  canvas.addEventListener(
    'pointermove',
    move
  );

  for (const type of [
    'pointerup',
    'pointercancel',
    'lostpointercapture'
  ]) {
    canvas.addEventListener(type, end);
  }

  return event => {
    if (
      pen ||
      !event.isPrimary ||
      event.button !== 0
    ) return;

    canvas.setPointerCapture(
      event.pointerId
    );

    pen = {
      id: event.pointerId,

      x: event.clientX,
      y: event.clientY,

      count: 0,

      gap: Math.max(
        9,
        Math.min(
            canvas.clientWidth,
            canvas.clientHeight
        ) * .04
        ) * (
        canvas.getBoundingClientRect().width /
        canvas.clientWidth || 1
        )
    };

    dab(event);
  };
}