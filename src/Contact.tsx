import { useState, type FormEvent } from 'react'
import { links } from './content'

export function Contact() {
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
          <h2>Tell me what you want to build</h2>
          <p>Write here or straight to my inbox.</p>
          <p className="row">
            <a href={`mailto:${links.email}`}>{links.email}</a>
            <a href={links.linkedin}>LinkedIn</a>
            <a href={links.github}>GitHub</a>
          </p>
        </div>
        <form onSubmit={submit}>
          <label>
            Name
            <input name="name" autoComplete="name" required />
          </label>
          <label>
            Email
            <input name="email" type="email" autoComplete="email" required />
          </label>
          <label>
            Message
            <textarea name="message" rows={4} required />
          </label>
          <button className="go" disabled={status === 'sending'}>
            {status === 'sending' ? 'Sending' : 'Send message'}
          </button>
          <p role="status">
            {status === 'sent' && 'Message sent.'}
            {status === 'failed' && `The message wasn’t sent. Try again, or write to ${links.email}.`}
          </p>
        </form>
      </div>
    </section>
  )
}
