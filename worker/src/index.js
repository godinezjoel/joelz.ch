/**
 * joelz-contact — Cloudflare Worker that receives the contact form,
 * verifies the Cloudflare Turnstile token server-side and sends the
 * message to Joel's inbox via Resend.
 *
 * Secrets (set with `npx wrangler secret put <NAME>`):
 *   TURNSTILE_SECRET  – Turnstile secret key
 *   RESEND_API_KEY    – Resend API key
 * Vars (wrangler.toml): TO_EMAIL, FROM_EMAIL, ALLOWED_ORIGINS
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const LIMITS = { name: 120, email: 200, line: 200, message: 5000 }

function corsHeaders(origin, env) {
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim())
  const ok = allowed.includes(origin)
  return {
    'Access-Control-Allow-Origin': ok ? origin : allowed[0] || '',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  }
}

const json = (body, status, headers) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  })

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || ''
    const cors = corsHeaders(origin, env)

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
    if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405, cors)

    let data
    try {
      data = await request.json()
    } catch {
      return json({ ok: false, error: 'Invalid request.' }, 400, cors)
    }

    const name = String(data.name || '').trim()
    const email = String(data.email || '').trim()
    const line = String(data.line || '').trim()
    const message = String(data.message || '').trim()
    const token = String(data.token || '')

    // Honeypot: real users never fill this hidden field.
    if (data.website) return json({ ok: true }, 200, cors)

    if (!name || !email || !message || !EMAIL_RE.test(email)) {
      return json({ ok: false, error: 'Please fill in name, a valid email and a message.' }, 400, cors)
    }
    if (
      name.length > LIMITS.name ||
      email.length > LIMITS.email ||
      line.length > LIMITS.line ||
      message.length > LIMITS.message
    ) {
      return json({ ok: false, error: 'Message is too long.' }, 400, cors)
    }

    // 1. Verify Turnstile token
    const form = new FormData()
    form.append('secret', env.TURNSTILE_SECRET)
    form.append('response', token)
    const ip = request.headers.get('CF-Connecting-IP')
    if (ip) form.append('remoteip', ip)

    const verify = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: form,
    }).then((r) => r.json())

    if (!verify.success) {
      return json({ ok: false, error: 'Verification failed. Please try again.' }, 403, cors)
    }

    // 2. Send email via Resend
    const subject = line
      ? `Project inquiry — ${line} (${name})`
      : `Project inquiry from ${name}`
    const text = [
      `Name: ${name}`,
      `Email: ${email}`,
      line ? `Line / Project: ${line}` : null,
      '',
      message,
      '',
      '— sent from the joelz.ch contact form',
    ]
      .filter((l) => l !== null)
      .join('\n')

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.FROM_EMAIL,
        to: [env.TO_EMAIL],
        reply_to: email,
        subject,
        text,
      }),
    })

    if (!res.ok) {
      console.error('Resend error', res.status, await res.text())
      return json({ ok: false, error: 'Could not send right now. Please email me directly.' }, 502, cors)
    }

    return json({ ok: true }, 200, cors)
  },
}
