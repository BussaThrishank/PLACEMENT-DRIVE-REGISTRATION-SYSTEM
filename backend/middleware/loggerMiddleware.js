const crypto = require('node:crypto');
const { logAccess } = require('../utils/fileLogger');

const loggerMiddleware = (req, res, next) => {
  const startedAt = process.hrtime.bigint();
  const requestId = crypto.randomUUID();
  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
    logAccess({
      requestId,
      method: req.method,
      path: req.originalUrl,
      statusCode: res.statusCode,
      durationMs: Number(durationMs.toFixed(2)),
      ip: req.ip || req.socket?.remoteAddress || null,
      userId: req.user?._id ? String(req.user._id) : null,
    });
  });

  next();
};

module.exports = loggerMiddleware;
