# Docker

For an independent local container, run from this directory:

```sh
docker compose up -d --build
docker compose ps
```

The application is exposed at `http://localhost:5174`, has a `/health` health check, and can start without an `.env` file. It uses `http://host.docker.internal:5111` for an API running on the host unless `API_BASE_URL` is set. Inside Docker, use an API address reachable from the container rather than host `localhost`.

To stop this independent container:

```sh
docker compose down
```

The standalone `Deploy` repository consumes the published WebApp image through `WEB_APP_IMAGE`. It supplies the OIDC settings, API address, trusted proxy headers, and a dedicated `WEB_APP_SESSION_SECRET`. Deploy keeps the container name `musify-web-player` until the shared edge configuration is renamed.

For local connected development, use the `compose.connected-dev.yml` and `CONNECTED-DEVELOPMENT.md` files in the sibling Deploy repository. The local build override can build WebApp from its independent checkout.

The standalone WebApp image needs neither secrets nor files from the old `web-player`. A Deploy release uses the same image in every environment, with its public host and protocol supplied by the trusted edge. The issuer must use HTTPS in production and be reachable from both the container and browser. `localhost` inside Docker identifies the container: adapt `API_BASE_URL` to the external services' network.
