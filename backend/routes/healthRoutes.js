const express = require('express');
const { getMongoStatus } = require('../config/db');
const { getSQLiteStatus } = require('../config/sqlite');
const { env } = require('../config/env');
const { sendSuccess } = require('../utils/apiResponse');

const router = express.Router();

router.get('/', (_req, res) => {
  const mongodb = getMongoStatus();
  const sqlite = getSQLiteStatus();

  return sendSuccess(res, 200, 'Placement Drive Registration API is running.', {
    status: 'ok',
    environment: env.nodeEnv,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    databases: {
      mongodb,
      sqlite,
    },
  });
});

module.exports = router;
