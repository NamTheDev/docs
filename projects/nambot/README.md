# NamBot

NamBot is a private Discord bot built with Bun, TypeScript and discord.js. It provides homeserver and Minecraft status, Minecraft control and playback from a local Jellyfin music library.

[Repository](https://github.com/NamTheDev/NamBot)

## Installation

Follow the repository's setup guide. Install with `bun install --frozen-lockfile`, configure the bot token and permitted Discord IDs in local files, and run `bun run start`. Do not commit the local configuration or bot token.

## Commands

| Command | What it does |
| --- | --- |
| `/status server`, `/status minecraft`, `/status bot` | Display the requested status report |
| `/mc` | Start Minecraft when stopped or stop it gracefully when running |
| `/music search`, `play`, `queue`, `skip`, `stop` | Find and play local Jellyfin tracks in Discord |
| `/help` | Display the command guide |
| `/keep-code` | If configured, get a code to create a Keep workspace, not to access existing notes |

## Permissions

Owner commands require the configured Discord account. Music runs in the configured server. The optional Keep command is registered only in the configured server and is restricted to two explicitly authorized accounts. Its reply is visible to only the requesting user and has no Reveal button. Only status commands support publishing their original report through Reveal.

Administrator permission is not required. The process's Docker access is powerful; do not add commands that accept arbitrary shell input.

## Verification

Run `bun run check` and `bun run test`. On an authorized host, `bun run test:integration` runs read-only status checks. Those checks do not toggle Minecraft or prove that Discord voice playback works.

[Commands and setup](https://github.com/NamTheDev/NamBot/blob/main/README.md) · [Keep guide](../keep/README.md)
