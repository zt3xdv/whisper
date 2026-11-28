import { MessageFlags, ComponentType, ApplicationCommandOptionType, ChannelType } from "discord.js";
import { Settings } from "../services/settings.js";
import { emojis } from "../utils/emojis.js";

export default {
  name: "trigger",
  description: "Trigger the Whisper AI to respond",
  options: [
    {
      name: "channel",
      description: "Channel to send the response in",
      type: ApplicationCommandOptionType.Channel,
      channelTypes: [ChannelType.GuildText, ChannelType.GuildVoice, ChannelType.GuildStageVoice],
      required: true,
    },
    {
      name: "instructions",
      description: "Instructions for the AI response",
      type: ApplicationCommandOptionType.String,
      required: false,
    },
    {
      name: "messageid",
      description: "Message ID to reference for context (optional)",
      type: ApplicationCommandOptionType.String,
      required: false,
    },
  ],
  permissions: ["staff"],

  async execute(interaction) {
    const instructions = interaction.options.getString("instructions") || "Respond naturally to the conversation";
    const targetChannel = interaction.options.getChannel("channel", true);

    const botMember = interaction.guild.members.me;
    const botPermissions = targetChannel.permissionsFor(botMember);
    
    if (!botPermissions.has("SendMessages")) {
      return await interaction.reply({
        components: [
          {
            type: ComponentType.Container,
            components: [
              {
                type: ComponentType.TextDisplay,
                content: `${emojis.exclamation} I can't talk on this channel`
              }
            ]
          }
        ],
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
      });
    }

    if (!botPermissions.has("ViewChannel")) {
      return await interaction.reply({
        components: [
          {
            type: ComponentType.Container,
            components: [
              {
                type: ComponentType.TextDisplay,
                content: `${emojis.exclamation} I can't view this channel`
              }
            ]
          }
        ],
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
      });
    }

    const guildId = interaction.guild.id;
    const [whitelistedUsers, whitelistedChannels, whitelistedRoles] = await Promise.all([
      Settings.get(interaction.client.db, null, "whitelistedUsers", guildId),
      Settings.get(interaction.client.db, null, "whitelistedChannels", guildId),
      Settings.get(interaction.client.db, null, "whitelistedRoles", guildId)
    ]);

    if (!whitelistedChannels.includes(targetChannel.id)) {
      return await interaction.reply({
        components: [
          {
            type: ComponentType.Container,
            components: [
              {
                type: ComponentType.TextDisplay,
                content: `${emojis.exclamation} This channel is not whitelisted for Whisper AI`
              }
            ]
          }
        ],
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
      });
    }

    const member = interaction.member;
    const allowed = !!member?.roles?.cache?.some(role => whitelistedRoles.includes(role.id));
    if (!allowed && !whitelistedUsers.includes(member.id)) {
      return await interaction.reply({
        components: [
          {
            type: ComponentType.Container,
            components: [
              {
                type: ComponentType.TextDisplay,
                content: `${emojis.exclamation} You can't trigger me`
              }
            ]
          }
        ],
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
      });
    }

    try {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      const [maxContextMessages, maxMessageLength, systemPrompt] = await Promise.all([
        Settings.get(interaction.client.db, null, "maxContextMessages"),
        Settings.get(interaction.client.db, null, "maxMessageLength"),
        interaction.client.db.get("systemPrompt")
      ]);

      // Optional message ID for context
      const messageId = interaction.options.getString("messageid");
      let combinedInstructions = instructions;
      let referencedMessage = null;
      
      if (messageId) {
        if (!targetChannel) {
          return await interaction.editReply({
            components: [{
              type: ComponentType.Container,
              components: [{
                type: ComponentType.TextDisplay,
                content: `${emojis.exclamation} You must specify a channel when providing a message ID`
              }]
            }],
            flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
          });
        }
        
        referencedMessage = await targetChannel.messages.fetch(messageId).catch(() => null);
        if (!referencedMessage) {
          return await interaction.editReply({
            components: [{
              type: ComponentType.Container,
              components: [{
                type: ComponentType.TextDisplay,
                content: `${emojis.exclamation} Message not found in that channel`
              }]
            }],
            flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
          });
        }
        
        combinedInstructions = `${instructions}\n\nReferenced message: ${referencedMessage.content}`;
      }

      await interaction.client.aiService.triggerAI(
        targetChannel,
        combinedInstructions,
        interaction.guild,
        systemPrompt,
        maxContextMessages,
        maxMessageLength,
        referencedMessage
      );

      await interaction.client.auditLogService.add(guildId, interaction.user.toString(), `Used /trigger command on ${targetChannel.toString()} with instructions: ${instructions}`);

      return await interaction.editReply({
        components: [
          {
            type: ComponentType.Container,
            components: [
              {
                type: ComponentType.TextDisplay,
                content: `${emojis.correct} AI response sent to ${targetChannel.toString()}`
              }
            ]
          }
        ],
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
      });
    } catch (error) {
      console.error(error);
      return await interaction.editReply({
        components: [
          {
            type: ComponentType.Container,
            components: [
              {
                type: ComponentType.TextDisplay,
                content: `${emojis.wrong} Failed to generate AI response`
              }
            ]
          }
        ],
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
      });
    }
  },
};