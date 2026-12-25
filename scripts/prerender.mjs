import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { render, structuredData } from '../node_modules/.prerender/prerender.js'

const file = 'dist/index.html'
let html = readFileSync(file, 'utf8')
const fill = (marker, value) => {
  if (!html.includes(marker)) throw new Error(`${file} has no ${marker}`)
  html = html.replace(marker, () => value)
}
fill('<!--app-->', render())
fill('</head>', `  <script type="application/ld+json">${structuredData()}</script>\n  </head>`)
writeFileSync(file, html)
rmSync('node_modules/.prerender', { recursive: true })
