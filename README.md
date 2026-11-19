# Musify WebApp

The Musify web client: a SvelteKit 3 application (Svelte 5, TypeScript, Vite,
adapter-node) with Zitadel sign-in, encrypted sessions, a typed API
client, private artwork delivery and a persistent audio player. It is an
independent repository: it owns its source, dependencies and release image.

## Quick start

Requires Node.js 24 and npm.

```sh
npm ci
cp .env.example .env     # PowerShell: Copy-Item .env.example .env
npm run dev              # http://localhost:5174
npm run dev -- --demo # same, with illustrative data and no session
```

## Documentation

| Topic                                                   | File                                                       |
| ------------------------------------------------------- | ---------------------------------------------------------- |
| Setup, commands and production build                    | [docs/getting-started.md](docs/getting-started.md)         |
| Reviewing layouts and uploads without real services     | [docs/development-preview.md](docs/development-preview.md) |
| Zitadel sign-in and sessions                            | [docs/authentication.md](docs/authentication.md)           |
| Calling the API and regenerating its schema             | [docs/api.md](docs/api.md)                                 |
| Architecture, folder structure and ownership boundaries | [docs/architecture.md](docs/architecture.md)               |
| Running it in Docker                                    | [docs/docker.md](docs/docker.md)                           |
| Playback queue and devices                              | [docs/playback-queue.md](docs/playback-queue.md)           |
| What is blocked or unverified                           | [docs/pending-work.md](docs/pending-work.md)               |
| Repository rules                                        | [AGENTS.md](AGENTS.md)                                     |

Deployment (compose files, environment, release images) lives in the separate
Deploy repository.
