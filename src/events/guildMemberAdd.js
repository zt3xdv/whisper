import { Events } from "discord.js";
import { AutoroleConfig } from "../services/autorole.js";

export default {
  id: "guildMemberAdd",
  name: Events.GuildMemberAdd,
  async execute(member) {
    try {
      const autoroles = await AutoroleConfig.getAutoroles(member.guild.id);
      
      if (autoroles.length === 0) return;

      const roleIds = autoroles.map(ar => ar.roleId);
      const rolesToAdd = roleIds.filter(roleId => 
        member.guild.roles.cache.has(roleId) && 
        !member.roles.cache.has(roleId) &&
        member.guild.roles.cache.get(roleId).managed === false &&
        member.guild.roles.cache.get(roleId).position < member.guild.members.me.roles.highest.position
      );

      if (rolesToAdd.length > 0) {
        await member.roles.add(rolesToAdd, "Auto role assignment");
      }
    } catch (err) {
      console.error("Error assigning auto roles:", err);
    }
  }
};