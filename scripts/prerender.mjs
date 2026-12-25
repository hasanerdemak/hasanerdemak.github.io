import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { pages } from '../node_modules/.prerender/prerender.js'

const template = readFileSync('dist/index.html', 'utf8')
for (const { lang, path, head, app } of pages) {
  let html = template
  const fill = (marker, value) => {
    if (!html.includes(marker)) throw new Error(`dist/index.html has no ${marker}`)
    html = html.replace(marker, () => value)
  }
  fill('<html lang="en">', `<html lang="${lang}">`)
  fill('</head>', `  ${head}\n  </head>`)
  fill('<!--app-->', app)
  mkdirSync(`dist${path}`, { recursive: true })
  writeFileSync(`dist${path}index.html`, html)
}
rmSync('node_modules/.prerender', { recursive: true })
