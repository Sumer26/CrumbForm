// Run the actual scene builder without a GPU. The renderer records the scene
// graph for inspection instead of drawing pixels. Materials and meshes are real.
import { registerHooks } from 'node:module';
import assert from 'node:assert/strict';
import { initial, choices, defaultAppearance, colours } from '../js/config.js';

const vendor = new URL('../js/vendor/', import.meta.url);
const three = new URL('three.module.js', vendor);
const harness = `
  export * from '${three.href}';
  export class WebGLRenderer {
    constructor({ canvas }) {
      this.domElement = canvas;
      this.shadowMap = {};
    }
    setPixelRatio() {}
    setSize() {}
    setAnimationLoop(fn) { globalThis.drawFrame = fn; }
    render(scene) { globalThis.lastScene = scene; }
  }`;
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === 'three') return {
      shortCircuit: true, url: 'data:text/javascript,' + encodeURIComponent(harness)
    };
    if (specifier.startsWith('three/addons/')) return {
      shortCircuit: true, url: new URL(specifier.slice('three/addons/'.length), vendor).href
    };
    return next(specifier, context);
  }
});

class Canvas extends EventTarget {
  style = {};
  getRootNode() { return this; }
  getContext() {
    return {
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      putImageData() {},
      measureText: text => ({ width: text.length * 32 }),
      fillText() {}
    };
  }
}
globalThis.document = { createElement: () => new Canvas() };
globalThis.window = { devicePixelRatio: 1 };
globalThis.matchMedia = () => ({ matches: true });
globalThis.ResizeObserver = class { observe() {} };

const { createCakeScene } = await import('../js/cake-scene.js');
const host = { clientWidth: 640, clientHeight: 480, dataset: {}, replaceChildren() {} };
const scene = createCakeScene(host, () => {}, () => {});
let built = 0;
for (const shape of choices.shape) {
  for (const tiers of choices.tiers) {
    for (const finish of choices.finish) {
      const placements = [
        { type: 'Cherries', x: 0, z: -.56, y: 1, tier: tiers === 'Two' ? 1 : 0, surface: 'top' },
        { type: 'Pearls', x: 0, z: 1, y: .32, nx: 0, nz: 1, tier: 0, surface: 'side' }
      ];
      const design = { ...initial, shape, tiers, finish, appearance: defaultAppearance, placements };
      scene.update(design, colours[design.colour]);
      for (const view of ['decorate', 'side', 'write', 'rotate']) {
        scene.view(view);
        assert.equal(host.dataset.mode, view);
      }
      globalThis.drawFrame();
      const [cake, details] = globalThis.lastScene.children.filter(child => child.isGroup);
      const bodies = cake.children.filter(mesh => mesh.userData.surface && !mesh.userData.cap);
      assert.equal(bodies.length, tiers === 'Two' ? 2 : 1);
      assert.equal(details.children.length, placements.length);
      if (finish.includes('drip')) {
        const caps = cake.children.filter(mesh => mesh.userData.cap);
        assert.equal(caps.length, bodies.length);
      }
      for (const mesh of cake.children) {
        const geometry = mesh.geometry;
        geometry.computeBoundingSphere();
        assert(Number.isFinite(geometry.boundingSphere.radius) && geometry.boundingSphere.radius > 0);
        assert(geometry.getAttribute('normal').array.every(Number.isFinite));
      }
      built++;
    }
  }
}
console.log('Passed', built, 'Three.js geometry combinations. No GPU or pixel rendering tested.');
