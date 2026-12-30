const express = require('express');
const {
  getAuditLogs,
  getSystemFileLogs,
  pruneAuditLogs,
} = require('../controllers/auditController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(protect, authorizeRoles('placement_officer'));

router.get('/logs', getAuditLogs);
router.get('/file-logs', getSystemFileLogs);
router.delete('/logs/prune', pruneAuditLogs);

module.exports = router;
