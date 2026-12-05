import { Events } from "discord.js";
import { checkPermission } from "../utils/permissions.js";
import { db } from "../utils/db.js";

export default {
  id: "guildMemberUpdate",
  name: Events.GuildMemberUpdate,
  async execute(oldMember, newMember) {
    // This never gets fired since whisper doesn't have the intents for it
    // thats sad
    
    if (oldMember.premiumSince && !newMember.premiumSince && !(await checkPermission(newMember, "staff"))) {
      const { guild, user } = newMember;
      const roleId = await db.getBoosterRole(guild.id, user.id);

      if (roleId) {
        const role = await guild.roles.fetch(roleId).catch(() => null);
        if (role) await role.delete().catch(() => {});
        await db.deleteBoosterRole(guild.id, user.id);
      }
    }
  }
};