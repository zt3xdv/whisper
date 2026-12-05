# Getting Started

Whisper is a Discord bot. This guide covers installing, configuring and deploying it.

## Install

Clone the GitHub repo and install dependencies with [Bun](https://bun.sh):

```bash
git clone https://github.com/zt3xdv/whisper.git
cd whisper

bun install
```

## Configure

Copy the example config and edit it:

```bash
cp config.example.json config.json
```

Open `config.json` and fill in the fields before starting the bot.

## Deploy

Execute the Discord bot:

```bash
bun run start
# or
bun src/index.js
```

## Post configuration

Invite the bot to your guild and manage the config using the `/manage` command. From there you can edit the AI provider, the tools' authentication and the permissions.

> [!IMPORTANT]
> Permissions management is always needed. Set up roles and users in `/manage` before anyone can manage settings.

## Next steps

- [Permissions](./permissions.md) - who can manage the bot.
- [`/manage` command](./manage.md) - full configuration reference.
