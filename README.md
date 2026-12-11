# Crumbform — Interactive Cake Studio

Design a cake in the browser, remix a collection piece and take away a printable design sheet. Crumbform is a fictional portfolio project. Its menu and CAD estimates are examples. The app requires no account and accepts no orders.

Built with HTML, CSS, ES modules, Three.js, Canvas 2D and jsPDF. The collection artwork was rendered in Blender. See [the editing guide](PROJECT-STRUCTURE.md) for the file map.

## Try it locally

From the project root, run `python3 -m http.server 8000` and open `http://localhost:8000/`. On Windows you can also use `py -m http.server 8000`. Open the site over HTTP so that the JavaScript modules load. No build step or package install is required.

1. Change the featured cake on the homepage. Scroll through the four stages of assembly.
2. Open a collection study. Take its colours and tier count into the studio, or save it to favourites.
3. Pick Black Sesame on the flavours page. Try its palette, switch to chocolate drip and add a cherry with Decorate.
4. Save the design sheet as a PDF. Build a design brief to add an occasion and guest count, then copy the summary or save it as text.

The collection artwork is a visual reference. Its fine decoration is rendered separately from the interactive model.

## How it works

- `js/data/` holds the 17 cake studies and 20 flavour palettes. The flavour menu and custom estimates serve different purposes. The base rate already includes flavour.
- `js/customizer.js` validates design links and coordinates history, local saves, placement and export.
- `js/cake-scene.js` draws the cake in WebGL 2 with Three.js. `js/cake-renderer.js` supplies an interactive Canvas 2D view when WebGL is unavailable. Both use the same outlines, lettering logic and tier-relative decoration coordinates.
- `js/cake-pricing.js` calculates the itemised CAD example used in the editor and PDF.
- `art/render.py` generates the original collection and assembly images. The WebP assets ship with the app. To regenerate them with Blender 4.3, run `blender -b -t 8 -P art/render.py`. Append `-- 0` to render only the first study.

## Privacy

The theme switch is in the header on every page. Crumbform follows your device until you choose a theme. The preference, favourites and last design are stored in this browser. A copied design URL includes its message and decoration coordinates in the fragment. Anyone with the URL can read them. The brief and PDF are created locally. No contact information is requested.

## Checks and credits

Run `node tests/theme.mjs` to check theme preference, page entry points and colour contrast. With Node 24, run `node tests/links.mjs` to check local references and page navigation. Run `node tests/studio.mjs` to test the collection assets, editor presets, colour contrast and itemised totals. Run `node tests/geometry.mjs` to construct all 30 shape, tier and finish combinations with a test renderer. This checks the meshes without drawing pixels. For visual testing, try a WebGL 2 browser and a browser with it disabled. Verify rotation, top and side placement, undo, export and the brief.

The self-hosted Three.js r170, OrbitControls and jsPDF 4.2.1 distributions include their licence notices under `js/vendor/`. DM Sans, DM Mono and Instrument Serif ship with their Open Font Licences in `assets/fonts/`.

## Hosting on GitHub Pages

Use a fresh repository. Commit the contents of the Crumbform folder with `index.html` at the repository root. Keep the subfolders intact. In Settings, open Pages. Under Build and deployment select **Deploy from a branch**, choose **main** and **/(root)**, then save. This version uses relative paths and needs no custom deployment workflow. Verify the published link in a signed-out browser before using it on a résumé.
