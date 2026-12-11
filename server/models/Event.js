import mongoose from 'mongoose'

const landingPageItemSchema = new mongoose.Schema({
  title: { type: String, trim: true, maxlength: 160, default: '' },
  detail: { type: String, trim: true, maxlength: 1200, default: '' },
}, { _id: false, strict: 'throw' })

const landingPageSectionSchema = new mongoose.Schema({
  id: { type: String, required: true, trim: true, maxlength: 64 },
  type: {
    type: String,
    required: true,
    enum: ['about', 'highlights', 'schedule', 'speakers', 'sponsors', 'venue', 'faqs', 'contact'],
  },
  heading: { type: String, required: true, trim: true, minlength: 1, maxlength: 120 },
  enabled: { type: Boolean, required: true, default: true },
  order: { type: Number, required: true, min: 0, max: 19 },
  content: {
    text: { type: String, trim: true, default: '', maxlength: 5000 },
    items: { type: [landingPageItemSchema], default: [] },
  },
}, { _id: false, strict: 'throw' })

const landingPageSchema = new mongoose.Schema({
  sections: {
    type: [landingPageSectionSchema],
    default: [],
    validate: {
      validator(sections) {
        const orders = sections.map((section) => section.order).sort((left, right) => left - right)
        return sections.length <= 20 && orders.every((order, index) => order === index)
      },
      message: 'Landing page section order must be unique and contain no more than 20 sections',
    },
  },
  theme: {
    primaryColor: { type: String, default: '#4f46e5', match: /^#[0-9a-fA-F]{6}$/ },
    backgroundColor: { type: String, default: '#f8fafc', match: /^#[0-9a-fA-F]{6}$/ },
    fontFamily: { type: String, enum: ['Inter', 'Arial', 'Georgia', 'Trebuchet MS'], default: 'Inter' },
    bannerUrl: {
      type: String,
      trim: true,
      default: '',
      maxlength: 2048,
      validate: {
        validator(value) {
          if (!value) return true
          try {
            return ['http:', 'https:'].includes(new URL(value).protocol)
          } catch {
            return false
          }
        },
        message: 'Landing page banner must use an HTTP or HTTPS URL',
      },
    },
  },
}, { _id: false, strict: 'throw' })

const registrationFieldSchema = new mongoose.Schema({
  id: { type: String, required: true, trim: true, maxlength: 64 },
  label: { type: String, required: true, trim: true, minlength: 1, maxlength: 120 },
  type: { type: String, required: true, enum: ['text', 'email', 'phone', 'textarea', 'select', 'checkbox'] },
  required: { type: Boolean, default: false },
  options: { type: [String], default: [], validate: (items) => items.length <= 30 },
  order: { type: Number, required: true, min: 0, max: 29 },
}, { _id: false, strict: 'throw' })

const registrationFormSchema = new mongoose.Schema({
  fields: { type: [registrationFieldSchema], default: [], validate: (fields) => fields.length <= 30 && new Set(fields.map((field) => field.id)).size === fields.length && fields.map((field) => field.order).sort((a, b) => a - b).every((order, index) => order === index) },
}, { _id: false, strict: 'throw' })

const ticketCategorySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 1, maxlength: 100 },
  description: { type: String, trim: true, default: '', maxlength: 1000 },
  price: { type: Number, required: true, min: 0 },
  capacity: { type: Number, required: true, min: 1, validate: Number.isInteger },
  availableQuantity: { type: Number, required: true, min: 0, validate: Number.isInteger },
  allocatedQuantity: { type: Number, default: 0, min: 0, validate: Number.isInteger },
  salesStartDate: { type: Date, required: true },
  salesEndDate: { type: Date, required: true },
  active: { type: Boolean, default: true },
}, { timestamps: true, strict: 'throw' })
ticketCategorySchema.pre('validate', function validateTicketDates() {
  if (this.salesStartDate && this.salesEndDate && this.salesEndDate <= this.salesStartDate) this.invalidate('salesEndDate', 'Sales end date must be after start date')
  if (this.capacity < this.allocatedQuantity) this.invalidate('capacity', 'Capacity cannot be lower than allocated tickets')
  if (this.availableQuantity > this.capacity || this.availableQuantity + this.allocatedQuantity > this.capacity) this.invalidate('availableQuantity', 'Available quantity exceeds capacity')
})

const eventSchema = new mongoose.Schema({
  organization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 160,
  },
  description: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 5000,
  },
  category: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 80,
  },
  eventDate: {
    type: Date,
    required: true,
  },
  startTime: {
    type: String,
    required: true,
    match: /^([01]\d|2[0-3]):[0-5]\d$/,
  },
  endTime: {
    type: String,
    required: true,
    match: /^([01]\d|2[0-3]):[0-5]\d$/,
    validate: {
      validator(value) {
        return !this.startTime || value > this.startTime
      },
      message: 'End time must be later than start time',
    },
  },
  venue: {
    type: String,
    trim: true,
    default: '',
    maxlength: 250,
    validate: {
      validator(value) {
        return this.eventMode !== 'offline' || Boolean(value)
      },
      message: 'Venue is required for offline events',
    },
  },
  eventMode: {
    type: String,
    enum: ['online', 'offline'],
    required: true,
  },
  organizerName: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 120,
  },
  organizerEmail: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    maxlength: 254,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid organizer email'],
  },
  organizerPhone: {
    type: String,
    required: true,
    trim: true,
    maxlength: 30,
    validate: {
      validator(value) {
        const digitCount = value.replace(/\D/g, '').length
        return /^\+?[0-9().\s-]+$/.test(value) && digitCount >= 7 && digitCount <= 15
      },
      message: 'Organizer phone must contain 7 to 15 digits',
    },
  },
  banner: {
    type: String,
    trim: true,
    default: '',
    maxlength: 2048,
  },
  logo: {
    type: String,
    trim: true,
    default: '',
    maxlength: 2048,
  },
  bannerPublicId: {
    type: String,
    trim: true,
    default: '',
    maxlength: 255,
  },
  logoPublicId: {
    type: String,
    trim: true,
    default: '',
    maxlength: 255,
  },
  landingPage: {
    type: landingPageSchema,
    default: undefined,
  },
  registrationForm: { type: registrationFormSchema, default: undefined },
  registrationOpen: { type: Boolean, default: true },
  tickets: { type: [ticketCategorySchema], default: [] },
  status: {
    type: String,
    enum: ['draft', 'published', 'closed', 'cancelled'],
    default: 'draft',
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
    match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    maxlength: 180,
  },
}, {
  timestamps: true,
})

eventSchema.index({ organization: 1, eventDate: 1 })
eventSchema.index({ organization: 1, status: 1 })

const Event = mongoose.model('Event', eventSchema)

export default Event
