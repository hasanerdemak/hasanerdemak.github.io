# hasanerdemak.github.io

My portfolio, set in a Turkish bath. Hold to pour out a bowl of light, watch the hall being built from it, then step through five projects. Particles gather over the marble and become a working model of each one. On the about page they become a photo, one point of it per particle.

```
npm install
npm run dev
npm run build
```

| Path | Content |
|---|---|
| `src/App.tsx`, `src/content.ts` | The page and its text |
| `src/useHall.ts` | Routes (`#home`, `#work/trim`, `#project/trim`, `#about`, `#contact`), keyboard, wheel and touch |
| `src/engine/stage.ts` | Renderer, camera, exposure and quality levels |
| `src/engine/room.ts` | The hall: baked light, wet floor, and the wave that builds it |
| `src/engine/drops.ts` | The particles, simulated on the GPU |
| `src/engine/forms/` | One file per model: each writes the position, size, colour and turn of its elements, and the particles settle on them |
| `tools/room/` | The hall itself: a Blender script that models it, bakes daylight and lamps, and packs both |
| `src/data/turkey.json` | Map built from the dataset of [AI-Logistics-Centers-Turkey-LP](https://github.com/hasanerdemak/AI-Logistics-Centers-Turkey-LP) |
| `tools/portrait/` | Packs the photo and its depth into `public/images/portrait.webp` |

To rebuild the hall (Blender 5.2, an RTX card, Python with Pillow):

```
cd tools/room
blender -b --factory-startup -P room.py -- bake 176
python encode.py ../../public/room
```

then copy `out/room.bin` and `out/room.json` to `public/room`.

The entrance is inspired by [bricelab.dev](https://bricelab.dev) by Brice Deguigne, [described on Codrops](https://tympanus.net/codrops/2026/11/25/brice-deguigne-3d-portfolio/). All models, light and code here are my own.

The build prerenders the page, so the text is there without JavaScript. Visitors without WebGL get the same page without the hall.
