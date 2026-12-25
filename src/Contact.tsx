import { useState, type FormEvent } from 'react'
import { links } from './content'
import { useText } from './lang'

export function Contact() {
  const t = useText()
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    setStatus('sending')
    try {
      const response = await fetch('https://formspree.io/f/moveggzb', {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' },
      })
      if (!response.ok) throw new Error(`Formspree: ${response.status}`)
      form.reset()
      setStatus('sent')
    } catch {
      setStatus('failed')
    }
  }

  return (
    <section id="contact" className="wrap">
      <div className="contact" data-reveal>
        <div>
          <h2>{t({ en: 'Tell me what you want to build', tr: 'Ne yapmak istediğinizi anlatın' })}</h2>
          <p>{t({ en: 'Write here or straight to my inbox.', tr: 'Buradan ya da doğrudan e-posta adresime yazabilirsiniz.' })}</p>
          <p className="row">
            <a href={`mailto:${links.email}`}>{links.email}</a>
            <a href={links.linkedin}>LinkedIn</a>
            <a href={links.github}>GitHub</a>
          </p>
        </div>
        <form onSubmit={submit}>
          <label>
            {t({ en: 'Name', tr: 'Adınız' })}
            <input name="name" autoComplete="name" required />
          </label>
          <label>
            {t({ en: 'Email', tr: 'E-posta adresiniz' })}
            <input name="email" type="email" autoComplete="email" required />
          </label>
          <label>
            {t({ en: 'Message', tr: 'Mesajınız' })}
            <textarea name="message" rows={4} required />
          </label>
          <button className="go" disabled={status === 'sending'}>
            {status === 'sending' ? t({ en: 'Sending', tr: 'Gönderiliyor' }) : t({ en: 'Send message', tr: 'Mesajı gönder' })}
          </button>
          <p role="status">
            {status === 'sent' && t({ en: 'Message sent.', tr: 'Mesajınız gönderildi.' })}
            {status === 'failed' &&
              t({
                en: `The message wasn’t sent. Try again, or write to ${links.email}.`,
                tr: `Mesajınız gönderilemedi. Yeniden deneyin veya ${links.email} adresine yazın.`,
              })}
          </p>
        </form>
      </div>
    </section>
  )
}
