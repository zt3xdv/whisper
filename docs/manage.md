# `/manage` Command

`/manage` is Whisper's configuration command. Run it in your guild after inviting the bot: it gives you access to every configuration area described below.
Only users with `Administrator` or `manage` permission can access this command.

## Configuration areas

| Area | What you can edit |
| --- | --- |
| AI provider | Max tokens, model, base URL, token |
| Tools authentication | Tavily web search token, Elevenlabs TTS config |
| Permissions | Roles and users allowed to manage settings |

## AI provider

Configure the AI provider that powers the bot:

| Field | Purpose |
| --- | --- |
| Max tokens | Maximum number of tokens per response |
| Model | Model used by the provider |
| Base URL | Provider API endpoint |
| Token | API authentication token |

## Tools authentication

Authenticate the bot's tools:

| Tool | Required auth |
| --- | --- |
| Tavily | Web search auth token |
| Elevenlabs | Text To Speech configuration |

## Permissions

Select the roles and users that will hold permissions. This is the only way to grant access to `/settings`, and it is always required, users without assigned permissions can't manage the extra AI settings and extra settings. See [Permissions](./permissions.md).

> [!NOTE]
> Start with permissions when you run `/manage` for the first time; the rest of the configuration is only manageable by users you authorize.
