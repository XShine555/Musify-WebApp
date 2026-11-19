# Getting started

Requirements, environment, commands and the production build.

Requires Node.js 24 and npm.

```sh
npm ci
cp .env.example .env
npm run dev
```

In PowerShell, use `Copy-Item .env.example .env`. Development runs at `http://localhost:5174` with a strict port; preview uses port 4174. The foundation starts without credentials, and `/auth` reports missing Zitadel configuration. Reuse the existing OIDC client configuration through your local environment; keep credentials out of version control and generate a dedicated session encryption secret.

```sh
npm run check
npm run lint
npm test
npm run test:smoke
npm run build
npm start
```

`npm start` runs the Node build and loads `.env` if it exists. SvelteKit 3 uses `paths.origin`: this project reads `APP_ORIGIN` **at build time** to set the canonical origin. To test the build over local HTTP, set `APP_ORIGIN=http://localhost:3000` before `npm run build`. Use the public HTTPS origin in production.

Alternatively, behind a trusted proxy, leave `APP_ORIGIN` unset and configure `PROTOCOL_HEADER=x-forwarded-proto` and `HOST_HEADER=x-forwarded-host`; the proxy must overwrite these headers. `/health` checks application startup, not external service health. The previous adapter's `ORIGIN` variable no longer configures this version.

`npm run test:smoke` builds in test mode without a fixed canonical origin and checks the server against a simulated API. It does not connect to a real Zitadel instance. Afterwards, run `npm run build` to generate the production artifact with the chosen origin.
