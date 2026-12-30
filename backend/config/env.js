const path = require('node:path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const parseCorsOrigins = (value) => {
  if (!value) {
    return ['http://localhost:5173', 'http://127.0.0.1:5173'];
  }
  return value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
};

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number.parseInt(process.env.PORT || '5000', 10),
  mongoUri: process.env.MONGO_URI || '',
  jwtSecret:
    process.env.JWT_SECRET ||
    (process.env.NODE_ENV === 'test' ? 'test-only-jwt-secret-key-min-32-chars' : ''),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigins: parseCorsOrigins(process.env.CORS_ORIGIN),
  seedOfficerName: process.env.SEED_OFFICER_NAME || 'Placement Cell Admin',
  seedOfficerEmail: process.env.SEED_OFFICER_EMAIL || 'placement@college.edu',
  seedDefaultPassword: process.env.SEED_DEFAULT_PASSWORD || '',
  sqliteDbPath: process.env.SQLITE_DB_PATH
    ? path.resolve(__dirname, '..', process.env.SQLITE_DB_PATH)
    : path.resolve(__dirname, '..', 'data', 'placement_audit.sqlite'),
};

const validateEnv = () => {
  if (env.nodeEnv === 'test') return;

  if (!env.mongoUri) {
    throw new Error('MONGO_URI environment variable is required to connect to MongoDB Atlas.');
  }

  if (!env.jwtSecret || env.jwtSecret.length < 32) {
    throw new Error('JWT_SECRET environment variable is required and must be at least 32 characters long.');
  }
};

module.exports = { env, validateEnv };
