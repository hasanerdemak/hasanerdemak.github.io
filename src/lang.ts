import { createContext, use } from 'react'

export type Lang = 'en' | 'tr'
/** A text in every language. Leaving one out fails the build. */
export type Text = Record<Lang, string>

export const paths: Text = { en: '/', tr: '/tr/' }

/** For names and other text that reads the same in every language. */
export const same = (text: string): Text => ({ en: text, tr: text })

export const LangContext = createContext<Lang>('en')

export function useText() {
  const lang = use(LangContext)
  return (text: Text) => text[lang]
}
