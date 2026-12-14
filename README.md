# Campus Neighbour

Group 9 proof of concept for JC2001 Introduction to Software Engineering. Campus Neighbour is a campus marketplace where students can publish and browse listings, message each other, arrange in-person trades, exchange items, and leave reviews. It includes notifications, moderation tools, and layouts for desktop and mobile browsers. The payment screen is for demonstration only.

## Run with Docker

Install and start Docker Desktop or Docker Engine with Docker Compose. The first build requires internet access to download images and dependencies.

1. Open a terminal in the project root and copy `.env.example` to `.env`. On macOS or Linux, run `cp .env.example .env`. In Windows PowerShell, run `Copy-Item .env.example .env`.

2. To load sample listings and accounts on a fresh database, set `DEMO_DATA_ENABLED=true` and choose a local `DEMO_PASSWORD` in `.env`.

3. Start the application.

   ```sh
   docker compose --env-file .env -f infra/compose.yml --profile app up --build -d
   ```

4. Open [http://localhost:8088](http://localhost:8088).

Sign in with `seller@example.test`, `buyer@example.test`, or `admin@example.test` and the password set in step 2. Existing demo accounts keep their original passwords. To try a trade, publish a listing as the seller and open a private browser window to contact the seller using the buyer account.

If the application is unavailable, inspect the service status and logs.

```sh
docker compose --env-file .env -f infra/compose.yml --profile app ps
docker compose --env-file .env -f infra/compose.yml --profile app logs --tail 100
```

To stop the services and keep the demonstration data, run the following command.

```sh
docker compose --env-file .env -f infra/compose.yml --profile app stop
```

## Repository layout

| Path                 | Contents                                                     |
| -------------------- | ------------------------------------------------------------ |
| `apps/web/`          | React and TypeScript frontend, component tests, and Playwright tests |
| `apps/api/`          | Spring Boot backend, Java tests, and database migrations     |
| `infra/`             | Docker Compose and runtime configuration                     |
| `docs/`              | Requirements, design, API, testing, and operations documentation |
| `.github/workflows/` | GitHub Actions checks                                        |

See the [operations guide](docs/operations.md) for a development setup and the [test plan](docs/testing.md) for verification scope. Match the submission commit to its run in [GitHub Actions](https://github.com/JianYhan/Campus-Neighbour/actions).

## Coursework submission

Export the source at the selected commit. Add the 8–12-page PDF user manual alongside this README and compress the project folder into one ZIP. Keep local `.env` files, data volumes, dependency caches, and build caches out of the ZIP.
