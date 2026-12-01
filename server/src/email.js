import { Resend } from 'resend'

let client

function getClient() {
  if (!process.env.RESEND_API_KEY) return null
  client ??= new Resend(process.env.RESEND_API_KEY)
  return client
}

const oneLine = (value) => String(value).replace(/[\r\n]+/g, ' ').trim()

// Returns { sent: true } or { sent: false, error }. Never throws.
export async function sendContactEmail(message) {
  const resend = getClient()
  const to = process.env.CONTACT_TO_EMAIL
  const from = process.env.CONTACT_FROM

  const text = [
    `Name: ${message.name}`,
    `Email: ${message.email}`,
    `Discipline: ${message.discipline || '-'}`,
    `Target delivery: ${message.delivery || '-'}`,
    '',
    message.scope,
  ].join('\n')

  if (!resend || !to || !from) {
    console.log('--- Contact email NOT sent (email is not configured). Content: ---')
    console.log(text)
    console.log('-------------------------------------------------------------------')
    return { sent: false, error: 'Email is not configured' }
  }

  try {
    const { error } = await resend.emails.send({
      from,
      to,
      replyTo: message.email,
      subject: `New inquiry from ${oneLine(message.name)}`,
      text,
    })
    if (error) return { sent: false, error: error.message }
    return { sent: true }
  } catch (err) {
    return { sent: false, error: err.message }
  }
}
