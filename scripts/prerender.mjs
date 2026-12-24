import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { render } from '../node_modules/.prerender/prerender.js'

const file = 'dist/index.html'
const html = readFileSync(file, 'utf8')
if (!html.includes('<!--app-->')) throw new Error('dist/index.html has no <!--app--> placeholder')
writeFileSync(file, html.replace('<!--app-->', () => render()))
rmSync('node_modules/.prerender', { recursive: true })
