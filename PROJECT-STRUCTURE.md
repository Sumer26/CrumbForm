# Editing Crumbform

Start with the five HTML pages at the project root. Changes appear on refresh. Run the local server described in README.md to load the JavaScript modules.

## Where to edit

| Goal | Open | Find |
| --- | --- | --- |
| Change the homepage | `index.html` | `hero-title`, `data-feature`, `atelier` |
| Adjust the cake assembly on scroll | `js/cake-scroll.js` | `cake-scroll-story` and the styles inside its shadow root |
| Update the brand | All five HTML files, `assets/mark.svg` | Title, description, wordmark, footer and icon |
| Edit site colours and fonts | `css/crumbform.css` | The variables near the top. This stylesheet loads last. |
| Change the collection | `cakes.html`, `js/data/catalog.js`, `assets/` | Each slug matches a WebP filename. The last fields set the studio remix. |
| Change grouping or search | `js/collection-motion.js`, `js/collection-tools.js` | Scroll groups, filters and favourites |
| Change cake details | `js/cake-dialog.js` | Shared collection and brief dialog |
| Edit the flavour list | `flavours.html`, `js/data/menu.js`, `js/data/flavour-palettes.js` | Keep each palette key in sync with the menu category and name. |
| Change studio options | `design.html`, `js/config.js`, `js/studio-appearance.js` | Defaults, finishes, colour pickers and flavour palettes |
| Change the cake preview | `js/cake-scene.js`, `js/cake-renderer.js` | WebGL and Canvas 2D. Keep placement rules consistent in both. |
| Update estimates and exports | `js/cake-pricing.js`, `js/design-pdf.js` | The editor and PDF share one calculator. Menu prices are separate. |
| Edit the brief | `brief.html`, `css/contact.css`, `js/contact.js` | Questions, summary, copy and text export |
| Change the slideshow | `js/enquiry-inspiration.js` | The 7000 ms interval and automatic pause while details are open |

## Project notes

- The header and footer live directly in each HTML page. Keep the current navigation link unique in each menu. Shared navigation behaviour lives in `js/site.js`.
- `js/features.js` applies the saved or system theme before the page is painted. The header switch and dark palette are in `css/theme.css` and `js/theme-enabled.js`.
- `js/customizer.js` manages editing, undo, browser saves and links. `js/enquiry-cakes.js` loads the selected cake into the brief.
- `art/render.py` is optional. The 17 collection renders and four assembly frames are already in `assets/`. The script can replace these files when run.
- The tests use local files. See README.md for commands and the publishing checklist.
