const mongoose = require('mongoose');
const { env } = require('./env');

async function connectDB(uri = env.mongoUri, dbName = env.mongoDbName) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, dbName ? { dbName } : undefined);
  return mongoose.connection;
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

module.exports = { connectDB, disconnectDB };
