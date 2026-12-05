import { Events } from "discord.js";
import { Settings } from "../services/settings.js";
import { db } from "../utils/db.js";

export default {
  id: "messageCreate",
  name: Events.MessageCreate,
  
  maxRetries: 2,
  
  async execute(message) {
    let retryCount = 0;
    while (retryCount <= this.maxRetries) {
      let interval;
      try {
        const mentioned = message.mentions.has(message.client.user);
        const includesWhisper = message.content.toLowerCase().includes("whisper");
        if (!mentioned && !includesWhisper) return;
        
        const guildId = message.guild?.id;
        const [users, channels, roles] = await Promise.all([
          Settings.get(null, null, "whitelistedUsers", guildId),
          Settings.get(null, null, "whitelistedChannels", guildId),
          Settings.get(null, null, "whitelistedRoles", guildId)
        ]);
        if (!channels.includes(message.channel.id)) return;
        
        const member = message.guild?.members?.cache?.get(message.author.id) || (await message.guild?.members?.fetch(message.author.id).catch(() => null));
        const allowed = !!member?.roles?.cache?.some(role => roles.includes(role.id));
        if (!allowed && !users.includes(message.author.id)) return;
        
        message.channel.sendTyping().catch(() => {});
        interval = setInterval(() => message.channel.sendTyping().catch(() => {}), 3500);
        const [maxContextMessages, maxMessageLength, systemPrompt] = await Promise.all([
          Settings.get(null, null, "maxContextMessages", guildId),
          Settings.get(null, null, "maxMessageLength", guildId),
          db.getSystemPrompt(guildId)
        ]);
        
        await message.client.aiService.triggerAI(
          message.channel,
          message.content,
          message.guild,
          systemPrompt,
          maxContextMessages,
          maxMessageLength,
          message
        );
        return;
      } catch (error) {
        const isRateLimit = error?.status === 429 || error?.code === 429 || error?.response?.status === 429;
        const errorMsg = error?.message || "An error occurred while generating the response.";
        
        if (isRateLimit && retryCount < this.maxRetries) {
          retryCount++;
          const errorMessage = await message.reply(`${errorMsg}\n-# Rate limited, retrying in 5 seconds...`).catch(() => null);
          if (errorMessage) {
            setTimeout(() => errorMessage.delete().catch(() => {}), 5000);
          }
          await new Promise(r => setTimeout(r, 5000));
        } else {
          if (!message.author.bot) {
            await message.reply(errorMsg).catch(() => {});
          }
          return;
        }
      } finally {
        if (interval) clearInterval(interval);
      }
    }
  }
};