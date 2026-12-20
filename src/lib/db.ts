import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import fs from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "simvivor.db");

let dbInstance: Database.Database | null = null;

export function getDb(): Database.Database {
  if (dbInstance) {
    return dbInstance;
  }

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      token TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS characters (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      short_desc TEXT NOT NULL DEFAULT '',
      personality TEXT NOT NULL DEFAULT '',
      physical INTEGER NOT NULL DEFAULT 5,
      social INTEGER NOT NULL DEFAULT 5,
      strategy INTEGER NOT NULL DEFAULT 5,
      tags TEXT NOT NULL DEFAULT '',
      gender TEXT NOT NULL DEFAULT '',
      ethnicity TEXT NOT NULL DEFAULT '',
      nationality TEXT NOT NULL DEFAULT '',
      sexuality TEXT NOT NULL DEFAULT '',
      hometown TEXT NOT NULL DEFAULT '',
      age INTEGER,
      image_url TEXT NOT NULL DEFAULT '',
      relationships TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // Safe migrations for existing databases
  for (const col of [
    "ALTER TABLE characters ADD COLUMN gender TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE characters ADD COLUMN ethnicity TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE characters ADD COLUMN nationality TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE characters ADD COLUMN sexuality TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE characters ADD COLUMN hometown TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE characters ADD COLUMN age INTEGER",
    "ALTER TABLE characters ADD COLUMN is_public INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE characters ADD COLUMN copies INTEGER NOT NULL DEFAULT 0",
  ]) {
    try {
      db.exec(col);
    } catch {
      // Column already exists
    }
  }

  try {
    db.exec(`ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'user'`);
  } catch {
    // column already exists
  }
  try {
    db.exec(`ALTER TABLE users ADD COLUMN disabled INTEGER NOT NULL DEFAULT 0`);
  } catch {
    // column already exists
  }
  try {
    db.exec(`ALTER TABLE users ADD COLUMN last_login_at TEXT`);
  } catch {
    // column already exists
  }
  try {
    db.exec(`ALTER TABLE characters ADD COLUMN library_status TEXT NOT NULL DEFAULT 'approved'`);
  } catch {
    // column already exists
  }
  try {
    db.exec(`ALTER TABLE characters ADD COLUMN is_featured INTEGER NOT NULL DEFAULT 0`);
  } catch {
    // column already exists
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_audit_logs (
      id TEXT PRIMARY KEY,
      admin_id TEXT NOT NULL,
      action TEXT NOT NULL,
      target TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_reports (
      id TEXT PRIMARY KEY,
      reporter_username TEXT NOT NULL DEFAULT 'system',
      target_type TEXT NOT NULL DEFAULT 'character',
      target_name TEXT NOT NULL,
      reason TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS admin_announcements (
      id TEXT PRIMARY KEY,
      admin_id TEXT NOT NULL,
      audience TEXT NOT NULL DEFAULT 'all',
      message TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS user_notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS shared_simulations (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      creator_username TEXT NOT NULL,
      season_name TEXT NOT NULL,
      winner_name TEXT NOT NULL DEFAULT '',
      day_count INTEGER NOT NULL DEFAULT 0,
      cast_count INTEGER NOT NULL DEFAULT 0,
      summary TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const existingAdmin = db
    .prepare(`SELECT id FROM users WHERE role = 'admin' LIMIT 1`)
    .get();
  if (!existingAdmin) {
    const adminHash = bcrypt.hashSync("admin123", 10);
    db.prepare(
      `INSERT OR IGNORE INTO users (id, username, email, password_hash, role)
       VALUES (?, ?, ?, ?, 'admin')`
    ).run(crypto.randomUUID(), "admin", "admin@simvivor.local", adminHash);
  }

  dbInstance = db;
  return db;
}
