import { ComponentType, ButtonStyle, MessageFlags, SeparatorSpacingSize } from "discord.js";
import { AutoroleConfig } from "../../services/autorole.js";
import { emojis } from "../../utils/emojis.js";

export async function buildAutoroleComponents(user, guildId) {
  const autoroles = await AutoroleConfig.getAutoroles(guildId);

  const container = {
    type: ComponentType.Container,
    components: [
      { type: ComponentType.TextDisplay, content: `-# ${emojis.settings} **Auto Roles**` },
    ],
  };

  if (autoroles.length === 0) {
    container.components.push({
      type: ComponentType.TextDisplay,
      content: "No auto roles configured. New members will not receive any roles automatically."
    });
  } else {
    for (const ar of autoroles) {
      container.components.push({
        type: ComponentType.TextDisplay,
        content: `<@&${ar.roleId}>`
      });

      const actionRow = {
        type: ComponentType.ActionRow,
        components: [
          {
            type: ComponentType.Button,
            custom_id: `autorole_delete_${ar.id}`,
            label: "Delete",
            style: ButtonStyle.Danger,
          }
        ]
      };
      container.components.push(actionRow);

      if (autoroles.indexOf(ar) !== autoroles.length - 1) {
        container.components.push({
          type: ComponentType.Separator,
          spacing: SeparatorSpacingSize.Small,
          divider: false
        });
      }
    }
  }

  container.components.push({
    type: ComponentType.Separator,
    spacing: SeparatorSpacingSize.Large,
    divider: false
  });

  const navRow = {
    type: ComponentType.ActionRow,
    components: [
      {
        type: ComponentType.Button,
        custom_id: "autorole_create",
        label: "Create Auto Role",
        style: ButtonStyle.Success,
      },
    ],
  };

  container.components.push(navRow);

  return { components: [container], flags: MessageFlags.IsComponentsV2, allowedMentions: { parse: [] } };
}