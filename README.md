# Rage Platform Architecture

A complete TypeScript client-server architecture inspired by RageMP/FiveM-style multiplayer platforms. The repository is organized as an npm workspace with a Master Server API, an Electron + React launcher client, and a dedicated game-server emulator.

## Project tree

```text
apps/
  master-server/       Express + Prisma API, auth, server discovery, admin CRUD
  client/              Electron + React + Tailwind launcher UI
  dedicated-server/    Dedicated instance emulator that sends heartbeats
```

## Stack

- **Master Server:** Node.js, TypeScript, Express, Prisma ORM, SQLite by default.
- **Auth:** Username/password registration and login, bcrypt-compatible password hashing, JWT bearer sessions.
- **Client:** Electron, React, TypeScript, TailwindCSS, dark gaming launcher UI.
- **Server Emulator:** Node.js/TypeScript heartbeat publisher.

## Master Server API

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/auth/register` | Create account. The first registered user is automatically `Admin`. |
| `POST` | `/auth/login` | Login and receive `{ user, token }`. |
| `GET` | `/servers` | Fetch online server list for clients. |
| `POST` | `/servers/heartbeat` | Dedicated servers publish status and assets URL. |
| `GET/PUT/DELETE` | `/admin/users` | Admin-only user manager. |
| `GET/POST/PUT/DELETE` | `/admin/servers` | Admin-only server manager. |

## Local development

```bash
npm install
cp apps/master-server/.env.example apps/master-server/.env
npm run prisma:migrate
npm run dev:master
npm run dev:dedicated
npm run dev:client
```

The API listens on `http://localhost:4000` by default. The Electron launcher stores its API URL, selected GTA executable, downloaded server assets, and mock connection handoff under Electron's `userData` directory.

## GTA 5 launch pipeline

When a user clicks **Connect**, the Electron main process:

1. Reads the selected server's `assets_url`.
2. Checks local assets under `server_assets/{server_id}`.
3. Uses HTTP `HEAD` metadata plus local manifest data to decide whether assets are current.
4. Streams missing/outdated assets to disk and sends progress events to the React UI.
5. Detects `GTA5.exe` from known Windows install paths or a manually selected path.
6. Writes `connection.json` containing server IP, port, auth token, and asset root.
7. Spawns the game with mock CLI handoff arguments.

The native injection layer is intentionally stubbed. A production RageMP-like client would replace the CLI/file handoff with a signed native bootstrapper, C++ DLL injector, or sanctioned plugin interface that passes the connection payload into the game process.

## Verification

```bash
npm run typecheck
npm run build
```
