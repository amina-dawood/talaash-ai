import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const SESSION_COOKIE = "talaash_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days

const IS_SERVERLESS = Boolean(
  process.env.VERCEL ||
    process.env.NETLIFY ||
    process.env.AWS_LAMBDA_FUNCTION_NAME
);

const DATA_DIR = IS_SERVERLESS
  ? path.join(os.tmpdir(), "talaash-ai")
  : path.join(process.cwd(), "data");

const SQLITE_PATH = path.join(DATA_DIR, "talaash.sqlite");
const JSON_FALLBACK_PATH = path.join(DATA_DIR, "talaash.store.json");

let sqliteDb = null;
let useJsonFallback = false;

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function getSqliteDb() {
  if (useJsonFallback) return null;
  if (sqliteDb) return sqliteDb;
  try {
    ensureDir(DATA_DIR);
    // Use dynamic require so bundlers/older runtimes can gracefully fall back
    const { DatabaseSync } = require("node:sqlite");
    const db = new DatabaseSync(SQLITE_PATH);
    db.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS sessions (
        token TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        expires_at INTEGER NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );
      CREATE TABLE IF NOT EXISTS user_state (
        user_id TEXT PRIMARY KEY,
        state_json TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );
    `);
    sqliteDb = db;
    return db;
  } catch (err) {
    console.warn("[db] node:sqlite unavailable, using JSON store fallback:", err?.message);
    useJsonFallback = true;
    return null;
  }
}

function readJsonStore() {
  try {
    ensureDir(DATA_DIR);
    if (!fs.existsSync(JSON_FALLBACK_PATH)) {
      return { users: [], sessions: [], states: {} };
    }
    return JSON.parse(fs.readFileSync(JSON_FALLBACK_PATH, "utf8"));
  } catch {
    return { users: [], sessions: [], states: {} };
  }
}

function writeJsonStore(store) {
  try {
    ensureDir(DATA_DIR);
    fs.writeFileSync(JSON_FALLBACK_PATH, JSON.stringify(store), "utf8");
  } catch (err) {
    console.error("[db] JSON store write error:", err?.message);
  }
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  const parts = String(storedHash || "").split(":");
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function createUser({ name, email, password }) {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  const cleanName = String(name || "").trim();
  const id = crypto.randomUUID();
  const passwordHash = hashPassword(password);
  const createdAt = new Date().toISOString();

  const db = getSqliteDb();
  if (db) {
    const existing = db
      .prepare("SELECT id FROM users WHERE email = ?")
      .get(normalizedEmail);
    if (existing) {
      throw new Error("An account with this email already exists.");
    }
    db.prepare(
      "INSERT INTO users (id, name, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?)"
    ).run(id, cleanName, normalizedEmail, passwordHash, createdAt);
    return { id, name: cleanName, email: normalizedEmail, createdAt };
  }

  const store = readJsonStore();
  if (store.users.some((u) => u.email === normalizedEmail)) {
    throw new Error("An account with this email already exists.");
  }
  store.users.push({
    id,
    name: cleanName,
    email: normalizedEmail,
    password_hash: passwordHash,
    created_at: createdAt,
  });
  writeJsonStore(store);
  return { id, name: cleanName, email: normalizedEmail, createdAt };
}

export function authenticateUser({ email, password }) {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  const db = getSqliteDb();

  let row = null;
  if (db) {
    row = db
      .prepare(
        "SELECT id, name, email, password_hash, created_at FROM users WHERE email = ?"
      )
      .get(normalizedEmail);
  } else {
    const store = readJsonStore();
    row = store.users.find((u) => u.email === normalizedEmail) || null;
  }

  if (!row || !verifyPassword(password, row.password_hash)) {
    return null;
  }

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    createdAt: row.created_at,
  };
}

export function createSession(userId) {
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const db = getSqliteDb();

  if (db) {
    db.prepare(
      "INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)"
    ).run(token, userId, expiresAt);
    return { token, expiresAt };
  }

  const store = readJsonStore();
  store.sessions.push({ token, user_id: userId, expires_at: expiresAt });
  writeJsonStore(store);
  return { token, expiresAt };
}

export function getSessionUser(token) {
  if (!token) return null;
  const db = getSqliteDb();

  if (db) {
    const row = db
      .prepare(
        `SELECT u.id, u.name, u.email, u.created_at, s.expires_at
         FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token = ?`
      )
      .get(token);

    if (!row) return null;
    if (Number(row.expires_at) < Date.now()) {
      db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
      return null;
    }
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      createdAt: row.created_at,
    };
  }

  const store = readJsonStore();
  const session = store.sessions.find((s) => s.token === token);
  if (!session) return null;
  if (Number(session.expires_at) < Date.now()) {
    store.sessions = store.sessions.filter((s) => s.token !== token);
    writeJsonStore(store);
    return null;
  }
  const user = store.users.find((u) => u.id === session.user_id);
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.created_at,
  };
}

export function deleteSession(token) {
  if (!token) return;
  const db = getSqliteDb();
  if (db) {
    db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
    return;
  }
  const store = readJsonStore();
  store.sessions = store.sessions.filter((s) => s.token !== token);
  writeJsonStore(store);
}

export function getUserState(userId) {
  const db = getSqliteDb();
  if (db) {
    const row = db
      .prepare("SELECT state_json FROM user_state WHERE user_id = ?")
      .get(userId);
    if (!row) return null;
    try {
      return JSON.parse(row.state_json);
    } catch {
      return null;
    }
  }

  const store = readJsonStore();
  return store.states?.[userId] || null;
}

export function saveUserState(userId, state) {
  const updatedAt = new Date().toISOString();
  const db = getSqliteDb();
  if (db) {
    const json = JSON.stringify(state || {});
    db.prepare(
      `INSERT INTO user_state (user_id, state_json, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET state_json = excluded.state_json, updated_at = excluded.updated_at`
    ).run(userId, json, updatedAt);
    return updatedAt;
  }

  const store = readJsonStore();
  store.states = store.states || {};
  store.states[userId] = state || {};
  writeJsonStore(store);
  return updatedAt;
}

export function readCookieFromRequest(request, name = SESSION_COOKIE) {
  const header = request.headers.get("cookie") || "";
  const parts = header.split(";").map((p) => p.trim());
  for (const part of parts) {
    if (part.startsWith(`${name}=`)) {
      return decodeURIComponent(part.slice(name.length + 1));
    }
  }
  return null;
}

export function buildSessionCookieHeader(token, maxAgeSec = 60 * 60 * 24 * 14) {
  return `${SESSION_COOKIE}=${encodeURIComponent(
    token
  )}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}`;
}
