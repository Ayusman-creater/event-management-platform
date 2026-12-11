import bcrypt from 'bcryptjs'
import Organization from '../models/Organization.js'
import { clearAuthCookie, createAuthToken, setAuthCookie } from '../config/auth.js'
import { createCsrfToken, csrfCookieName, getCsrfCookieOptions } from '../config/csrf.js'
import { loginSchema, registerSchema } from '../validators/authValidators.js'

function validationResponse(res, error) {
  return res.status(400).json({
    success: false,
    message: 'Please correct the highlighted fields',
    errors: error.issues.map((issue) => ({
      field: issue.path[0],
      message: issue.message,
    })),
  })
}

function publicOrganization(organization) {
  return {
    id: organization.id,
    organizationName: organization.organizationName,
    email: organization.email,
    phone: organization.phone,
    logo: organization.logo,
    description: organization.description,
    status: organization.status,
    createdAt: organization.createdAt,
    updatedAt: organization.updatedAt,
  }
}

function sendSession(res, organization) {
  const token = createAuthToken(organization._id)
  setAuthCookie(res, token)
  return publicOrganization(organization)
}

export async function register(req, res, next) {
  const parsed = registerSchema.safeParse(req.body)
  if (!parsed.success) return validationResponse(res, parsed.error)

  try {
    const organization = await Organization.create(parsed.data)
    const safeOrganization = sendSession(res, organization)

    return res.status(201).json({
      success: true,
      message: 'Organization registered successfully',
      data: { organization: safeOrganization },
    })
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({ success: false, message: 'An organization with this email already exists' })
    }
    if (error?.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: 'Organization details are invalid' })
    }
    return next(error)
  }
}

export async function login(req, res, next) {
  const parsed = loginSchema.safeParse(req.body)
  if (!parsed.success) return validationResponse(res, parsed.error)

  try {
    const organization = await Organization.findOne({ email: parsed.data.email }).select('+password')
    if (!organization || !(await bcrypt.compare(parsed.data.password, organization.password))) {
      return res.status(401).json({ success: false, message: 'Email or password is incorrect' })
    }
    if (organization.status !== 'active') {
      return res.status(403).json({ success: false, message: 'This organization is inactive' })
    }

    const safeOrganization = sendSession(res, organization)
    return res.status(200).json({
      success: true,
      message: 'Login successful',
      data: { organization: safeOrganization },
    })
  } catch (error) {
    return next(error)
  }
}

export function logout(_req, res) {
  clearAuthCookie(res)
  return res.status(200).json({ success: true, message: 'Logged out successfully' })
}

export function me(req, res) {
  return res.status(200).json({
    success: true,
    data: { organization: publicOrganization(req.organization) },
  })
}

export function issueCsrfToken(_req, res) {
  const csrfToken = createCsrfToken()
  res.cookie(csrfCookieName, csrfToken, getCsrfCookieOptions())
  return res.status(200).json({ success: true, data: { csrfToken } })
}
