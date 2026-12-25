import { renderToStaticMarkup, renderToString } from 'react-dom/server'
import { App } from './App'
import { jobs, links, portrait } from './content'
import { Head, site } from './Head'
import { paths, type Lang, type Text } from './lang'

const university: Text = { en: 'TOBB ETU', tr: 'TOBB ETÜ' }

function structuredData(lang: Lang) {
  const job = jobs.find((j) => j.company === 'Solarity AI')!
  const data = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: site + paths[lang],
    inLanguage: lang,
    mainEntity: {
      '@type': 'Person',
      name: 'Hasan Erdem Ak',
      url: site + paths.en,
      image: site + portrait,
      jobTitle: job.role[lang],
      worksFor: { '@type': 'Organization', name: job.company },
      alumniOf: { '@type': 'CollegeOrUniversity', name: university[lang] },
      sameAs: [links.linkedin, links.github],
    },
  }
  // An unescaped "<" could close the script tag early.
  return JSON.stringify(data).replace(/</g, '\\u003c')
}

export const pages = (Object.keys(paths) as Lang[]).map((lang) => ({
  lang,
  path: paths[lang],
  head: `${renderToStaticMarkup(<Head lang={lang} />)}<script type="application/ld+json">${structuredData(lang)}</script>`,
  app: renderToString(<App lang={lang} />),
}))
