import { Database } from "bun:sqlite";
import { drizzle } from "drizzle-orm/bun-sqlite";
import * as schema from "./schema.js";

const sqlite = new Database("./whisper.db");
sqlite.exec("PRAGMA journal_mode = WAL;");

export const db = drizzle(sqlite, { schema });

const createTables = `
CREATE TABLE IF NOT EXISTS user_setting (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  guild_id TEXT,
  key TEXT NOT NULL,
  value TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS user_setting_user_id_guild_id_key_idx ON user_setting(user_id, guild_id, key);

CREATE TABLE IF NOT EXISTS guild_setting (
  id TEXT PRIMARY KEY,
  guild_id TEXT NOT NULL,
  key TEXT NOT NULL,
  value TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS guild_setting_guild_id_key_idx ON guild_setting(guild_id, key);

CREATE TABLE IF NOT EXISTS booster_role (
  id TEXT PRIMARY KEY,
  guild_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  role_id TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS booster_role_guild_id_user_id_idx ON booster_role(guild_id, user_id);

CREATE TABLE IF NOT EXISTS system_prompt (
  id TEXT PRIMARY KEY,
  guild_id TEXT NOT NULL UNIQUE,
  prompt TEXT,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS guild_ai_config (
  id TEXT PRIMARY KEY,
  guild_id TEXT NOT NULL UNIQUE,
  url TEXT,
  model TEXT,
  token TEXT,
  max_tokens INTEGER,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS guild_tts_config (
  id TEXT PRIMARY KEY,
  guild_id TEXT NOT NULL UNIQUE,
  token TEXT,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS guild_web_search_config (
  id TEXT PRIMARY KEY,
  guild_id TEXT NOT NULL UNIQUE,
  token TEXT,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS guild_permission (
  id TEXT PRIMARY KEY,
  guild_id TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  permission TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS guild_permission_guild_id_target_type_target_id_permission_idx ON guild_permission(guild_id, target_type, target_id, permission);

CREATE TABLE IF NOT EXISTS autorole (
  id TEXT PRIMARY KEY,
  guild_id TEXT NOT NULL,
  role_id TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS autorole_guild_id_role_id_idx ON autorole(guild_id, role_id);
`;

sqlite.exec(createTables);
