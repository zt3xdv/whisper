import { ComponentType, ButtonStyle, MessageFlags, SeparatorSpacingSize } from "discord.js";
import { emojis } from "../../utils/emojis.js";

export function buildAbout(data) {
  const top = data.contributors.slice(0, 8);
  const more = data.contributors.length > 8 ? ` +${data.contributors.length - 8} more` : "";
  const contribLinks = top.map(c => `[${c}](https://github.com/${c})`).join(", ") + more;

  const container = {
    type: ComponentType.Container,
    components: [
      { type: ComponentType.TextDisplay, content: `## Whisper` },
      { type: ComponentType.TextDisplay, content: `A yapper Discord bot that just lays around` },
      { type: ComponentType.Separator, spacing: SeparatorSpacingSize.Small, divider: false },
      { type: ComponentType.TextDisplay, content: `-# Thanks to all contributors! Without them, I wouldn't exist\n-# ${contribLinks}` },
      {
        type: ComponentType.ActionRow,
        components: [
          { type: ComponentType.Button, style: ButtonStyle.Link, emoji: emojis.github, label: "GitHub", url: "https://github.com/zt3xdv/whisper" },
          { type: ComponentType.Button, style: ButtonStyle.Secondary, customId: "about_stars", emoji: emojis.star, label: data.stars },
          { type: ComponentType.Button, style: ButtonStyle.Secondary, customId: "about_forks", label: `${data.forks} forks` }
        ]
      }
    ],
  };

  return { components: [container], flags: MessageFlags.IsComponentsV2, allowedMentions: { parse: [] } };
}
