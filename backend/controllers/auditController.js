const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const {
  queryAuditEvents,
  pruneAuditEventsOlderThanDays,
} = require('../models/sqliteAuditModel');
const { readRecentLogs } = require('../utils/fileLogger');

const getAuditLogs = asyncHandler(async (req, res) => {
  const { search = '', action = 'all', page = '1', limit = '20' } = req.query;

  const result = queryAuditEvents({
    search,
    action,
    page,
    limit,
  });

  return sendSuccess(
    res,
    200,
    'Audit logs retrieved from SQLite database.',
    {
      logs: result.logs,
      availableActions: result.availableActions,
    },
    {
      pagination: result.pagination,
    }
  );
});

const getSystemFileLogs = asyncHandler(async (req, res) => {
  const type = req.query.type === 'access' ? 'access' : 'error';
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit || '50', 10), 1), 200);
  const entries = await readRecentLogs(type, limit);

  return sendSuccess(res, 200, `Recent ${type} file logs retrieved.`, {
    type,
    entries,
  });
});

const pruneAuditLogs = asyncHandler(async (req, res) => {
  const days = Math.max(Number.parseInt(req.query.days || '90', 10) || 90, 1);
  const deletedCount = pruneAuditEventsOlderThanDays(days);

  return sendSuccess(res, 200, `Pruned audit logs older than ${days} days.`, {
    deletedCount,
  });
});

module.exports = {
  getAuditLogs,
  getSystemFileLogs,
  pruneAuditLogs,
};
