# Permissions

Permissions control who can manage Whisper's settings. They are assigned from the `/manage` command by selecting the roles and users that should have access.

## How it works

- Permissions are granted to **roles** and **users** selected in `/manage`.
- Any user without an assigned permission **cannot** manage these settings.
- For example, you can give a staff role the staff settings permission so its members can manage staff settings in `/settings`.

> [!WARNING]
> Users without assigned permissions CAN'T manage these settings. Make sure at least one role or user holds permissions before relying on the bot.

## What permissions unlock

Once a user holds the staff permission, they can manage the extra AI settings and extra settings in `/settings`:

| Group | Settings |
| --- | --- |
| Extra AI settings | Whitelisted roles, Whitelisted users, Whitelisted channels |
| Extra settings | Context Messages, Extra messages config |

## Granting permissions

1. Run `/manage` in your guild.
2. Open the permissions section.
3. Select the roles and users that should be allowed to manage settings.

> [!NOTE]
> This one is always needed. Until you grant permissions through `/manage`, nobody can manage the settings listed above.
