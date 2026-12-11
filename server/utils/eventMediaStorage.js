import { createHash, randomUUID } from 'node:crypto'
import { mkdir, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const serverDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const eventMediaDirectory = path.join(serverDirectory, 'uploads', 'events')

const imageFormats = {
  'image/jpeg': {
    extension: 'jpg',
    matches(buffer) {
      return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff
    },
  },
  'image/png': {
    extension: 'png',
    matches(buffer) {
      return buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    },
  },
  'image/webp': {
    extension: 'webp',
    matches(buffer) {
      return buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP'
    },
  },
}

export class EventMediaError extends Error {
  constructor(message, statusCode = 400) {
    super(message)
    this.name = 'EventMediaError'
    this.statusCode = statusCode
  }
}

function getCloudinaryConfig() {
  const config = {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  }
  if (Object.values(config).some((value) => !value || value.startsWith('replace_with_') || value.startsWith('your_'))) {
    throw new EventMediaError('Cloudinary image storage is not configured', 503)
  }
  return config
}

function cloudinarySignature(params, apiSecret) {
  const signedValues = Object.keys(params)
    .sort()
    .filter((key) => params[key] !== undefined && params[key] !== null && params[key] !== '')
    .map((key) => `${key}=${params[key]}`)
    .join('&')
  return createHash('sha1').update(`${signedValues}${apiSecret}`).digest('hex')
}

async function cloudinaryRequest(action, params, file) {
  const config = getCloudinaryConfig()
  const timestamp = Math.floor(Date.now() / 1000)
  const signedParams = { ...params, timestamp }
  const formData = new FormData()

  for (const [key, value] of Object.entries(signedParams)) formData.append(key, String(value))
  formData.append('api_key', config.apiKey)
  formData.append('signature', cloudinarySignature(signedParams, config.apiSecret))
  if (file) formData.append('file', new Blob([file.buffer], { type: file.mimetype }), file.filename)

  let response
  try {
    response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(config.cloudName)}/image/${action}`, {
      method: 'POST',
      body: formData,
      signal: AbortSignal.timeout(15_000),
    })
  } catch {
    throw new EventMediaError('Cloudinary image storage is temporarily unavailable', 502)
  }

  let body
  try {
    body = await response.json()
  } catch {
    throw new EventMediaError('Cloudinary returned an invalid response', 502)
  }
  if (!response.ok || body.error) {
    throw new EventMediaError('Cloudinary could not store the event image', 502)
  }
  return body
}

async function storeCloudinaryEventMedia(files, organizationId) {
  const urls = {}
  const publicIds = {}

  try {
    for (const field of ['banner', 'logo']) {
      const file = files[field]?.[0]
      if (!file) continue

      const format = imageFormats[file.mimetype]
      if (!format || !format.matches(file.buffer)) {
        throw new EventMediaError('The uploaded file is not a valid JPG, PNG, or WebP image')
      }

      const publicId = `event-management/${organizationId}/${randomUUID()}`
      const uploaded = await cloudinaryRequest('upload', { public_id: publicId }, {
        ...file,
        filename: `${randomUUID()}.${format.extension}`,
      })
      if (uploaded.public_id) publicIds[field] = uploaded.public_id
      if (!uploaded.secure_url || !uploaded.public_id) {
        throw new EventMediaError('Cloudinary returned incomplete event image details', 502)
      }
      urls[field] = uploaded.secure_url
    }
    return { urls, publicIds, filePaths: [] }
  } catch (error) {
    if (Object.keys(publicIds).length) {
      try {
        await removeCloudinaryMedia(Object.values(publicIds))
      } catch {
        console.error('Uncommitted Cloudinary event media cleanup failed')
      }
    }
    throw error
  }
}

export async function removeCloudinaryMedia(publicIds = []) {
  const safeIds = publicIds.filter((publicId) => /^event-management\/[a-f0-9]{24}\/[a-f0-9-]{36}$/.test(publicId))
  for (const publicId of safeIds) {
    const result = await cloudinaryRequest('destroy', { public_id: publicId, invalidate: true })
    if (!['ok', 'not found'].includes(result.result)) {
      throw new EventMediaError('Cloudinary could not remove replaced event media', 502)
    }
  }
}

function getPublicBaseUrl() {
  const configuredUrl = process.env.SERVER_PUBLIC_URL || `http://localhost:${process.env.PORT || 5000}`
  return configuredUrl.replace(/\/+$/, '')
}

async function removeFiles(filePaths) {
  await Promise.all(filePaths.map(async (filePath) => {
    try {
      await unlink(filePath)
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
    }
  }))
}

export async function storeEventMedia(files = {}, organizationId) {
  const uploadedFields = ['banner', 'logo'].filter((field) => files[field]?.[0])
  if (uploadedFields.length === 0) return { urls: {}, publicIds: {}, filePaths: [] }

  if (process.env.NODE_ENV === 'production') {
    return storeCloudinaryEventMedia(files, organizationId)
  }

  const urls = {}
  const publicIds = {}
  const filePaths = []

  try {
    await mkdir(eventMediaDirectory, { recursive: true })

    for (const field of uploadedFields) {
      const file = files[field][0]
      const format = imageFormats[file.mimetype]

      if (!format || !format.matches(file.buffer)) {
        throw new EventMediaError('The uploaded file is not a valid JPG, PNG, or WebP image')
      }

      const filename = `${randomUUID()}.${format.extension}`
      const filePath = path.join(eventMediaDirectory, filename)
      await writeFile(filePath, file.buffer, { flag: 'wx' })
      filePaths.push(filePath)
      urls[field] = `${getPublicBaseUrl()}/uploads/events/${filename}`
    }

    return { urls, publicIds, filePaths }
  } catch (error) {
    await removeFiles(filePaths)
    throw error
  }
}

export async function removeStoredEventMedia(filePaths) {
  await removeFiles(filePaths)
}

export async function removeEventMediaUrls(urls) {
  const baseUrl = new URL(getPublicBaseUrl())
  const paths = []

  for (const value of urls.filter(Boolean)) {
    try {
      const url = new URL(value, baseUrl)
      if (url.origin !== baseUrl.origin || !url.pathname.startsWith('/uploads/events/')) continue

      const filename = path.basename(decodeURIComponent(url.pathname))
      if (!/^[a-f0-9-]+\.(?:jpg|png|webp)$/.test(filename)) continue

      const filePath = path.resolve(eventMediaDirectory, filename)
      if (path.dirname(filePath) === eventMediaDirectory) paths.push(filePath)
    } catch {
      continue
    }
  }

  await removeFiles(paths)
}
