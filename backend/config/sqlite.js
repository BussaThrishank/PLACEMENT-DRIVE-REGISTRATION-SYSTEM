const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { env } = require('./env');

let sqliteDb = null;
let activeDbPath = null;

const initSchema = (db) => {
  db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS audit_actors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('student', 'placement_officer')),
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_user_id TEXT,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT,
      details TEXT,
      ip_address TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (actor_user_id) REFERENCES audit_actors(user_id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_audit_events_created_at ON audit_events(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_audit_events_action ON audit_events(action);
  `);
};

const connectSQLite = (dbPathOverride) => {
  if (sqliteDb) return sqliteDb;

  const targetPath = dbPathOverride || (env.nodeEnv === 'test' ? ':memory:' : env.sqliteDbPath);

  try {
    if (targetPath !== ':memory:') {
      fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    }
    sqliteDb = new DatabaseSync(targetPath);
    activeDbPath = targetPath;
  } catch (error) {
    // Graceful fallback to in-memory SQLite if host disk is read-only
    sqliteDb = new DatabaseSync(':memory:');
    activeDbPath = ':memory:';
  }

  initSchema(sqliteDb);
  return sqliteDb;
};

const getSQLiteDB = () => {
  if (!sqliteDb) {
    return connectSQLite();
  }
  return sqliteDb;
};

const closeSQLite = () => {
  if (sqliteDb) {
    sqliteDb.close();
    sqliteDb = null;
    activeDbPath = null;
  }
};

const getSQLiteStatus = () => ({
  connected: Boolean(sqliteDb),
  mode: activeDbPath === ':memory:' ? 'memory' : 'file',
});

module.exports = {
  connectSQLite,
  getSQLiteDB,
  closeSQLite,
  getSQLiteStatus,
};
