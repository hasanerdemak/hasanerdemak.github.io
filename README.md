# hasanerdemak.github.io

My portfolio: one page with my projects, experience and a contact form. Pictures load and sections appear as you scroll.

```
npm install
npm run dev
npm run build
```

| Path | Content |
|---|---|
| `src/content.ts` | All text and data: projects, products, services, jobs, tools, links |
| `src/App.tsx`, `src/Card.tsx`, `src/Contact.tsx` | The page, the project card with its picture viewer, and the contact form |
| `src/visuals.tsx` | Drawings for projects that have no pictures |
| `src/useReveal.ts` | Marks elements as they scroll into view, so the CSS can animate them |
| `tools/images/optimize.py` | Turns pictures into the WebP sizes the cards use |

## Adding things

**A product or a service:** add an entry to `products` or `services` in `src/content.ts`. Each section and its menu link stay hidden while its list is empty.

**Project pictures:** run the script (Python with Pillow), then set `shots` on the project to the number of pictures.

```
python tools/images/optimize.py <project id> <image>...
```

**The CV:** edit `tools/cv/cv.html` and print it to PDF without headers and footers:

```
chrome --headless --no-pdf-header-footer --print-to-pdf=public/Hasan_Erdem_Ak_CV.pdf tools/cv/cv.html
```

The build prerenders the page, so the text is there without JavaScript. It also writes the structured data about me (`src/prerender.tsx`). A new page needs its own entry in `public/sitemap.xml`.
