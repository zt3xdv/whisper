import { db } from "../utils/db.js";

export class AutoroleConfig {
  static async getAutoroles(guildId) {
    return db.getAutoroles(guildId);
  }

  static async createAutorole(guildId, roleId) {
    return db.createAutorole(guildId, roleId);
  }

  static async deleteAutorole(guildId, roleId) {
    return db.deleteAutorole(guildId, roleId);
  }

  static async deleteAutoroleById(id) {
    return db.deleteAutoroleById(id);
  }
}