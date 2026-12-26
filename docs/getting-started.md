# Getting started

Requires Node.js 24 and npm.

```sh
npm ci
cp .env.example .env     # PowerShell: Copy-Item .env.example .env
npm run dev              # http://localhost:5174 (strict port); preview uses 4174
npm run dev -- --demo # dev server with sample data, no backend (see development-preview.md)
```

The app starts without credentials; `/auth` reports the missing Zitadel configuration. Reuse the existing OIDC client configuration through your local environment, keep credentials out of version control, and generate a dedicated session secret (see [authentication.md](authentication.md)).

To run the whole stack (this app, the API, the identity provider and storage) in Docker, use the Deploy repository: `musify up` for this computer, `musify up lan` for other devices on the network, `musify up tunnel` for a Cloudflare tunnel. See its `docs/quick-start.md`.

## Commands

```sh
npm run check
npm run lint
npm test
npm run test:smoke      # compiled server: start-up, sign-in and a basic journey against simulated services
npm run test:discovery  # the same for discovery, albums and profiles
npm run build
npm start            # runs the Node build, loading .env if present
```

## Origin

SvelteKit 3 reads `APP_ORIGIN` at build time to set the canonical origin. To test a build over local HTTP, set `APP_ORIGIN=http://localhost:3000` before `npm run build`. In production use the public HTTPS origin.

Behind a trusted proxy you can leave `APP_ORIGIN` unset and configure `PROTOCOL_HEADER=x-forwarded-proto` and `HOST_HEADER=x-forwarded-host`; the proxy must overwrite those headers. The old adapter's `ORIGIN` variable no longer configures this version. `/health` checks that the application started, not external services.
