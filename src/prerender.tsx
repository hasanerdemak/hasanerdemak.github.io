import { renderToString } from 'react-dom/server'
import { App } from './App'
import { jobs, links, portrait } from './content'

export const render = () => renderToString(<App />)

const site = 'https://hasanerdemak.github.io/'

export const structuredData = () => {
  const job = jobs.find((j) => j.company === 'Solarity AI')!
  const data = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: site,
    mainEntity: {
      '@type': 'Person',
      name: 'Hasan Erdem Ak',
      url: site,
      image: new URL(portrait, site).href,
      jobTitle: job.role,
      worksFor: { '@type': 'Organization', name: job.company },
      alumniOf: { '@type': 'CollegeOrUniversity', name: 'TOBB ETU' },
      sameAs: [links.linkedin, links.github],
    },
  }
  // An unescaped "<" could close the script tag early.
  return JSON.stringify(data).replace(/</g, '\\u003c')
}
