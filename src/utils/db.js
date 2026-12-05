import { eq, and, isNull } from "drizzle-orm";
import { db as ormDb } from "../db/index.js";
import * as schema from "../db/schema.js";

export class DatabaseService {
  // User Settings
  async getUserSetting(userId, key, guildId = null) {
    const where = guildId
      ? and(
          eq(schema.userSetting.userId, userId),
          eq(schema.userSetting.guildId, guildId),
          eq(schema.userSetting.key, key)
        )
      : and(
          eq(schema.userSetting.userId, userId),
          eq(schema.userSetting.key, key),
          isNull(schema.userSetting.guildId)
        );

    const result = await ormDb
      .select({ value: schema.userSetting.value })
      .from(schema.userSetting)
      .where(where)
      .limit(1);

    return result[0]?.value ?? null;
  }

  async setUserSetting(userId, key, value, guildId = null) {
    const where = guildId
      ? and(
          eq(schema.userSetting.userId, userId),
          eq(schema.userSetting.guildId, guildId),
          eq(schema.userSetting.key, key)
        )
      : and(
          eq(schema.userSetting.userId, userId),
          eq(schema.userSetting.key, key),
          isNull(schema.userSetting.guildId)
        );

    const existing = await ormDb
      .select()
      .from(schema.userSetting)
      .where(where)
      .limit(1);

    if (existing[0]) {
      await ormDb
        .update(schema.userSetting)
        .set({ value, updatedAt: new Date() })
        .where(where);
      return existing[0];
    }

    const [created] = await ormDb
      .insert(schema.userSetting)
      .values({
        userId,
        guildId,
        key,
        value,
        updatedAt: new Date(),
      })
      .returning();

    return created;
  }

  async getAllUserSettings(userId, guildId = null) {
    const where = guildId
      ? and(eq(schema.userSetting.userId, userId), eq(schema.userSetting.guildId, guildId))
      : and(eq(schema.userSetting.userId, userId), isNull(schema.userSetting.guildId));

    return ormDb.select().from(schema.userSetting).where(where);
  }

  // Guild Settings
  async getGuildSetting(guildId, key) {
    const result = await ormDb
      .select({ value: schema.guildSetting.value })
      .from(schema.guildSetting)
      .where(
        and(eq(schema.guildSetting.guildId, guildId), eq(schema.guildSetting.key, key))
      )
      .limit(1);

    return result[0]?.value ?? null;
  }

  async setGuildSetting(guildId, key, value) {
    const existing = await ormDb
      .select()
      .from(schema.guildSetting)
      .where(and(eq(schema.guildSetting.guildId, guildId), eq(schema.guildSetting.key, key)))
      .limit(1);

    if (existing[0]) {
      await ormDb
        .update(schema.guildSetting)
        .set({ value, updatedAt: new Date() })
        .where(and(eq(schema.guildSetting.guildId, guildId), eq(schema.guildSetting.key, key)));
      return existing[0];
    }

    const [created] = await ormDb
      .insert(schema.guildSetting)
      .values({ guildId, key, value, updatedAt: new Date() })
      .returning();

    return created;
  }

  async getAllGuildSettings(guildId) {
    return ormDb.select().from(schema.guildSetting).where(eq(schema.guildSetting.guildId, guildId));
  }

  // System Prompt
  async getSystemPrompt(guildId) {
    const result = await ormDb
      .select({ prompt: schema.systemPrompt.prompt })
      .from(schema.systemPrompt)
      .where(eq(schema.systemPrompt.guildId, guildId))
      .limit(1);

    return result[0]?.prompt ?? null;
  }

  async setSystemPrompt(guildId, prompt) {
    const existing = await ormDb
      .select()
      .from(schema.systemPrompt)
      .where(eq(schema.systemPrompt.guildId, guildId))
      .limit(1);

    if (existing[0]) {
      await ormDb
        .update(schema.systemPrompt)
        .set({ prompt, updatedAt: new Date() })
        .where(eq(schema.systemPrompt.guildId, guildId));
      return existing[0];
    }

    const [created] = await ormDb
      .insert(schema.systemPrompt)
      .values({ guildId, prompt, updatedAt: new Date() })
      .returning();

    return created;
  }

  // Booster Role
  async getBoosterRole(guildId, userId) {
    const result = await ormDb
      .select({ roleId: schema.boosterRole.roleId })
      .from(schema.boosterRole)
      .where(
        and(eq(schema.boosterRole.guildId, guildId), eq(schema.boosterRole.userId, userId))
      )
      .limit(1);

    return result[0]?.roleId ?? null;
  }

  async setBoosterRole(guildId, userId, roleId) {
    const existing = await ormDb
      .select()
      .from(schema.boosterRole)
      .where(
        and(eq(schema.boosterRole.guildId, guildId), eq(schema.boosterRole.userId, userId))
      )
      .limit(1);

    if (existing[0]) {
      await ormDb
        .update(schema.boosterRole)
        .set({ roleId, updatedAt: new Date() })
        .where(
          and(eq(schema.boosterRole.guildId, guildId), eq(schema.boosterRole.userId, userId))
        );
      return existing[0];
    }

    const [created] = await ormDb
      .insert(schema.boosterRole)
      .values({ guildId, userId, roleId, updatedAt: new Date() })
      .returning();

    return created;
  }

  async deleteBoosterRole(guildId, userId) {
    await ormDb
      .delete(schema.boosterRole)
      .where(
        and(eq(schema.boosterRole.guildId, guildId), eq(schema.boosterRole.userId, userId))
      );
    return null;
  }

  // AI Config
  async getGuildAiConfig(guildId) {
    const result = await ormDb
      .select()
      .from(schema.guildAiConfig)
      .where(eq(schema.guildAiConfig.guildId, guildId))
      .limit(1);

    return result[0] ?? null;
  }

  async setGuildAiConfig(guildId, data) {
    const existing = await ormDb
      .select()
      .from(schema.guildAiConfig)
      .where(eq(schema.guildAiConfig.guildId, guildId))
      .limit(1);

    if (existing[0]) {
      await ormDb
        .update(schema.guildAiConfig)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(schema.guildAiConfig.guildId, guildId));
      return existing[0];
    }

    const [created] = await ormDb
      .insert(schema.guildAiConfig)
      .values({ guildId, ...data, updatedAt: new Date() })
      .returning();

    return created;
  }

  // TTS Config
  async getGuildTtsConfig(guildId) {
    const result = await ormDb
      .select()
      .from(schema.guildTtsConfig)
      .where(eq(schema.guildTtsConfig.guildId, guildId))
      .limit(1);

    return result[0] ?? null;
  }

  async setGuildTtsConfig(guildId, data) {
    const existing = await ormDb
      .select()
      .from(schema.guildTtsConfig)
      .where(eq(schema.guildTtsConfig.guildId, guildId))
      .limit(1);

    if (existing[0]) {
      await ormDb
        .update(schema.guildTtsConfig)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(schema.guildTtsConfig.guildId, guildId));
      return existing[0];
    }

    const [created] = await ormDb
      .insert(schema.guildTtsConfig)
      .values({ guildId, ...data, updatedAt: new Date() })
      .returning();

    return created;
  }

  // WebSearch Config
  async getGuildWebSearchConfig(guildId) {
    const result = await ormDb
      .select()
      .from(schema.guildWebSearchConfig)
      .where(eq(schema.guildWebSearchConfig.guildId, guildId))
      .limit(1);

    return result[0] ?? null;
  }

  async setGuildWebSearchConfig(guildId, data) {
    const existing = await ormDb
      .select()
      .from(schema.guildWebSearchConfig)
      .where(eq(schema.guildWebSearchConfig.guildId, guildId))
      .limit(1);

    if (existing[0]) {
      await ormDb
        .update(schema.guildWebSearchConfig)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(schema.guildWebSearchConfig.guildId, guildId));
      return existing[0];
    }

    const [created] = await ormDb
      .insert(schema.guildWebSearchConfig)
      .values({ guildId, ...data, updatedAt: new Date() })
      .returning();

    return created;
  }

  // Permissions
  async getGuildPermissions(guildId) {
    return ormDb
      .select()
      .from(schema.guildPermission)
      .where(eq(schema.guildPermission.guildId, guildId));
  }

  async createGuildPermission(guildId, targetType, targetId, permission) {
    const [created] = await ormDb
      .insert(schema.guildPermission)
      .values({ guildId, targetType, targetId, permission, createdAt: new Date() })
      .returning();

    return created;
  }

  async deleteGuildPermission(guildId, targetType, targetId, permission) {
    await ormDb
      .delete(schema.guildPermission)
      .where(
        and(
          eq(schema.guildPermission.guildId, guildId),
          eq(schema.guildPermission.targetType, targetType),
          eq(schema.guildPermission.targetId, targetId),
          eq(schema.guildPermission.permission, permission)
        )
      );
    return null;
  }

  async deleteGuildPermissionById(id) {
    await ormDb.delete(schema.guildPermission).where(eq(schema.guildPermission.id, id));
    return null;
  }

  // Autorole
  async getAutoroles(guildId) {
    return ormDb
      .select()
      .from(schema.autorole)
      .where(eq(schema.autorole.guildId, guildId));
  }

  async createAutorole(guildId, roleId) {
    const [created] = await ormDb
      .insert(schema.autorole)
      .values({ guildId, roleId, createdAt: new Date() })
      .returning();

    return created;
  }

  async deleteAutorole(guildId, roleId) {
    await ormDb
      .delete(schema.autorole)
      .where(
        and(
          eq(schema.autorole.guildId, guildId),
          eq(schema.autorole.roleId, roleId)
        )
      );
    return null;
  }

  async deleteAutoroleById(id) {
    await ormDb.delete(schema.autorole).where(eq(schema.autorole.id, id));
    return null;
  }
}

export const db = new DatabaseService();
