import jwt from 'jsonwebtoken'

export const authCookieName = 'event_management_token'

export function getAuthCookieOptions() {
  const isProduction = process.env.NODE_ENV === 'production'

  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/',
  }
}

export function createAuthToken(organizationId) {
  const secret = process.env.JWT_SECRET
  if (!secret || secret === 'replace_with_a_long_random_secret') {
    throw new Error('JWT_SECRET is not configured')
  }

  return jwt.sign(
    { sub: organizationId.toString() },
    secret,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' },
  )
}

export function setAuthCookie(response, token) {
  response.cookie(authCookieName, token, getAuthCookieOptions())
}

export function clearAuthCookie(response) {
  response.clearCookie(authCookieName, getAuthCookieOptions())
}
