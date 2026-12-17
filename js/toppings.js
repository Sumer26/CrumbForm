export const sizes = {
  Cherries: 1.3,
  Candles: 1.2,
  Pearls: 1.6,
  Sprinkles: 1
};

export const radius = {
  Cherries: .13,
  Candles: .06,
  Pearls: .065,
  Sprinkles: .14
};

export function spacing(a, b) {
  return a === 'Sprinkles' && b === a
    ? .15
    : radius[a] + radius[b];
}

export function scatter(index) {
  let seed = Math.imul(index + 1, 2654435761);

  const rand = () => (
    (
      seed = Math.imul(seed, 1664525) + 1013904223
    ) >>> 0
  ) / 4294967296;

  const dots = [];

  for (let n = 0; n < 60 && dots.length < 6; n++) {
    const x = (rand() - .5) * .18;
    const z = (rand() - .5) * .18;

    if (
      Math.hypot(x, z) > .095 ||
      dots.some(d =>
        Math.hypot(x - d.x, z - d.z) < .054
      )
    ) continue;

    dots.push({
      x,
      z,
      angle: rand() * Math.PI,
      length: .036 + rand() * .025,
      colour: Math.floor(rand() * 5)
    });
  }

  return dots;
}

export function drawTopping(
  ctx, p, index, a, angle, pitch
) {
  const size = sizes[p.type] || 1;

  ctx.scale(size, size);

  if (p.type !== 'Sprinkles') return;

  if (p.surface !== 'side') {
    ctx.scale(1, pitch);
    ctx.rotate(angle);
  }

  ctx.lineCap = 'round';
  ctx.lineWidth = 3.2;

  const mix = [
    '#fff2d8',
    '#cc7894',
    '#b5bb8d',
    '#cdb4d4',
    '#7a4932'
  ];

  for (const d of scatter(index)) {
    ctx.save();

    ctx.translate(d.x * 106, d.z * 106);
    ctx.rotate(d.angle);

    ctx.strokeStyle =
      a.sprinkleColour || mix[d.colour];

    ctx.beginPath();
    ctx.moveTo(-53 * d.length, 0);
    ctx.lineTo(53 * d.length, 0);
    ctx.stroke();

    ctx.restore();
  }
}