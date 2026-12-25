import '@fontsource-variable/manrope/wght.css'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { App } from './App'
import { Head } from './Head'
import { paths } from './lang'
import './style.css'

const lang = location.pathname.startsWith(paths.tr) ? 'tr' : 'en'
const root = document.getElementById('root')!
if (root.firstElementChild) hydrateRoot(root, <App lang={lang} />)
else {
  // Only the build prerenders. The dev server sends the bare index.html for both languages.
  document.documentElement.lang = lang
  createRoot(root).render(
    <>
      <Head lang={lang} />
      <App lang={lang} />
    </>,
  )
}
