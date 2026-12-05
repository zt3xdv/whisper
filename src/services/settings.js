import { db } from "../utils/db.js";

export class Settings {
  static settingsDefinitions = [
    {
      key: "knownAs",
      type: "string",
      min: 0,
      max: 32,
      defaultValue: "",
      required: false,
      name: "Known as",
      description: "How should Whisper know you as?"
    },
    {
      key: "whitelistedRoles",
      type: "role",
      guild: true,
      permissions: ["staff"],
      defaultValue: [],
      name: "Whitelisted Roles",
      description: "Roles that can use Whisper AI"
    },
    {
      key: "whitelistedUsers",
      type: "user",
      guild: true,
      permissions: ["staff"],
      defaultValue: [],
      name: "Whitelisted Users",
      description: "Users that can use Whisper AI"
    },
    {
      key: "whitelistedChannels",
      type: "channel",
      guild: true,
      permissions: ["staff"],
      defaultValue: [],
      name: "Whitelisted Channels",
      description: "Where can Whisper yap around?"
    },
    {
      key: "maxContextMessages",
      type: "number",
      min: 5,
      max: 70,
      defaultValue: 30,
      required: true,
      global: true,
      permissions: ["staff"],
      name: "Max Context Messages",
      description: "How much messages can Whisper read since last message"
    },
    {
      key: "maxMessageLength",
      type: "number",
      min: 100,
      max: 600,
      defaultValue: 500,
      required: true,
      global: true,
      permissions: ["staff"],
      name: "Max Message Length",
      description: "Max length of the messages that Whisper will read"
    },
  ]

  static async get(client, userId, settingKey, guildId = null, ...path) {
    const definition = this.settingsDefinitions.find(s => s.key === settingKey)
    if (!definition) {
      throw new Error(`Setting '${settingKey}' not found`)
    }

    let value;
    if (definition.guild && guildId) {
      value = await db.getGuildSetting(guildId, settingKey);
    } else {
      value = await db.getUserSetting(userId, settingKey, guildId);
    }

    if (value === undefined || value === null) {
      if (path.length > 0) {
        return definition.defaultValue
      }
      value = definition.defaultValue
      await this.put(client, userId, settingKey, value, guildId)
    }

    if (path.length === 0 && this.validateValue(value, definition) === false) {
      return definition.defaultValue
    }

    return value
  }

  static async put(client, userId, settingKey, value, guildId = null, ...path) {
    const definition = this.settingsDefinitions.find(s => s.key === settingKey)
    if (!definition) {
      throw new Error(`Setting '${settingKey}' not found`)
    }

    if (path.length === 0 && this.validateValue(value, definition) === false) {
      throw new Error(`Invalid value for setting '${settingKey}'`)
    }

    if (definition.guild && guildId) {
      await db.setGuildSetting(guildId, settingKey, value);
    } else {
      await db.setUserSetting(userId, settingKey, value, guildId);
    }
  }

  static validateValue(value, definition) {
    switch (definition.type) {
      case "bool":
        if (typeof value !== "boolean") return false
        break
      case "array":
      case "channel":
      case "role":
      case "user":
        if (!Array.isArray(value)) return false
        break
      case "number":
        if (typeof value !== "number") return false
        if (definition.min !== undefined && value < definition.min) return false
        if (definition.max !== undefined && value > definition.max) return false
        break
      case "string":
        if (typeof value !== "string") return false
        if (definition.min !== undefined && value.length < definition.min)
          return false
        if (definition.max !== undefined && value.length > definition.max)
          return false
        if (definition.enum && !definition.enum.includes(value)) return false
        break
      case "object":
        if (typeof value !== "object" || value === null || Array.isArray(value))
          return false
        break
    }
    return true
  }

  static async getAllForUser(client, userId, guildId = null) {
    const result = {}
    for (const definition of this.settingsDefinitions) {
      if (definition.guild && guildId) {
        result[definition.key] = await this.get(client, null, definition.key, guildId)
      } else {
        result[definition.key] = await this.get(client, userId, definition.key)
      }
    }
    return result
  }

  static async getAllForGuild(client, guildId) {
    const result = {}
    for (const definition of this.settingsDefinitions) {
      if (definition.guild) {
        result[definition.key] = await this.get(client, null, definition.key, guildId)
      }
    }
    return result
  }

  static async resetAllForUser(client, userId) {
    for (const definition of this.settingsDefinitions) {
      await this.put(client, userId, definition.key, definition.defaultValue)
    }
  }

  static async resetAllForGuild(client, guildId) {
    for (const definition of this.settingsDefinitions) {
      if (definition.guild) {
        await this.put(client, null, definition.key, definition.defaultValue, guildId)
      }
    }
  }
}