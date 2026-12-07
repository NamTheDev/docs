# keep

Keep is a local-first browser app for notes, checklists, labels, reminders and JSON backups. No code is needed to use local notes. Optional Cloud Sync keeps one linked workspace per browser profile.

[Open keep](https://namthedev.github.io/keep/) · [Repository](https://github.com/NamTheDev/keep)

## Installation

The public site needs no installation. For development, install Bun and Git:

```sh
git clone https://github.com/NamTheDev/keep.git
cd keep
bun install --frozen-lockfile
bun run dev
```

Open http://localhost:3000. Local development and the public site have separate browser storage.

## Usage

Use the quick composer or **New note** or **New checklist**. Organize notes with labels, pinning, colors, archive and the Recycle Bin. Reminders appear within Keep; they do not send operating-system notifications.

Open **Settings → Cloud Sync** to choose a path:

| Action | What you need |
| --- | --- |
| Create a workspace | A creation code from the host. Copies this device's local notes into the new workspace. |
| Join a workspace | A sync code from its owner. Existing local notes stay separate. |
| Recover owner access | The saved recovery key. Replaces previous owner sessions. |

Disconnect before setting up another workspace. Disconnect keeps a local copy without deleting the cloud workspace. Reconnect does not replace your sync code; deliberate owner-only replacement signs out paired devices. If another Keep tab is handling sync, close it to continue in this tab.

## Data and backups

Use **Data & help → Export backup** before switching browsers, disconnecting, or clearing browser data. Importing a backup merges notes into the current local data. Recovery keys and access codes are not a substitute for note backups. Cloud Sync is not end-to-end encrypted.

## Architecture and development

GitHub Pages serves a static frontend. Without Cloud Sync, the browser stores notes locally. The optional Bun API uses SQLite and an authenticated WebSocket to sync edits; each device needs its own session. Existing browser storage is not automatically transferred to a different browser profile or origin.

```text
OPEN Keep
IF no workspace is linked
    SAVE notes locally
    OFFER separate Create, Join and Recover actions
ELSE
    SYNC edits with the linked workspace
    REQUIRE Disconnect before linking another workspace
```

## Verification

Run `bun run typecheck`, `bun test` and `bun run build`. CI covers desktop and mobile UI, workspace sync and the production Pages release.

[Project guide](https://github.com/NamTheDev/keep/blob/main/docs/PROJECT_GUIDE.md) · [Cloud Sync reference](https://github.com/NamTheDev/keep/blob/main/docs/CLOUD_SYNC.md) · [Architecture](https://github.com/NamTheDev/keep/blob/main/docs/ARCHITECTURE.md)
