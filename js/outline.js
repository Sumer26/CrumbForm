import * as THREE from 'three';

// ==========================================
// CRUMBFORM — CAKE SHAPE GEOMETRY
// ==========================================

export function outline(type, radius) {
  const shape = new THREE.Shape();

  // HEART
  if (type === 'Heart') {

    shape.moveTo(0, -radius);

    shape.bezierCurveTo(
      -0.3 * radius, -0.65 * radius,
      -radius, -0.15 * radius,
      -radius, 0.38 * radius
    );

    shape.bezierCurveTo(
      -radius, radius,
      -0.25 * radius, 1.13 * radius,
      0, 0.58 * radius
    );

    shape.bezierCurveTo(
      0.25 * radius, 1.13 * radius,
      radius, radius,
      radius, 0.38 * radius
    );

    shape.bezierCurveTo(
      radius, -0.15 * radius,
      0.3 * radius, -0.65 * radius,
      0, -radius
    );

  // SQUARE
  } else if (type === 'Square') {

    const r = radius * 0.82;
    const corner = radius * 0.14;

    shape.moveTo(-r + corner, -r);

    shape.lineTo(r - corner, -r);

    shape.quadraticCurveTo(
      r, -r,
      r, -r + corner
    );

    shape.lineTo(r, r - corner);

    shape.quadraticCurveTo(
      r, r,
      r - corner, r
    );

    shape.lineTo(-r + corner, r);

    shape.quadraticCurveTo(
      -r, r,
      -r, r - corner
    );

    shape.lineTo(-r, -r + corner);

    shape.quadraticCurveTo(
      -r, -r,
      -r + corner, -r
    );

  // ROUND
  } else {

    shape.absarc(
      0,
      0,
      radius,
      0,
      Math.PI * 2,
      false
    );
  }

  return shape;
}

// ==========================================
// CRUMBFORM — SLICE REVEAL GEOMETRY
// ==========================================

// Cache calculated shapes for smoother animation.
const sections = new Map();

export function sliceOutline(type) {

  if (sections.has(type)) {
    return sections.get(type);
  }

  const shape = outline(type, 1);

  const ring = shape
    .getSpacedPoints(480)
    .slice(0, -1)
    .map(({ x, y }, i) => ({
      x,
      z: -y,
      along: i / 480
    }));

  // Calculate the angle of every outline point.
  const angle = p =>
    (
      Math.atan2(p.z, p.x) +
      2 * Math.PI
    ) % (2 * Math.PI);

  ring.sort((a, b) => angle(a) - angle(b));

  // Find the exact intersection with each cut.
  const axis = key => {

    for (let i = 0; i < ring.length; i++) {

      const a = ring[i];
      const b = ring[(i + 1) % ring.length];

      if (
        a[key] * b[key] > 0 ||
        a[key] === b[key]
      ) {
        continue;
      }

      const t =
        a[key] / (a[key] - b[key]);

      const other =
        key === 'x' ? 'z' : 'x';

      const d =
        a[other] +
        t * (b[other] - a[other]);

      if (d > 0) {

        return {
          [key]: 0,
          [other]: d,

          along:
            a.along +
            t * (
              b.along -
              a.along -
              Math.round(b.along - a.along)
            )
        };
      }
    }
  };

  const right = axis('z');
  const front = axis('x');

  const piece = p =>
    p.x > 0 && p.z > 0;

  const result = {

    right,
    front,

    // Removable cake slice.
    moving: [
      right,
      ...ring.filter(piece),
      front
    ],

    // Remaining cake body.
    fixed: [
      front,

      ...ring.filter(p =>
        !piece(p) &&
        !(
          (p.x === 0 && p.z > 0) ||
          (p.z === 0 && p.x > 0)
        )
      ),

      right
    ],

    // Shape-specific piping positions.
    piping: shape
      .getSpacedPoints(50)
      .slice(0, -1)
      .map(p => ({
        x: p.x,
        z: -p.y
      }))
  };

  sections.set(type, result);

  return result;
}