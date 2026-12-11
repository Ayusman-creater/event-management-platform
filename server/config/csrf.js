import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

export const csrfCookieName = 'event_management_csrf'
const csrfTokenLifetimeSeconds = 2 * 60 * 60

function getSecret() {
  const secret = process.env.JWT_SECRET
  if (!secret || secret === 'replace_with_a_long_random_secret') {
    throw new Error('CSRF signing secret is not configured')
  }
  return secret
}

export function createCsrfToken(now = Math.floor(Date.now() / 1000)) {
  const timestamp = String(now)
  const nonce = randomBytes(32).toString('hex')
  const signature = createHmac('sha256', getSecret()).update(`${timestamp}.${nonce}`).digest('hex')
  return `${timestamp}.${nonce}.${signature}`
}

export function isValidCsrfToken(token, now = Math.floor(Date.now() / 1000)) {
  if (typeof token !== 'string') return false
  const [timestamp, nonce, signature, ...extra] = token.split('.')
  const issuedAt = Number(timestamp)

  if (
    extra.length > 0
    || !/^\d{1,12}$/.test(timestamp || '')
    || !Number.isSafeInteger(issuedAt)
    || issuedAt > now
    || now - issuedAt > csrfTokenLifetimeSeconds
    || !/^[a-f0-9]{64}$/.test(nonce || '')
    || !/^[a-f0-9]{64}$/.test(signature || '')
  ) return false

  let expected
  try {
    expected = createHmac('sha256', getSecret()).update(`${timestamp}.${nonce}`).digest()
  } catch {
    return false
  }
  const provided = Buffer.from(signature, 'hex')
  return provided.length === expected.length && timingSafeEqual(provided, expected)
}

export function getCsrfCookieOptions() {
  const isProduction = process.env.NODE_ENV === 'production'
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/',
    maxAge: csrfTokenLifetimeSeconds * 1000,
  }
}

export function constantTimeTokenMatch(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string') return false
  const leftBuffer = Buffer.from(left)
  const rightBuffer = Buffer.from(right)
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer)
}
