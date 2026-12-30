const { getSQLiteDB } = require('../config/sqlite');

const upsertActor = ({ userId, name, email, role }) => {
  if (!userId) return;
  const db = getSQLiteDB();
  const stmt = db.prepare(`
    INSERT INTO audit_actors (user_id, name, email, role, updated_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      name = excluded.name,
      email = excluded.email,
      role = excluded.role,
      updated_at = excluded.updated_at
  `);
  stmt.run(String(userId), String(name), String(email), String(role), new Date().toISOString());
};

const insertAuditEvent = ({
  actor = null,
  action,
  entityType,
  entityId = null,
  details = null,
  ipAddress = null,
}) => {
  try {
    const db = getSQLiteDB();
    let actorUserId = null;

    if (actor && actor._id) {
      actorUserId = String(actor._id);
      upsertActor({
        userId: actorUserId,
        name: actor.name || 'Unknown',
        email: actor.email || 'unknown@college.edu',
        role: actor.role || 'student',
      });
    }

    const stmt = db.prepare(`
      INSERT INTO audit_events (actor_user_id, action, entity_type, entity_id, details, ip_address, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const serializedDetails =
      details && typeof details === 'object' ? JSON.stringify(details) : details;

    const result = stmt.run(
      actorUserId,
      String(action),
      String(entityType),
      entityId ? String(entityId) : null,
      serializedDetails ? String(serializedDetails) : null,
      ipAddress ? String(ipAddress) : null,
      new Date().toISOString()
    );

    return Number(result.lastInsertRowid);
  } catch {
    return null;
  }
};

const queryAuditEvents = ({ search = '', action = '', page = 1, limit = 20 } = {}) => {
  const db = getSQLiteDB();
  const conditions = [];
  const params = [];

  if (action && action !== 'all') {
    conditions.push('e.action = ?');
    params.push(String(action));
  }

  if (search && search.trim()) {
    const term = `%${search.trim()}%`;
    conditions.push(
      '(e.action LIKE ? OR e.entity_type LIKE ? OR COALESCE(e.details, \'\') LIKE ? OR COALESCE(a.name, \'\') LIKE ? OR COALESCE(a.email, \'\') LIKE ?)'
    );
    params.push(term, term, term, term, term);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const safeLimit = Math.min(Math.max(Number.parseInt(limit, 10) || 20, 1), 100);
  const safePage = Math.max(Number.parseInt(page, 10) || 1, 1);
  const offset = (safePage - 1) * safeLimit;

  const countStmt = db.prepare(`
    SELECT COUNT(*) AS total
    FROM audit_events e
    LEFT JOIN audit_actors a ON e.actor_user_id = a.user_id
    ${whereClause}
  `);
  const countRow = countStmt.get(...params);
  const total = Number(countRow?.total || 0);

  const listStmt = db.prepare(`
    SELECT
      e.id,
      e.actor_user_id AS actorUserId,
      e.action,
      e.entity_type AS entityType,
      e.entity_id AS entityId,
      e.details,
      e.ip_address AS ipAddress,
      e.created_at AS createdAt,
      a.name AS actorName,
      a.email AS actorEmail,
      a.role AS actorRole
    FROM audit_events e
    LEFT JOIN audit_actors a ON e.actor_user_id = a.user_id
    ${whereClause}
    ORDER BY e.id DESC
    LIMIT ? OFFSET ?
  `);

  const rows = listStmt.all(...params, safeLimit, offset).map((row) => {
    let parsedDetails = row.details;
    if (typeof row.details === 'string') {
      try {
        parsedDetails = JSON.parse(row.details);
      } catch {
        parsedDetails = row.details;
      }
    }
    return {
      ...row,
      details: parsedDetails,
    };
  });

  const actionRows = db
    .prepare('SELECT DISTINCT action FROM audit_events ORDER BY action ASC')
    .all()
    .map((r) => r.action);

  return {
    logs: rows,
    availableActions: actionRows,
    pagination: {
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(Math.ceil(total / safeLimit), 1),
    },
  };
};

const pruneAuditEventsOlderThanDays = (days = 90) => {
  const db = getSQLiteDB();
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
  const stmt = db.prepare('DELETE FROM audit_events WHERE created_at < ?');
  const result = stmt.run(cutoff);
  return Number(result.changes || 0);
};

module.exports = {
  upsertActor,
  insertAuditEvent,
  queryAuditEvents,
  pruneAuditEventsOlderThanDays,
};
