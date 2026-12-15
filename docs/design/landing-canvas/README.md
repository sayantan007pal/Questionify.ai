# Landing page design canvas

The source of the design canvas the landing page was planned on, made with Claude Design. It is kept here so the
design lives with the code; the canvas itself is no longer hosted.

| File | What it is |
| --- | --- |
| `canvas.json` | The canvas index: four artboards (laptop and mobile, light and dark), row titles and the plan note |
| `Main.dc.html` | The landing page as one responsive design component, with `dark` and `autoplay` tweaks |
| `LaptopDark.dc.html`, `Mobile.dc.html`, `MobileDark.dc.html` | The other three artboards; each imports `Main` |
| `landing.css` | The app's colour tokens (from `frontend/src/design-system/tokens.css`) and the responsive rules |

The `.dc.html` files use the Claude Design format (`{{ }}` holes, `<sc-for>`, `<dc-import>`) and render only inside a
Claude Design canvas: they load the canvas's `support.js`, which is not in this repo. To edit the design again, create a
new Claude Design canvas and add these files under its `project/` folder.

The shipped page has since moved on from this first design: it is now built from the design-system components
themselves, so it matches the app screens. It is `frontend/src/design-system/templates/LandingScreen.tsx`; screenshots of it are in
[`../screens`](../screens) (`landing-*.png`).
