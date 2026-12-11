import mongoose from 'mongoose'

const registrationResponseSchema = new mongoose.Schema({
  fieldId: { type: String, required: true, maxlength: 64 },
  label: { type: String, required: true, maxlength: 120 },
  value: { type: mongoose.Schema.Types.Mixed, required: true },
}, { _id: false, strict: 'throw' })

const registrationSchema = new mongoose.Schema({
  registrationId: { type: String, required: true, unique: true, index: true },
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  organization: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
  attendeeEmail: { type: String, trim: true, lowercase: true, default: undefined },
  responses: { type: [registrationResponseSchema], required: true },
  ticketCategory: { type: mongoose.Schema.Types.ObjectId, default: null },
  registeredAt: { type: Date, default: Date.now, required: true },
}, { timestamps: true, strict: 'throw' })

registrationSchema.index({ organization:  1, event: 1, registeredAt: -1 })
registrationSchema.index({ event: 1, attendeeEmail: 1 }, { unique: true, partialFilterExpression: { attendeeEmail: { $type: 'string' } } })

export default mongoose.model('Registration', registrationSchema)
