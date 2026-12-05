import { MessageFlags, ComponentType, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, ButtonStyle } from "discord.js";
import { AutoroleConfig } from "../services/autorole.js";
import { buildAutoroleComponents } from "../components/autorole/renderComponents.js";
import { checkPermission } from "../utils/permissions.js";
import { emojis } from "../utils/emojis.js";

export default {
  name: "autorole",
  description: "Configure auto roles for new members",
  permissions: ["manage"],

  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const user = interaction.member ?? interaction.user;
    const guildId = interaction.guild.id;
    let lastReply;

    const updateMessage = async () => {
      const payload = await buildAutoroleComponents(user, guildId);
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

        if (id === "autorole_create") {
          const modal = new ModalBuilder()
            .setCustomId(`modal_autorole_create_${Date.now()}`)
            .setTitle("Create Auto Role")
            .addComponents(
              new ActionRowBuilder().addComponents(
                new TextInputBuilder()
                  .setCustomId("roleId")
                  .setLabel("Role ID")
                  .setStyle(TextInputStyle.Short)
                  .setPlaceholder("123456789012345678")
                  .setRequired(true)
                  .setMaxLength(20)
              )
            );

          await btnInt.showModal(modal);

          try {
            const modalSubmitInt = await btnInt.awaitModalSubmit({
              filter: i => i.customId.startsWith("modal_autorole_create_") && i.user.id === user.id,
              time: 60_000
            });

            const roleId = modalSubmitInt.fields.getTextInputValue("roleId");

            const role = modalSubmitInt.guild.roles.cache.get(roleId);
            if (!role) {
              return modalSubmitInt.reply({ content: `${emojis.exclamation} Role not found`, flags: MessageFlags.Ephemeral });
            }

            if (role.managed) {
              return modalSubmitInt.reply({ content: `${emojis.exclamation} Cannot use managed roles (integrations, bots, etc.)`, flags: MessageFlags.Ephemeral });
            }

            if (role.position >= modalSubmitInt.guild.members.me.roles.highest.position) {
              return modalSubmitInt.reply({ content: `${emojis.exclamation} Role is higher than or equal to my highest role`, flags: MessageFlags.Ephemeral });
            }

            const existing = await AutoroleConfig.getAutoroles(guildId);
            if (existing.some(ar => ar.roleId === roleId)) {
              return modalSubmitInt.reply({ content: `${emojis.exclamation} This role is already configured as an auto role`, flags: MessageFlags.Ephemeral });
            }

            await AutoroleConfig.createAutorole(guildId, roleId);
            await updateMessage();
            await modalSubmitInt.reply({ content: `${emojis.correct} Auto role added`, flags: MessageFlags.Ephemeral });
          } catch (err) {}
          return;
        }

        if (id.startsWith("autorole_delete_")) {
          await btnInt.deferUpdate();
          const autoroleId = id.replace("autorole_delete_", "");
          await AutoroleConfig.deleteAutoroleById(autoroleId);
          await updateMessage();
          return;
        }

      } catch (err) {
        console.error("Autorole button error:", err);
      }
    });

    const cleanup = () => {
      try { buttonCollector.stop(); } catch {}
    };
    buttonCollector.on("end", cleanup);
  }
};