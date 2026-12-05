import config from "../../config.json" with { type: "json" };
import { db } from "./db.js";

export const AVAILABLE_PERMISSIONS = [
  "staff",
  "manage",
  "admin"
];

export function getAvailablePermissions() {
  const fromConfig = config.permissions?.flatMap(p => p.permissions) || [];
  return [...new Set([...AVAILABLE_PERMISSIONS, ...fromConfig])];
}

export async function checkPermission(member, permission) {
  if (!member || !permission) return false;

  if (member.permissions?.has?.("Administrator")) return true;

  const guildId = member.guild?.id;

  const userPermissions = config.permissions.find(p => 
    p.type === "user" && p.id === member.id
  );
  
  if (userPermissions?.permissions?.includes(permission)) {
    return true;
  }
  
  const memberRoles = member.roles?.cache?.map(r => r.id) || (Array.isArray(member.roles) ? member.roles.map(r => typeof r === "string" ? r : r.id) : []) || (Array.isArray(member._roles) ? member._roles : []);
  
  if (config.permissions.some(p =>
    p.type === "role" &&
    memberRoles.includes(p.id) &&
    p.permissions?.includes(permission)
  )) {
    return true;
  }

  if (guildId) {
    const guildPermissions = await db.getGuildPermissions(guildId);
    if (guildPermissions.some(p => p.targetType === "user" && p.targetId === member.id && p.permission === permission)) {
      return true;
    }
    if (guildPermissions.some(p => p.targetType === "role" && memberRoles.includes(p.targetId) && p.permission === permission)) {
      return true;
    }
  }

  return false;
}
