const mongoose = require('mongoose');
const { env } = require('./env');

const MONGO_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

const connectMongoDB = async (uriOverride) => {
  const uri = uriOverride || env.mongoUri;
  if (!uri) {
    throw new Error('Missing MongoDB connection URI (MONGO_URI).');
  }

  mongoose.set('strictQuery', true);

  const hasExplicitDb = (() => {
    try {
      const normalized = uri
        .replace(/^mongodb\+srv:\/\//, 'https://')
        .replace(/^mongodb:\/\//, 'http://');
      const parsed = new URL(normalized);
      return Boolean(parsed.pathname && parsed.pathname !== '/');
    } catch {
      return false;
    }
  })();

  await mongoose.connect(uri, {
    ...(hasExplicitDb ? {} : { dbName: 'placement_drive_db' }),
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
  });

  return mongoose.connection;
};

const disconnectMongoDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};

const getMongoStatus = () => ({
  state: MONGO_STATES[mongoose.connection.readyState] || 'unknown',
  readyState: mongoose.connection.readyState,
  databaseName: mongoose.connection.name || null,
});

module.exports = {
  connectMongoDB,
  disconnectMongoDB,
  getMongoStatus,
};
