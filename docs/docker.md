# Docker

```sh
docker compose up -d --build
docker compose ps
docker compose down
```

The app is exposed at `http://localhost:5174` with a `/health` check and starts without an `.env` file. It uses `http://host.docker.internal:5111` for an API on the host unless `API_BASE_URL` is set. Inside Docker `localhost` is the container, so use an address reachable from it.

The image needs no secrets or files from the old `web-player`, and the same image serves every environment: the public host and protocol come from the trusted edge. The issuer must be HTTPS in production and reachable from both the container and the browser.

The Deploy repository consumes the published image through `WEB_APP_IMAGE` and supplies the OIDC settings, API address, proxy headers and a dedicated `WEB_APP_SESSION_SECRET`. Its container is named `musify-web-player`. Connected local development is described in Deploy's `docs/connected-development.md`.
