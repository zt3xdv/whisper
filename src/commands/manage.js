import { MessageFlags, ComponentType, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, ButtonStyle } from "discord.js";
import { ManageConfig } from "../services/manage.js";
import { buildManageComponents, createEditModal } from "../components/manage/renderComponents.js";
import { checkPermission, getAvailablePermissions } from "../utils/permissions.js";
import { emojis } from "../utils/emojis.js";

export default {
  name: "manage",
  description: "Manage guild configuration (AI, TTS, WebSearch, Permissions)",
  permissions: ["manage"],

  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const user = interaction.member ?? interaction.user;
    const guildId = interaction.guild.id;
    let currentPage = 0;
    let lastReply;

    const updateMessage = async () => {
      const payload = await buildManageComponents(user, guildId, currentPage);
      lastReply = await interaction.editReply(payload);
    };

    await updateMessage();

    const buttonCollector = lastReply.createMessageComponentCollector({
      componentType: ComponentType.Button,
      time: 300_000,
      filter: i => i.user.id === user.id
    });

    buttonCollector.on("collect", async btnInt => {
      try {
        const id = btnInt.customId;

        if (id.startsWith("manage_page_")) {
          await btnInt.deferUpdate();
          currentPage = parseInt(id.replace("manage_page_", "")) || 0;
          await updateMessage();
          return;
        }

        if (id.startsWith("edit_")) {
          const parts = id.split("_");
          const configType = parts[1];
          const fieldKey = parts[2];

          let fields, title, currentConfig;
          if (configType === "ai") {
            fields = ManageConfig.aiFields;
            title = "Edit AI Settings";
            currentConfig = await ManageConfig.getAiConfig(guildId);
          } else if (configType === "tts") {
            fields = ManageConfig.ttsFields;
            title = "Edit TTS Settings";
            currentConfig = await ManageConfig.getTtsConfig(guildId);
          } else if (configType === "websearch") {
            fields = ManageConfig.webSearchFields;
            title = "Edit Web Search Settings";
            currentConfig = await ManageConfig.getWebSearchConfig(guildId);
          }

          const field = fields.find(f => f.key === fieldKey);
          if (!field) return;

          const modalCustomId = `modal_${configType}_${fieldKey}_${Date.now()}`;
          const modal = createEditModal(modalCustomId, title, [field], currentConfig);

          await btnInt.showModal(modal);

          try {
            const modalSubmitInt = await btnInt.awaitModalSubmit({
              filter: i => i.customId === modalCustomId && i.user.id === user.id,
              time: 60_000
            });

            await modalSubmitInt.deferUpdate();
            const value = modalSubmitInt.fields.getTextInputValue(fieldKey);

            let data = { [fieldKey]: field.type === "number" ? Number(value) : value };
            if (configType === "ai") await ManageConfig.setAiConfig(guildId, data);
            else if (configType === "tts") await ManageConfig.setTtsConfig(guildId, data);
            else if (configType === "websearch") await ManageConfig.setWebSearchConfig(guildId, data);

            await updateMessage();
          } catch (err) {}
          return;
        }

        if (id === "perm_create") {
          const permissions = getAvailablePermissions();
          const modal = new ModalBuilder()
            .setCustomId(`modal_perm_create_${Date.now()}`)
            .setTitle("Create Permission")
            .addComponents(
              new ActionRowBuilder().addComponents(
                new TextInputBuilder()
                  .setCustomId("targetType")
                  .setLabel("Type (role/user)")
                  .setStyle(TextInputStyle.Short)
                  .setPlaceholder("role or user")
                  .setRequired(true)
                  .setMaxLength(4)
              ),
              new ActionRowBuilder().addComponents(
                new TextInputBuilder()
                  .setCustomId("targetId")
                  .setLabel("Target ID (role/user ID)")
                  .setStyle(TextInputStyle.Short)
                  .setPlaceholder("123456789012345678")
                  .setRequired(true)
                  .setMaxLength(20)
              ),
              new ActionRowBuilder().addComponents(
                new TextInputBuilder()
                  .setCustomId("permission")
                  .setLabel("Permission name")
                  .setStyle(TextInputStyle.Short)
                  .setPlaceholder(`Options: ${permissions.join(", ")}`)
                  .setRequired(true)
                  .setMaxLength(32)
              )
            );

          await btnInt.showModal(modal);

          try {
            const modalSubmitInt = await btnInt.awaitModalSubmit({
              filter: i => i.customId.startsWith("modal_perm_create_") && i.user.id === user.id,
              time: 60_000
            });

            await modalSubmitInt.deferUpdate();
            const targetType = modalSubmitInt.fields.getTextInputValue("targetType").toLowerCase();
            const targetId = modalSubmitInt.fields.getTextInputValue("targetId");
            const permission = modalSubmitInt.fields.getTextInputValue("permission");

            if (!["role", "user"].includes(targetType)) {
              return modalSubmitInt.reply({ content: `${emojis.exclamation} Type must be "role" or "user"`, flags: MessageFlags.Ephemeral });
            }

            await ManageConfig.createPermission(guildId, targetType, targetId, permission);
            await updateMessage();
          } catch (err) {}
          return;
        }

        if (id.startsWith("perm_manage_")) {
          const permId = id.replace("perm_manage_", "");
          const allPerms = await ManageConfig.getPermissions(guildId);
          const perm = allPerms.find(p => p.id === permId);
          if (!perm) return;

          const availablePermissions = getAvailablePermissions();
          const modal = new ModalBuilder()
            .setCustomId(`modal_perm_manage_${permId}_${Date.now()}`)
            .setTitle("Manage Permission")
            .addComponents(
              new ActionRowBuilder().addComponents(
                new TextInputBuilder()
                  .setCustomId("targetType")
                  .setLabel("Type (role/user)")
                  .setStyle(TextInputStyle.Short)
                  .setValue(perm.targetType)
                  .setRequired(true)
                  .setMaxLength(4)
              ),
              new ActionRowBuilder().addComponents(
                new TextInputBuilder()
                  .setCustomId("targetId")
                  .setLabel("Target ID (role/user ID)")
                  .setStyle(TextInputStyle.Short)
                  .setValue(perm.targetId)
                  .setRequired(true)
                  .setMaxLength(20)
              ),
              new ActionRowBuilder().addComponents(
                new TextInputBuilder()
                  .setCustomId("permission")
                  .setLabel("Permission name")
                  .setStyle(TextInputStyle.Short)
                  .setValue(perm.permission)
                  .setPlaceholder(`Options: ${availablePermissions.join(", ")}`)
                  .setRequired(true)
                  .setMaxLength(32)
              )
            );

          await btnInt.showModal(modal);

          try {
            const modalSubmitInt = await btnInt.awaitModalSubmit({
              filter: i => i.customId.startsWith(`modal_perm_manage_${permId}_`) && i.user.id === user.id,
              time: 60_000
            });

            await modalSubmitInt.deferUpdate();
            const targetType = modalSubmitInt.fields.getTextInputValue("targetType").toLowerCase();
            const targetId = modalSubmitInt.fields.getTextInputValue("targetId");
            const permission = modalSubmitInt.fields.getTextInputValue("permission");

            if (!["role", "user"].includes(targetType)) {
              return modalSubmitInt.reply({ content: `${emojis.exclamation} Type must be "role" or "user"`, flags: MessageFlags.Ephemeral });
            }

            await ManageConfig.deletePermissionById(permId);
            await ManageConfig.createPermission(guildId, targetType, targetId, permission);
            await updateMessage();
          } catch (err) {}
          return;
        }

        if (id.startsWith("perm_delete_")) {
          await btnInt.deferUpdate();
          const permId = id.replace("perm_delete_", "");
          await ManageConfig.deletePermissionById(permId);
          await updateMessage();
          return;
        }

      } catch (err) {
        console.error("Manage button error:", err);
      }
    });

    const cleanup = () => {
      try { buttonCollector.stop(); } catch {}
    };
    buttonCollector.on("end", cleanup);
  }
};