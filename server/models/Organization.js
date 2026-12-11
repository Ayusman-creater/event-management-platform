import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'

const organizationSchema = new mongoose.Schema({
  organizationName: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 120,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    maxlength: 254,
  },
  phone: {
    type: String,
    required: true,
    trim: true,
    maxlength: 30,
  },
  password: {
    type: String,
    required: true,
    select: false,
  },
  logo: {
    type: String,
    trim: true,
    default: '',
    maxlength: 2048,
  },
  description: {
    type: String,
    trim: true,
    default: '',
    maxlength: 1000,
  },
  status: {
    type: String,
    enum: ['active', 'inactive'],
    default: 'active',
  },
}, {
  timestamps: true,
  toJSON: {
    transform(_document, value) {
      delete value.password
      delete value.__v
      return value
    },
  },
})

organizationSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return
  this.password = await bcrypt.hash(this.password, 12)
})

const Organization = mongoose.model('Organization', organizationSchema)

export default Organization
