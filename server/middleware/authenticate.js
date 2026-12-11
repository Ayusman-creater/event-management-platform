import jwt from 'jsonwebtoken'
import { authCookieName } from '../config/auth.js'
import Organization from '../models/Organization.js'

export async function authenticate(req, res, next) {
  const token = req.cookies?.[authCookieName]

  if (!token) {
    return res.status(401).json({ success: false, message: 'Authentication required' })
  }

  let payload
  try {
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'replace_with_a_long_random_secret') {
      return res.status(500).json({ success: false, message: 'Authentication is not configured' })
    }
    payload = jwt.verify(token, process.env.JWT_SECRET)
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired authentication session' })
  }

  if (typeof payload !== 'object' || typeof payload.sub !== 'string') {
    return res.status(401).json({ success: false, message: 'Invalid authentication session' })
  }

  try {
    const organization = await Organization.findById(payload.sub)

    if (!organization) {
      return res.status(401).json({ success: false, message: 'Authentication required' })
    }
    if (organization.status !== 'active') {
      return res.status(403).json({ success: false, message: 'This organization is inactive' })
    }

    // Future tenant-owned controllers must scope queries with this ID, never a client-supplied organization ID.
    req.organization = organization
    return next()
  } catch (error) {
    return next(error)
  }
}
