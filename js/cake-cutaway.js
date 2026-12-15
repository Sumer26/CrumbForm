import * as THREE from 'three';
import { sliceOutline } from './outline.js';

// Reuse the existing cake geometry, textures and decoration positions.
export function createCakeCutaway({
  renderer,
  scene,
  cake,
  decorations,
  lettering,
  profile,
  shape
}) {

  const { right, front } = sliceOutline(shape);
  const wedge = new THREE.Group();
  const fixedFaces = new THREE.Group();
  const movingFaces = new THREE.Group();

  wedge.name = 'cake-slice';
  fixedFaces.name = 'cake-cut-faces';

  const originals = new Map();
  const materials = new Set();
  const geometries = new Set();

  const oldClipping = renderer.localClippingEnabled;

  const inside = [
    new THREE.Plane(new THREE.Vector3(1, 0, 0), 0),
    new THREE.Plane(new THREE.Vector3(0, 0, 1), 0)
  ];

  const outside = inside.map(plane => plane.clone().negate());

  renderer.localClippingEnabled = true;

  function clipped(material, planes, intersection) {
    const copy = material.clone();

    copy.clippingPlanes = planes;
    copy.clipIntersection = intersection;
    copy.clipShadows = true;

    materials.add(copy);

    return copy;
  }

  // Create the moving slice from the actual cake.
  // Geometry and textures remain shared with the original.
  for (const source of [cake, decorations, lettering].filter(Boolean)) {
    const copy = source.clone(true);

    copy.traverse(object => {
      if (!object.isMesh) return;

      const list = Array.isArray(object.material)
        ? object.material
        : [object.material];

      const next = list.map(material =>
        clipped(material, inside, false)
      );

      object.material = Array.isArray(object.material)
        ? next
        : next[0];
    });

    wedge.add(copy);

    // Remove the same wedge from the stationary cake.
    source.traverse(object => {
      if (!object.isMesh) return;

      originals.set(object, object.material);

      const list = Array.isArray(object.material)
        ? object.material
        : [object.material];

      const next = list.map(material =>
        clipped(material, outside, true)
      );

      object.material = Array.isArray(object.material)
        ? next
        : next[0];
    });
  }

  // A subtle, deterministic crumb texture.
  const pixels = new Uint8Array(128 * 128 * 4);
  let seed = 173;

  for (let i = 0; i < pixels.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;

    const value = seed % 17 === 0
      ? 142
      : 222 + seed % 34;

    pixels.set([value, value, value, 255], i);
  }

  const crumb = new THREE.DataTexture(pixels, 128, 128);

  crumb.wrapS = THREE.RepeatWrapping;
  crumb.wrapT = THREE.RepeatWrapping;
  crumb.repeat.set(2, 1);
  crumb.needsUpdate = true;

  const sizes = profile.bands.length === 2
    ? [.06, .94]
    : [.26, .055, .055, .26, .055, .055, .26];

  const tiers = cake.children.filter(object =>
    object.userData.surface && !object.userData.cap
  );

  // Build the exposed interior for every existing tier.
  for (const tier of tiers) {
    const {
      base,
      height,
      radius
    } = tier.userData.surface;

    let y = base + height;

    profile.bands.forEach((part, index) => {
      const h = height * sizes[index];

      const material = new THREE.MeshStandardMaterial({
        color: profile.parts[part].colour,
        roughness: part === 0 ? .94 : .65,
        map: part === 0 ? crumb : null,
        bumpMap: part === 0 ? crumb : null,
        bumpScale: .009,
        side: THREE.DoubleSide
      });

      materials.add(material);

      const geometry = new THREE.PlaneGeometry(radius, h);
      geometries.add(geometry);

      const face = new THREE.Mesh(
  geometry,
  material
);

// Calculate the first cut face using the real outline.
face.scale.x = right.x;

face.position.set(
  radius * right.x / 2,
  y - h / 2,
  0
);

face.userData.part = part;

// Calculate the perpendicular cut face independently.
const other = face.clone();

other.scale.x = front.z;

other.rotation.y = Math.PI / 2;

other.position.set(
  0,
  y - h / 2,
  radius * front.z / 2
);

      fixedFaces.add(face, other);
      movingFaces.add(face.clone(), other.clone());

      y -= h;
    });
  }

  wedge.add(movingFaces);
  scene.add(wedge, fixedFaces);

  function set(value) {
    const progress = Math.max(0, Math.min(1, value));

    wedge.position.set(
      progress * 1.05,
      0,
      progress * 1.05
    );

    // Keep the clipping planes attached to the moving slice.
    inside[0].constant = -wedge.position.x;
    inside[1].constant = -wedge.position.z;

    fixedFaces.visible = progress > .001;
    movingFaces.visible = progress > .001;
  }

  set(0);

  return {
    set,

    dispose() {
      originals.forEach((material, object) => {
        object.material = material;
      });

      scene.remove(wedge, fixedFaces);

      materials.forEach(material => material.dispose());
      geometries.forEach(geometry => geometry.dispose());
      crumb.dispose();

      renderer.localClippingEnabled = oldClipping;
    }
  };
}