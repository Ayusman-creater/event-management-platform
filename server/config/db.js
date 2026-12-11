import mongoose from 'mongoose'

const databaseName = 'event_management_db'

function getSafeErrorMessage(error) {
  return error.message?.replace(/mongodb(?:\+srv)?:\/\/\S+/gi, '[redacted MongoDB URI]') || error.name
}

mongoose.connection.on('error', (error) => {
  console.error(`MongoDB connection error: ${getSafeErrorMessage(error)}`)
})

mongoose.connection.on('disconnected', () => {
  console.warn('MongoDB disconnected')
})

export async function connectDB() {
  const uri = process.env.MONGODB_URI

  if (!uri) {
    throw new Error('MONGODB_URI is missing')
  }

  await mongoose.connect(uri, { dbName: databaseName })
  console.log(`MongoDB connected to ${databaseName}`)
}
