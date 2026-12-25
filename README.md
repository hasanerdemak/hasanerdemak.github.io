# hasanerdemak.github.io

My portfolio: one page with my projects, experience and a contact form, in English at `/` and in Turkish at `/tr/`. Pictures load and sections appear as you scroll.

```
npm install
npm run dev
npm run build
```

| Path | Content |
|---|---|
| `src/content.ts` | Text and data: projects, products, services, jobs, tools, links |
| `src/lang.ts` | The languages, their addresses, and the `Text` type every translated string has |
| `src/Head.tsx` | Title, description and share tags of both pages |
| `src/App.tsx`, `src/Card.tsx`, `src/Contact.tsx` | The page, the project card with its picture viewer, and the contact form |
| `src/visuals.tsx` | Drawings for projects that have no pictures |
| `src/useReveal.ts` | Marks elements as they scroll into view, so the CSS can animate them |
| `tools/images/optimize.py` | Turns pictures into the WebP sizes the cards use |

## Adding things

**Any text:** write both languages next to each other, `{ en: 'Source', tr: 'Kaynak kodu' }`. The build fails when one is missing. Names that read the same in both are written once, as `same('Unity')`. In a component, `t({ en, tr })` from `useText()` picks the language of the page.

**A product or a service:** add an entry to `products` or `services` in `src/content.ts`. Each section and its menu link stay hidden while its list is empty.

**Project pictures:** run the script (Python with Pillow), then set `shots` on the project to the number of pictures.

```
python tools/images/optimize.py <project id> <image>...
```

**The CV:** edit `tools/cv/cv.html` and print it to PDF without headers and footers:

```
chrome --headless --no-pdf-header-footer --print-to-pdf=public/Hasan_Erdem_Ak_CV.pdf tools/cv/cv.html
```

The build prerenders the page, so the text is there without JavaScript. It also writes the structured data about me (`src/prerender.tsx`). Both pages come from the same `index.html`; `scripts/prerender.mjs` fills it once per language. A new page needs its own entry in `public/sitemap.xml`.
