import { ComponentType, ButtonStyle, MessageFlags, SeparatorSpacingSize, TextInputStyle } from "discord.js";
import { ManageConfig } from "../../services/manage.js";
import { checkPermission } from "../../utils/permissions.js";
import { emojis } from "../../utils/emojis.js";

export async function buildManageComponents(user, guildId, currentPage = 0) {
  const itemsPerPage = 5;
  const isStaff = await checkPermission(user, "staff");

  if (currentPage === 0) {
    return buildConfigPage(guildId);
  }

  return buildPermissionsPage(user, guildId, currentPage - 1, itemsPerPage, isStaff);
}

async function buildConfigPage(guildId) {
  const [aiConfig, ttsConfig, webSearchConfig] = await Promise.all([
    ManageConfig.getAiConfig(guildId),
    ManageConfig.getTtsConfig(guildId),
    ManageConfig.getWebSearchConfig(guildId),
  ]);

  const container = {
    type: ComponentType.Container,
    components: [
      { type: ComponentType.TextDisplay, content: `-# ${emojis.settings} **Guild Configuration**` },
    ],
  };

  const addConfigSection = (title, emoji, config, fields, configType) => {
    container.components.push({
      type: ComponentType.TextDisplay,
      content: `### ${emoji} ${title}`
    });

    for (const field of fields) {
      const value = config?.[field.key];
      const isSet = value !== undefined && value !== null && value !== "";
      const displayValue = isSet ? (field.secret ? "••••••••" : String(value)) : "Not set";

      container.components.push({
        type: ComponentType.TextDisplay,
        content: `**${field.label}**\n${field.description ?? ""}`
      });

      const actionRow = { type: ComponentType.ActionRow, components: [
        {
          type: ComponentType.Button,
          custom_id: `edit_${configType}_${field.key}`,
          label: "Edit",
          style: ButtonStyle.Secondary,
        }
      ]};
      container.components.push(actionRow);
      }

      container.components.push({
      type: ComponentType.Separator,
      spacing: SeparatorSpacingSize.Large,
      divider: false
      });
      };

  addConfigSection("AI Settings", emojis.ai, aiConfig, ManageConfig.aiFields, "ai");
  addConfigSection("TTS Settings", emojis.tts, ttsConfig, ManageConfig.ttsFields, "tts");
  addConfigSection("Web Search", emojis.web, webSearchConfig, ManageConfig.webSearchFields, "websearch");

  container.components.push({
    type: ComponentType.ActionRow,
    components: [
      {
        type: ComponentType.Button,
        custom_id: "manage_page_1",
        label: "Permissions",
        emoji: emojis.right,
        style: ButtonStyle.Secondary,
      },
    ],
  });

  return { components: [container], flags: MessageFlags.IsComponentsV2, allowedMentions: { parse: [] } };
}

async function buildPermissionsPage(user, guildId, page, itemsPerPage, isStaff) {
  const permissions = await ManageConfig.getPermissions(guildId);
  const totalPages = Math.ceil(permissions.length / itemsPerPage) || 1;
  const currentPage = Math.min(page, totalPages - 1);
  const startIndex = currentPage * itemsPerPage;
  const currentPerms = permissions.slice(startIndex, startIndex + itemsPerPage);

  const container = {
    type: ComponentType.Container,
    components: [
      { type: ComponentType.TextDisplay, content: `-# ${emojis.shield} **Permissions**` },
    ],
  };

  if (currentPerms.length === 0) {
    container.components.push({
      type: ComponentType.TextDisplay,
      content: "No custom permissions configured."
    });
  } else {
    for (const perm of currentPerms) {
      container.components.push({
        type: ComponentType.TextDisplay,
        content: `**${perm.permission}** • ${perm.targetType === "role" ? `<@&${perm.targetId}>` : `<@${perm.targetId}>`} (${perm.targetType})`
      });

      const actionRow = { type: ComponentType.ActionRow, components: [] };

      if (isStaff) {
        actionRow.components.push(
          {
            type: ComponentType.Button,
            custom_id: `perm_manage_${perm.id}`,
            label: "Edit",
            style: ButtonStyle.Secondary,
          },
          {
            type: ComponentType.Button,
            custom_id: `perm_delete_${perm.id}`,
            label: "Delete",
            style: ButtonStyle.Danger,
          }
        );
      }

      container.components.push(actionRow);

      if (currentPerms.indexOf(perm) !== currentPerms.length - 1) {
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

  const navRow = { type: ComponentType.ActionRow, components: [] };

  if (currentPage > 0) {
    navRow.components.push({
      type: ComponentType.Button,
      custom_id: `manage_page_${currentPage}`,
      emoji: emojis.left,
      style: ButtonStyle.Secondary,
    });
  }

  navRow.components.push({
    type: ComponentType.Button,
    custom_id: "manage_page_0",
    label: "Configs",
    emoji: emojis.left,
    style: ButtonStyle.Secondary,
  });

  if (isStaff) {
    navRow.components.push({
      type: ComponentType.Button,
      custom_id: "perm_create",
      label: "Create Permission",
      style: ButtonStyle.Success,
    });
  }

  if (currentPage < totalPages - 1) {
    navRow.components.push({
      type: ComponentType.Button,
      custom_id: `manage_page_${currentPage + 2}`,
      emoji: emojis.right,
      style: ButtonStyle.Secondary,
    });
  }

  container.components.push(navRow);

  return { components: [container], flags: MessageFlags.IsComponentsV2, allowedMentions: { parse: [] } };
}

export function createEditModal(customId, title, fields, currentValues = {}) {
  const values = currentValues ?? {};
  const components = fields.map(field => ({
    type: ComponentType.ActionRow,
    components: [{
      type: ComponentType.TextInput,
      custom_id: field.key,
      label: field.label,
      style: field.type === "number" ? TextInputStyle.Short : TextInputStyle.Paragraph,
      placeholder: field.secret ? "Leave empty to keep current value" : (field.placeholder ?? ""),
      ...(!field.secret && values[field.key] && { value: String(values[field.key]) }),
      required: false,
      min_length: field.min,
      max_length: Math.min(field.max || (field.type === "number" ? 5 : 4000), 4000),
    }],
  }));

  return {
    type: ComponentType.Modal,
    custom_id: customId,
    title: title.substring(0, 45),
    components,
  };
}