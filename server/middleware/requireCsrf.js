import { constantTimeTokenMatch, csrfCookieName, isValidCsrfToken } from '../config/csrf.js'

const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS'])

export function requireCsrf(req, res, next) {
  if (safeMethods.has(req.method)) return next()

  const cookieToken = req.cookies?.[csrfCookieName]
  const headerToken = req.get('x-csrf-token')
  if (!constantTimeTokenMatch(cookieToken, headerToken) || !isValidCsrfToken(cookieToken)) {
    return res.status(403).json({
      success: false,
      code: 'CSRF_INVALID',
      message: 'A valid CSRF token is required for this request',
    })
  }

  return next()
}
