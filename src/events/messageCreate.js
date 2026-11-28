import { Events } from "discord.js";
import { Settings } from "../services/settings.js";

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
          Settings.get(message.client.db, null, "whitelistedUsers", guildId),
          Settings.get(message.client.db, null, "whitelistedChannels", guildId),
          Settings.get(message.client.db, null, "whitelistedRoles", guildId)
        ]);
        if (!channels.includes(message.channel.id)) return;
        
        const member = message.guild?.members?.cache?.get(message.author.id) || (await message.guild?.members?.fetch(message.author.id).catch(() => null));
        const allowed = !!member?.roles?.cache?.some(role => roles.includes(role.id));
        if (!allowed && !users.includes(message.author.id)) return;
        
        message.channel.sendTyping().catch(() => {});
        interval = setInterval(() => message.channel.sendTyping().catch(() => {}), 3500);
        const [maxContextMessages, maxMessageLength, systemPrompt] = await Promise.all([
          Settings.get(message.client.db, null, "maxContextMessages"),
          Settings.get(message.client.db, null, "maxMessageLength"),
          message.client.db.get("systemPrompt")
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
        console.error(error);
        retryCount++;
        
        if (retryCount > this.maxRetries) {
          if (!message.author.bot) {
            await message.reply("An error occurred while generating the response.").catch(() => {});
          }
          return;
        }
        
        const errorMessage = await message.reply("An error occurred while processing the response, retrying...\n-# This message will be deleted after 5 seconds").catch(() => null);
        if (errorMessage) {
          setTimeout(() => errorMessage.delete().catch(() => {}), 5000);
        }
      } finally {
        if (interval) clearInterval(interval);
      }
    }
  }
};