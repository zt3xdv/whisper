import { sqliteTable, text, integer, real, index, uniqueIndex } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

export const userSetting = sqliteTable("user_setting", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").notNull(),
  guildId: text("guild_id"),
  key: text("key").notNull(),
  value: text("value", { mode: "json" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$onUpdate(() => new Date()),
}, (table) => ({
  userIdGuildIdKey: uniqueIndex("user_setting_user_id_guild_id_key_idx").on(table.userId, table.guildId, table.key),
  userIdIdx: index("user_setting_user_id_idx").on(table.userId),
  guildIdIdx: index("user_setting_guild_id_idx").on(table.guildId),
}));

export const guildSetting = sqliteTable("guild_setting", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  guildId: text("guild_id").notNull(),
  key: text("key").notNull(),
  value: text("value", { mode: "json" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$onUpdate(() => new Date()),
}, (table) => ({
  guildIdKey: uniqueIndex("guild_setting_guild_id_key_idx").on(table.guildId, table.key),
  guildIdIdx: index("guild_setting_guild_id_idx").on(table.guildId),
}));

export const boosterRole = sqliteTable("booster_role", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  guildId: text("guild_id").notNull(),
  userId: text("user_id").notNull(),
  roleId: text("role_id").notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$onUpdate(() => new Date()),
}, (table) => ({
  guildIdUserId: uniqueIndex("booster_role_guild_id_user_id_idx").on(table.guildId, table.userId),
  guildIdIdx: index("booster_role_guild_id_idx").on(table.guildId),
  userIdIdx: index("booster_role_user_id_idx").on(table.userId),
}));

export const systemPrompt = sqliteTable("system_prompt", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  guildId: text("guild_id").notNull().unique(),
  prompt: text("prompt"),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$onUpdate(() => new Date()),
});

export const guildAiConfig = sqliteTable("guild_ai_config", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  guildId: text("guild_id").notNull().unique(),
  url: text("url"),
  model: text("model"),
  token: text("token"),
  maxTokens: integer("max_tokens"),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$onUpdate(() => new Date()),
});

export const guildTtsConfig = sqliteTable("guild_tts_config", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  guildId: text("guild_id").notNull().unique(),
  token: text("token"),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$onUpdate(() => new Date()),
});

export const guildWebSearchConfig = sqliteTable("guild_web_search_config", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  guildId: text("guild_id").notNull().unique(),
  token: text("token"),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$onUpdate(() => new Date()),
});

export const guildPermission = sqliteTable("guild_permission", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  guildId: text("guild_id").notNull(),
  targetType: text("target_type").notNull(),
  targetId: text("target_id").notNull(),
  permission: text("permission").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
}, (table) => ({
  guildIdTargetTypeTargetIdPermission: uniqueIndex("guild_permission_guild_id_target_type_target_id_permission_idx")
    .on(table.guildId, table.targetType, table.targetId, table.permission),
  guildIdIdx: index("guild_permission_guild_id_idx").on(table.guildId),
}));

export const autorole = sqliteTable("autorole", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  guildId: text("guild_id").notNull(),
  roleId: text("role_id").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
}, (table) => ({
  guildIdRoleId: uniqueIndex("autorole_guild_id_role_id_idx").on(table.guildId, table.roleId),
  guildIdIdx: index("autorole_guild_id_idx").on(table.guildId),
}));

export const schema = {
  userSetting,
  guildSetting,
  boosterRole,
  systemPrompt,
  guildAiConfig,
  guildTtsConfig,
  guildWebSearchConfig,
  guildPermission,
  autorole,
};
