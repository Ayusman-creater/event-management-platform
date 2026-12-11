import multer from 'multer'

const acceptedMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 2,
    fields: 16,
    fieldSize: 64 * 1024,
    parts: 18,
  },
  fileFilter(_req, file, callback) {
    if (!acceptedMimeTypes.has(file.mimetype)) {
      const error = new Error('Only JPG, PNG, and WebP images are supported')
      error.statusCode = 400
      return callback(error)
    }
    return callback(null, true)
  },
}).fields([
  { name: 'banner', maxCount: 1 },
  { name: 'logo', maxCount: 1 },
])

export function uploadEventMedia(req, res, next) {
  upload(req, res, (error) => {
    if (!error) return next()

    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ success: false, message: 'Each event image must be 5 MB or smaller' })
    }
    if (error instanceof multer.MulterError) {
      return res.status(400).json({ success: false, message: 'Invalid event media upload' })
    }

    return res.status(error.statusCode || 400).json({
      success: false,
      message: error.message || 'Event media upload failed',
    })
  })
}
