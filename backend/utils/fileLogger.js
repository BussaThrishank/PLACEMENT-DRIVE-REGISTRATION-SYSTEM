const fsPromises = require('node:fs/promises');
const path = require('node:path');
const { Buffer } = require('node:buffer');
const { env } = require('../config/env');

const LOG_DIR = path.resolve(__dirname, '..', 'logs');
const ACCESS_LOG_FILE = path.join(LOG_DIR, 'access.log');
const ERROR_LOG_FILE = path.join(LOG_DIR, 'error.log');
const MAX_LOG_BYTES = 5 * 1024 * 1024; // 5 MB rotation threshold

let logDirReady = false;

const ensureLogDir = async () => {
  if (logDirReady) return;
  await fsPromises.mkdir(LOG_DIR, { recursive: true });
  logDirReady = true;
};

const rotateIfNeeded = async (filePath) => {
  try {
    const stats = await fsPromises.stat(filePath);
    if (stats.size >= MAX_LOG_BYTES) {
      const backupPath = `${filePath}.bak`;
      await fsPromises.rename(filePath, backupPath);
    }
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw error;
    }
  }
};

const appendLogRecord = async (filePath, record) => {
  if (env.nodeEnv === 'test') return;

  try {
    await ensureLogDir();
    await rotateIfNeeded(filePath);
    const line = `${JSON.stringify(record)}\n`;
    // Convert string explicitly to UTF-8 Buffer before writing (Module 6: Buffer Management)
    const buffer = Buffer.from(line, 'utf8');
    await fsPromises.appendFile(filePath, buffer);
  } catch {
    // Non-fatal: logging must never crash request handling
  }
};

const logAccess = (entry) =>
  appendLogRecord(ACCESS_LOG_FILE, {
    timestamp: new Date().toISOString(),
    level: 'info',
    ...entry,
  });

const logError = (entry) =>
  appendLogRecord(ERROR_LOG_FILE, {
    timestamp: new Date().toISOString(),
    level: 'error',
    ...entry,
  });

const readRecentLogs = async (type = 'error', maxLines = 50) => {
  const filePath = type === 'access' ? ACCESS_LOG_FILE : ERROR_LOG_FILE;
  try {
    const buffer = await fsPromises.readFile(filePath);
    const content = buffer.toString('utf8').trim();
    if (!content) return [];
    const lines = content.split('\n');
    return lines
      .slice(-maxLines)
      .reverse()
      .map((line) => {
        try {
          return JSON.parse(line);
        } catch {
          return { raw: line };
        }
      });
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
};

module.exports = {
  logAccess,
  logError,
  readRecentLogs,
};
