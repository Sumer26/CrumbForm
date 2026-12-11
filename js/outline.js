import * as THREE from 'three';

export function outline(type, radius) {
  const shape = new THREE.Shape();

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
  } else if (type === 'Square') {
    const r = radius * 0.82;
    const corner = radius * 0.14;

    shape.moveTo(-r + corner, -r);
    shape.lineTo(r - corner, -r);
    shape.quadraticCurveTo(r, -r, r, -r + corner);
    shape.lineTo(r, r - corner);
    shape.quadraticCurveTo(r, r, r - corner, r);
    shape.lineTo(-r + corner, r);
    shape.quadraticCurveTo(-r, r, -r, r - corner);
    shape.lineTo(-r, -r + corner);
    shape.quadraticCurveTo(-r, -r, -r + corner, -r);
  } else {
    shape.absarc(0, 0, radius, 0, Math.PI * 2, false);
  }

  return shape;
}
