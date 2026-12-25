import { paths, type Lang, type Text } from './lang'

export const site = 'https://hasanerdemak.github.io'

const title: Text = { en: 'Hasan Erdem Ak, lead software engineer', tr: 'Hasan Erdem Ak, lider yazılım mühendisi' }
const description: Text = {
  en: 'Engineering manager and lead software engineer in Ankara. Web apps, mobile apps and SaaS products, for people and for AI agents.',
  tr: 'Ankara’da mühendislik yöneticisi ve lider yazılım mühendisi. İnsanlar ve AI agent’lar için web uygulamaları, mobil uygulamalar ve SaaS ürünleri.',
}
const shareText: Text = {
  en: 'Web apps, mobile apps and SaaS products, for people and for AI agents.',
  tr: 'İnsanlar ve AI agent’lar için web uygulamaları, mobil uygulamalar ve SaaS ürünleri.',
}
const shareImageAlt: Text = {
  en: 'Hi, I’m Hasan. I build web, mobile and SaaS products. Beside the text, a portrait of Hasan.',
  tr: 'Hasan’ın portresi ve yanında İngilizce bir yazı: “Hi, I’m Hasan. I build web, mobile and SaaS products.”',
}
const locale: Text = { en: 'en_GB', tr: 'tr_TR' }

/** The part of the document head that depends on the language. The rest is in index.html. */
export function Head({ lang }: { lang: Lang }) {
  return (
    <>
      <title>{title[lang]}</title>
      <meta name="description" content={description[lang]} />
      <link rel="canonical" href={site + paths[lang]} />
      <link rel="alternate" hrefLang="en" href={site + paths.en} />
      <link rel="alternate" hrefLang="tr" href={site + paths.tr} />
      <link rel="alternate" hrefLang="x-default" href={site + paths.en} />
      <meta property="og:locale" content={locale[lang]} />
      <meta property="og:locale:alternate" content={locale[lang === 'en' ? 'tr' : 'en']} />
      <meta property="og:url" content={site + paths[lang]} />
      <meta property="og:title" content={title[lang]} />
      <meta property="og:description" content={shareText[lang]} />
      <meta property="og:image:alt" content={shareImageAlt[lang]} />
    </>
  )
}
