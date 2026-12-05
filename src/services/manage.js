import { db } from "../utils/db.js";

export class ManageConfig {
  static aiFields = [
    { key: "url", label: "AI URL", type: "string", description: "Base URL for the AI API endpoint", placeholder: "https://nano-gpt.com/api/v1/chat/completions" },
    { key: "model", label: "Model", type: "string", description: "Model in format provider/model-id", placeholder: "deepseek/deepseek-v4-flash-0731" },
    { key: "token", label: "API Token", type: "string", description: "Authentication token for the AI provider", placeholder: "sk-nano-...", secret: true },
    { key: "maxTokens", label: "Max Tokens", type: "number", description: "Maximum tokens per response", placeholder: "512", min: 1, max: 8192 },
  ];

  static ttsFields = [
    { key: "token", label: "ElevenLabs Token", type: "string", description: "API token for ElevenLabs text-to-speech", placeholder: "sk-...", secret: true },
  ];

  static webSearchFields = [
    { key: "token", label: "Tavily Token", type: "string", description: "API token for Tavily web search", placeholder: "tvly-...", secret: true },
  ];

  static async getAiConfig(guildId) {
    return db.getGuildAiConfig(guildId);
  }

  static async setAiConfig(guildId, data) {
    const filtered = {};
    for (const field of this.aiFields) {
      if (data[field.key] !== undefined && data[field.key] !== "") {
        filtered[field.key] = field.type === "number" ? Number(data[field.key]) : data[field.key];
      }
    }
    return db.setGuildAiConfig(guildId, filtered);
  }

  static async getTtsConfig(guildId) {
    return db.getGuildTtsConfig(guildId);
  }

  static async setTtsConfig(guildId, data) {
    const filtered = {};
    for (const field of this.ttsFields) {
      if (data[field.key] !== undefined && data[field.key] !== "") {
        filtered[field.key] = data[field.key];
      }
    }
    return db.setGuildTtsConfig(guildId, filtered);
  }

  static async getWebSearchConfig(guildId) {
    return db.getGuildWebSearchConfig(guildId);
  }

  static async setWebSearchConfig(guildId, data) {
    const filtered = {};
    for (const field of this.webSearchFields) {
      if (data[field.key] !== undefined && data[field.key] !== "") {
        filtered[field.key] = data[field.key];
      }
    }
    return db.setGuildWebSearchConfig(guildId, filtered);
  }

  static async getPermissions(guildId) {
    return db.getGuildPermissions(guildId);
  }

  static async createPermission(guildId, targetType, targetId, permission) {
    return db.createGuildPermission(guildId, targetType, targetId, permission);
  }

  static async deletePermission(guildId, targetType, targetId, permission) {
    return db.deleteGuildPermission(guildId, targetType, targetId, permission);
  }

  static async deletePermissionById(id) {
    return db.deleteGuildPermissionById(id);
  }
}