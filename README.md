# FlexPOS

## A. Project introduction

FlexPOS is a locally runnable project for a no-code, modular point-of-sale and business management platform. Its goal is to let many businesses design and operate their own POS systems from one application, with isolated business data and versioned configurations.

**Current phase · 1 — Project Foundation.** The dashboard shows live API and PostgreSQL health. The foundation includes an Alembic baseline, local Compose services, and a responsive light/dark shell. Authentication, tenant isolation, workspace provisioning, sales and the POS builder are on the roadmap.

React, Vite, TypeScript, React Router, TanStack Query, Zod, Lucide and Tailwind CSS run the dashboard. The shadcn/ui configuration, design tokens and shared button provide the base for additional UI components. The API runs on Python 3.12, FastAPI, Uvicorn, Pydantic, SQLAlchemy and Psycopg. PostgreSQL 17, Alembic, pgAdmin and Docker Compose handle local data and infrastructure.

```mermaid
flowchart LR
    Browser["React / Vite"] -->|REST| API["FastAPI"]
    API -->|SQLAlchemy / Psycopg · app role| Postgres["PostgreSQL 17"]
    Migration["One-shot Alembic service"] -->|migration role| Postgres
    Admin["pgAdmin"] -->|operator-selected role| Postgres
```

The application is a modular monolith. Features live in the frontend and backend by domain, with shared layout and database configuration. Phase 2 will add relational users, memberships, businesses and branches with tenant-aware constraints, RLS policies, and transaction-local actor and tenant context. Later phases will use JSONB for versioned POS configurations and relational tables for commerce and accounting records.

```text
flexpos/
├── frontend/
│   ├── src/{components,features,layouts,lib}/
│   ├── tests/
│   └── package-lock.json
├── backend/
│   ├── app/{core,database,modules}/
│   ├── alembic/versions/
│   ├── tests/
│   └── requirements.txt
├── infrastructure/postgres/10-roles.sql
├── compose.yaml
├── .env.example
└── README.md
```

The previous Supabase client, authentication calls, direct workspace queries, RPC, migrations, seed and tests were retired from the running code. This transition did not connect to or modify the hosted database. Phase 2 must explicitly map the former profiles, businesses, memberships and branches if existing records need migration.

## B. System requirements

Use 64-bit Windows 11 or a Windows 10 build supported by the Docker Desktop version you install. Enable hardware virtualization. A practical development machine has 4 logical CPU cores, 16 GB RAM and at least 20 GB free disk space for WSL, images, volumes and dependencies.

| Tool | Version | When required |
| --- | --- | --- |
| Docker Desktop with Linux containers and Compose | Current supported release, Compose v2 or later | Containerized setup and isolated database tests |
| WSL 2 | Version supported by Docker Desktop | Docker Desktop with the WSL backend |
| Git | Current Git for Windows 2.x | Clone and version control. A ZIP is enough to run the code. |
| Node.js and npm | Node 24 LTS, npm 11 | Running Vite and frontend checks directly on Windows |
| Python | 3.12.x | Running FastAPI, Alembic and backend tests directly on Windows |
| VS Code, GitHub Desktop, Postman | Current supported release | Optional editor, Git client and API client |

The default host ports are **5432**, **5050**, **8000** and **5173**. They bind to `127.0.0.1`. Container-to-container traffic uses the Docker network.

## C. Required software installation

1. Download the matching Git for Windows installer and run it. Select the option that makes Git available from PowerShell and third-party software. Open a new terminal when the installer finishes. [Git for Windows](https://git-scm.com/download/win)
2. Enable WSL 2 if using Docker Desktop's WSL backend. Open PowerShell as Administrator, run the commands below, restart if prompted, and verify the WSL version after restart. If Windows requests Linux setup, create the local Linux user when the distribution opens. PowerShell can run all project commands directly. [Microsoft WSL installation guide](https://learn.microsoft.com/windows/wsl/install)

   ```powershell
   wsl --install
   wsl --update
   wsl --set-default-version 2
   wsl --status
   wsl -l -v
   ```

3. Download Docker Desktop for your CPU architecture and run its installer. Select the WSL 2 backend when prompted. Launch **Docker Desktop** from Start, review the license terms, and wait for the Linux engine to start. [Docker Desktop for Windows](https://docs.docker.com/desktop/setup/install/windows-install/)
4. For host frontend development, select **Node.js 24 LTS** in the download picker, download the Windows installer, and include npm and PATH integration. Open a new terminal. [Node.js downloads](https://nodejs.org/en/download)
5. For host backend development, install **Python 3.12**. Select **Add python.exe to PATH** in the standalone installer. With multiple versions installed, use `py -3.12` in place of `python` when creating the virtual environment. [Python 3.12 downloads](https://www.python.org/downloads/release/python-31210/)
6. For VS Code, run the Windows User Installer, enable **Add to PATH**, and reopen PowerShell. You can also use the editor's **File → Open Folder** command. [VS Code on Windows](https://code.visualstudio.com/docs/setup/windows)
7. If you prefer a graphical Git client, install GitHub Desktop and open the working folder with **File → Add local repository** once it is a Git checkout. [GitHub Desktop](https://desktop.github.com/download/)
8. For Postman, install and launch the Windows app. Use a local request tab to send GET requests to the addresses in section O. [Postman](https://www.postman.com/downloads/)

Verify the tools you installed in a new PowerShell window. If execution policy blocks `npm.ps1`, use `npm.cmd` as shown throughout this guide.

```powershell
git --version
docker --version
docker compose version
node --version
npm --version
python --version
```

The fully containerized method includes Node, npm, Python and PostgreSQL in images. Host installations of these runtimes are optional for that method.

## D. Downloading or cloning the project

If you already have the project folder, open it and skip the download. For a hosted repository, replace the example URL with your actual Git URL.

```powershell
Set-Location ([Environment]::GetFolderPath('MyDocuments'))
git clone https://github.com/YOUR-ACCOUNT/FlexPOS.git
Set-Location .\FlexPOS
code .
```

Alternatively download the repository ZIP, choose **Extract All**, then open the extracted folder containing `compose.yaml` in VS Code. Open **Terminal → New Terminal**, select PowerShell, and use `Get-Location` and `Get-ChildItem compose.yaml` to confirm the project root. Change directories with `Set-Location 'C:\path\to\FlexPOS'` if necessary.

## E. Environment variables

From the project root, create `.env` once. Preserve your existing file if you already configured this checkout.

```powershell
Copy-Item .env.example .env
code .env
```

Generate four independent random passwords in PowerShell. Paste one line into each password field in `.env` and save it. Keep the terminal output private.

```powershell
$flexposGenerator = [Security.Cryptography.RandomNumberGenerator]::Create()
try {
    1..4 | ForEach-Object {
        $flexposSecretBytes = New-Object byte[] 32
        $flexposGenerator.GetBytes($flexposSecretBytes)
        [BitConverter]::ToString($flexposSecretBytes).Replace('-', '').ToLowerInvariant()
    }
} finally {
    $flexposGenerator.Dispose()
}
```

| Variable | Default or required value | Used by |
| --- | --- | --- |
| `APP_ENV` | `development`, `test` or `production` | Backend environment setting. The Compose setup is for development. |
| `DB_HOST` | `127.0.0.1` on Windows | Host backend and Alembic. Compose uses `postgres`. |
| `DB_PORT` | `5432` | PostgreSQL host port; container port stays `5432`. |
| `DB_NAME` | `flexpos` | Database name used by PostgreSQL, API and Alembic. |
| `POSTGRES_ADMIN_USER` | `postgres` | Bootstrap superuser, used for initialization and local database maintenance. |
| `POSTGRES_ADMIN_PASSWORD` | Required | Bootstrap superuser password. |
| `DB_MIGRATION_USER` | `flexpos_migrate` | Login that owns the database and runs Alembic. |
| `DB_MIGRATION_PASSWORD` | Required | Migration login password. |
| `DB_APP_USER` | `flexpos_app` | Restricted API database login. |
| `DB_APP_PASSWORD` | Required | API database login password. |
| `PGADMIN_DEFAULT_EMAIL` | `admin@flexpos.dev` | Initial pgAdmin login email, separate from database roles. |
| `PGADMIN_DEFAULT_PASSWORD` | Required | Initial pgAdmin login password. |
| `PGADMIN_PORT` | `5050` | pgAdmin host port; container port is `80`. |
| `BACKEND_PORT` | `8000` | API host port; container port is `8000`. |
| `FRONTEND_PORT` | `5173` | Vite host port; container port is `5173`. |
| `VITE_API_URL` | `http://localhost:8000` | Public browser-facing API base URL. |
| `CORS_ALLOWED_ORIGINS` | JSON list of the `localhost` and `127.0.0.1` Vite origins on port `5173` | Backend's exact browser origin allowlist. Quote the JSON with single quotes in `.env`. |
| `VITE_USE_POLLING` | `true` inside Compose | Vite config reads this process variable for file watching. |
| `WATCHFILES_FORCE_POLLING` | `true` inside Compose | Uvicorn's Watchfiles reloader. |
| `RUN_POSTGRES_TESTS` | `1` to opt in | Enables tests against a separate database whose name ends in `_test`. |

Use distinct database role names and passwords. Authentication starts in Phase 2, which will introduce the JWT signing secret, access and refresh expirations, and cookie settings. `.env` is ignored because it holds credentials. Keep secrets out of `VITE_*` variables since Vite can embed them in browser assets. [Vite environment variables](https://vite.dev/guide/env-and-mode)

## F. Docker Desktop configuration

Start Docker Desktop and wait for the engine. Confirm Docker points to the Linux engine with `docker context ls` and `docker info --format '{{.OSType}}'`. In **Settings → General**, enable the WSL 2 engine when applicable. To run Docker commands from a separate WSL distribution, enable that distribution under **Settings → Resources → WSL Integration**, then apply the change. [Docker Desktop WSL backend](https://docs.docker.com/desktop/features/wsl/)

```powershell
docker version
docker info
docker ps -a
docker image ls
docker volume ls
Get-NetTCPConnection -LocalPort 5432,5050,8000,5173 -State Listen -ErrorAction SilentlyContinue
```

If PostgreSQL already listens on `5432`, set `DB_PORT=55432` in `.env` and use that host port in Windows. pgAdmin inside Docker continues using `postgres:5432`. For other occupied ports see section S.

## G. Starting the Docker environment

Run these in PowerShell from the project root. First startup downloads the images and package dependencies.

```powershell
docker compose config --quiet
docker compose build
docker compose up -d
docker compose ps -a
docker compose logs --tail 100
```

`config --quiet` validates Compose input. `docker compose config` prints the full interpolated configuration, including secrets, so keep that output private. `build` builds the application images. `up -d` starts the services in the background. `ps -a` includes the completed migration job, and `logs` shows startup output.

You can also build and start in one command.

```powershell
docker compose up --build -d
```

| Service | Expected state | Default host port |
| --- | --- | --- |
| `postgres` | Running, healthy | `5432` |
| `migrate` | Exited with status `0`, following a successful Alembic upgrade | — |
| `backend` | Running, healthy | `8000` |
| `frontend` | Running, healthy | `5173` |
| `pgadmin` | Running and serving the login screen | `5050` |

The API waits for the migration job, which waits for PostgreSQL's TCP health check. The UI reports API or database errors while responding to requests. Source changes reload through bind mounts. After changing dependencies, commit the updated lockfile, then run `docker compose up --build -d`. For changes to frontend dependency installation or environment, recreate frontend with `docker compose up --build -d --force-recreate frontend`. [Docker Compose startup order](https://docs.docker.com/compose/how-tos/startup-order/)

## H. PostgreSQL database setup

The image creates `DB_NAME` in the named `postgres_data` volume. On first initialization, `infrastructure/postgres/10-roles.sql` creates the migration and app logins, transfers database ownership to the migration role, and grants the app role database CONNECT and public schema USAGE. The app role cannot create schema objects, administer roles, or bypass RLS. Phase 1 has no domain tables. Future migrations must explicitly grant required table privileges and install tenant policies.

Inside the `postgres` container, run the following commands from PowerShell. The explicit role options use values from the container even when you customized `.env`.

```powershell
$flexposAdmin = docker compose exec -T postgres printenv POSTGRES_USER
$flexposDb = docker compose exec -T postgres printenv POSTGRES_DB
$flexposAppRole = docker compose exec -T postgres printenv DB_APP_USER
docker compose exec postgres pg_isready -h 127.0.0.1 -d $flexposDb -U $flexposAdmin
docker compose exec postgres psql -U $flexposAdmin -d $flexposDb
docker compose exec postgres psql -h postgres -W -U $flexposAppRole -d $flexposDb -c 'SELECT current_user, current_database();'
```

In the interactive `psql` prompt type `\dt` to list tables and `\q` to return to PowerShell. The last command prompts for `DB_APP_PASSWORD` and should report the restricted role. Initialization runs on an empty data directory. Recreating a container with its existing named volume retains database records and existing login passwords. [Official PostgreSQL image](https://hub.docker.com/_/postgres)

## I. pgAdmin setup

1. Open [pgAdmin](http://localhost:5050) and sign in with `PGADMIN_DEFAULT_EMAIL` and `PGADMIN_DEFAULT_PASSWORD`.
2. In the object browser, right-click **Servers → Register → Server**. Set **Name** to `FlexPOS local`.
3. On **Connection**, enter **Host name/address** `postgres`, **Port** `5432` and **Maintenance database** equal to `DB_NAME`.
4. For local schema inspection, enter your `DB_MIGRATION_USER` and `DB_MIGRATION_PASSWORD`. If asked for a role, leave it blank. Leave **Connect now?** enabled and select **Save**. When you reopen a server connection with an unsaved password, enter the migration password again. Use the app role to verify restricted connectivity.
5. Expand **Servers → FlexPOS local → Databases → flexpos → Schemas → public → Tables**. You should see `alembic_version` when connected as the migration role. Use your configured database name if it differs.
6. Select the database, open **Tools → Query Tool**, run `SELECT current_user, current_database();` and then `SELECT version_num FROM public.alembic_version;`. The current revision is `0001`.

pgAdmin runs in a container. Within that container, `localhost` points to pgAdmin itself. `postgres` is the database service name on the shared Compose network. The named `pgadmin_data` volume preserves saved server registrations and the pgAdmin account. [pgAdmin container documentation](https://www.pgadmin.org/docs/pgadmin4/latest/container_deployment.html)

## J. Database migrations

Alembic records applied revisions in `public.alembic_version`. The `migrate` service has the migration credentials and mounts source migrations. Use its one-off command runner so schema owner credentials stay out of normal API operations. Compose applies `upgrade head` on startup.

```powershell
docker compose run --rm migrate alembic current
docker compose run --rm migrate alembic history
docker compose run --rm migrate alembic upgrade head
docker compose run --rm migrate alembic check
docker compose run --rm migrate alembic revision --autogenerate -m "describe the schema change"
```

After changing SQLAlchemy models, import them in the migration environment so Alembic can see their metadata. Read the generated file in `backend/alembic/versions/`, review both directions and correct constraints, indexes, privilege grants and RLS policies by hand. Review generated SQL using `docker compose run --rm migrate alembic upgrade head --sql`. Check the resulting tables with `\dt public.*` in `psql` or the pgAdmin object browser. [Alembic autogenerate documentation](https://alembic.sqlalchemy.org/en/latest/autogenerate.html)

**Back up before downgrading.** A downgrade can drop tables or data. Rehearse it against a separate test database, then review the resulting revision before using the same operation elsewhere.

```powershell
docker compose -p flexpos-test run --rm migrate alembic downgrade -1
docker compose -p flexpos-test run --rm migrate alembic current
docker compose -p flexpos-test run --rm migrate alembic upgrade head
```

Use the test environment variables in section P before running these commands.

## K. Database seeding

Phase 1 installs baseline migration metadata only. The app has no seed command, accounts, roles for application users, sample businesses, modules or templates. PostgreSQL logins are infrastructure accounts. Phase 2 will introduce application account creation and workspace data.

## L. Run FastAPI directly on Windows

From the project root, start PostgreSQL in Docker. Stop the Compose API if it already uses the local API port. The root `.env` is loaded by the Python app and Alembic even when the working directory is `backend`.

```powershell
docker compose up -d postgres
docker compose stop backend
Set-Location .\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:create_app --factory --reload --host 127.0.0.1 --port 8000
```

Use `DB_HOST=127.0.0.1` and the published `DB_PORT` in `.env`. If PowerShell blocks activation, run `.\.venv\Scripts\python.exe -m pip install -r requirements.txt`, `.\.venv\Scripts\alembic.exe upgrade head`, and `.\.venv\Scripts\python.exe -m uvicorn app.main:create_app --factory --reload --host 127.0.0.1 --port 8000`.

In a separate PowerShell window, check readiness with `Invoke-RestMethod http://localhost:8000/api/v1/health/ready` and open [Swagger UI](http://localhost:8000/docs). If you choose a different Uvicorn port, align `VITE_API_URL` with it.

## M. Run Vite directly on Windows

Run from the project root. Use a host or Compose API, and stop Compose Vite if it already occupies port `5173`.

```powershell
docker compose stop frontend
Set-Location .\frontend
npm.cmd ci
npm.cmd run dev
```

Set `VITE_API_URL` in the root `.env` before starting or building Vite. To use a different host port, run `npm.cmd run dev -- --port 5174` and add `http://localhost:5174` to the backend CORS list. Stop the dev server with **Ctrl+C** before running checks or use another terminal.

```powershell
npm.cmd run typecheck
npm.cmd run build
npm.cmd run preview
```

Vite preview normally runs at [http://localhost:4173](http://localhost:4173). Add that exact origin to `CORS_ALLOWED_ORIGINS` and restart or recreate the backend before testing API connectivity there. The production output is `frontend/dist/`. A static host must fall back to `index.html` for React Router paths such as `/system`.

## N. Accessing the application

| Service | Default address |
| --- | --- |
| Frontend | [http://localhost:5173](http://localhost:5173) |
| Backend base URL | [http://localhost:8000](http://localhost:8000) |
| Swagger | [http://localhost:8000/docs](http://localhost:8000/docs) |
| OpenAPI | [http://localhost:8000/openapi.json](http://localhost:8000/openapi.json) |
| pgAdmin | [http://localhost:5050](http://localhost:5050) |

1. Open the frontend. The **Overview** should show **Your local stack is ready** with FastAPI and PostgreSQL both **Online**.
2. Select **System status** to view the readiness check. Use **Refresh status** to retry after a stopped service comes back.
3. Use the menu button on a wide screen to collapse or expand navigation. The theme button switches between light and dark modes. Reload to verify the selected theme is saved in this browser.
4. Open **API documentation** from the dashboard to try a health request. Use pgAdmin and the instructions in section I to inspect the migration baseline.

## O. API documentation

| Method | Path | Purpose | Authentication |
| --- | --- | --- | --- |
| GET | `/api/v1/health/live` | Responds when the API can serve HTTP | None |
| GET | `/api/v1/health/ready` | Opens a database session under the runtime role and runs `SELECT 1` | None |
| GET | `/docs` | Swagger UI HTML | None |
| GET | `/docs/oauth2-redirect` | Swagger UI's built-in OAuth redirect helper | None |
| GET | `/redoc` | ReDoc HTML | None |
| GET | `/openapi.json` | OpenAPI JSON schema | None |

Examples from PowerShell with the default API port:

```powershell
Invoke-RestMethod http://localhost:8000/api/v1/health/live | ConvertTo-Json -Compress
Invoke-RestMethod http://localhost:8000/api/v1/health/ready | ConvertTo-Json -Compress
Invoke-RestMethod http://localhost:8000/openapi.json | Select-Object openapi, info
```

Liveness responds with HTTP 200 and `{"status":"ok"}`. Readiness responds with HTTP 200 and `{"status":"ok","database":"ok"}`. If the database is unavailable, readiness responds with HTTP 503:

```json
{"error":{"code":"database_unavailable","message":"PostgreSQL is unavailable."}}
```

Open **Health → GET /api/v1/health/ready → Try it out → Execute** in Swagger to see the status and JSON. In Postman create a GET request to the same URL, leave authorization unset, and select **Send**. The OpenAPI request returns a JSON document with the API title and path definitions.

## P. Testing and verification

From a running dev stack, execute the backend and frontend checks in their containers. The default Pytest run exercises settings, API shape, CORS, liveness, simulated offline readiness and error responses. Real database tests are opt-in.

```powershell
docker compose exec backend python -m pytest
docker compose exec frontend npm test
docker compose exec frontend npm run typecheck
docker compose exec frontend npm run build
```

For host checks, use `python -m pytest` from the activated `backend` virtual environment. Use `npm.cmd test`, `npm.cmd run typecheck` and `npm.cmd run build` from `frontend` after `npm.cmd ci`. Expect 12 backend checks to pass with two PostgreSQL checks skipped by default, six frontend tests to pass, a clean type check, and static assets under `frontend/dist/`.

Run integration tests from the root against an isolated Docker project. Its named volumes are separate from your development stack, and `DB_PORT` must be available. The tests enforce the `_test` database suffix.

```powershell
$env:DB_NAME = 'flexpos_test'
$env:DB_PORT = '55433'
try {
    docker compose -p flexpos-test up --build -d postgres
    if ($LASTEXITCODE -ne 0) { throw 'Test database startup failed' }
    docker compose -p flexpos-test run --build --rm migrate
    if ($LASTEXITCODE -ne 0) { throw 'Test migration failed' }
    docker compose -p flexpos-test run --rm --no-deps -e RUN_POSTGRES_TESTS=1 backend python -m pytest -m postgres
    if ($LASTEXITCODE -ne 0) { throw 'PostgreSQL integration tests failed' }
} catch {
    docker compose -p flexpos-test logs --tail 80 postgres
    throw
} finally {
    docker compose -p flexpos-test down
    Remove-Item Env:DB_NAME, Env:DB_PORT -ErrorAction SilentlyContinue
}
```

Expect both integration tests to pass. They check a real readiness response, runtime role restrictions and migration metadata isolation. If they fail, review the printed PostgreSQL logs and verify the test port, credentials and Alembic revision. For frontend failures, check `npm.cmd ci` output and the failed test name, then rerun the suite. Compare the browser's readiness URL and Origin with the configured API URL and CORS list if the live screen looks different.

To check persistence independently in the test stack, start the test `postgres` service with those overrides, insert a scratch row via the bootstrap account, recreate only `postgres` with `docker compose -p flexpos-test up -d --force-recreate --no-deps postgres`, and query the row again once PostgreSQL is healthy. Tenant-isolation and automated Playwright suites are planned for later phases. The first-use walkthrough provides a manual smoke check for this phase.

## Q. Docker container management

Run from the project root. Use `up -d` again if the stack was removed, or after changing `.env`.

```powershell
docker compose start
docker compose stop
docker compose restart
docker compose up --build -d
docker compose logs -f backend
docker compose exec backend sh
docker stats --no-stream
docker compose down
```

`exec backend sh` opens a Linux shell inside the running API container. Type `exit` to return to PowerShell. `down` removes stack containers and its network, while named volumes retain their data.

**Destructive command:** `docker compose down -v` also deletes the project's named volumes, including PostgreSQL data and pgAdmin settings. Create and verify a backup before removing volumes you still need.

## R. Database backup and restoration

Use `pg_dump` inside PostgreSQL and `docker compose cp` to copy binary dumps without PowerShell redirect or text conversion. Save a backup before destructive migrations.

```powershell
$flexposAdmin = docker compose exec -T postgres printenv POSTGRES_USER
$flexposDb = docker compose exec -T postgres printenv POSTGRES_DB
$flexposStamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$flexposDump = "backups/flexpos-$flexposStamp.dump"
New-Item -ItemType Directory -Path backups -Force | Out-Null
docker compose exec -T postgres pg_dump -U $flexposAdmin -d $flexposDb -Fc -f /tmp/flexpos-export.dump
if ($LASTEXITCODE -ne 0) { throw 'pg_dump failed' }
docker compose exec -T postgres pg_restore --list /tmp/flexpos-export.dump
if ($LASTEXITCODE -ne 0) { throw 'Archive verification failed' }
docker compose cp postgres:/tmp/flexpos-export.dump $flexposDump
if ($LASTEXITCODE -ne 0) { throw 'Backup copy failed' }
Get-FileHash -Algorithm SHA256 -LiteralPath $flexposDump
docker compose exec -T postgres rm -f /tmp/flexpos-export.dump
```

Keep the dump and its checksum in protected storage. Restrict access to approved operators and use encrypted storage for dumps containing sensitive data. A database dump does not carry cluster login roles and their passwords. If restoring on a new machine, initialize the PostgreSQL cluster and the original role names first. [PostgreSQL pg_dump manual](https://www.postgresql.org/docs/17/app-pgdump.html)

Restore into a fresh database in the same local cluster. Set `$flexposDump` to the backup path first if you opened a new terminal. Choose a unique database name so the active database remains available.

```powershell
$flexposAdmin = docker compose exec -T postgres printenv POSTGRES_USER
$flexposMigrator = docker compose exec -T postgres printenv DB_MIGRATION_USER
$flexposRestore = 'flexpos_restore'
docker compose exec -T postgres createdb -U $flexposAdmin -O $flexposMigrator $flexposRestore
if ($LASTEXITCODE -ne 0) { throw 'Choose an unused restore database name' }
docker compose exec -T postgres psql -U $flexposAdmin -d $flexposRestore -v ON_ERROR_STOP=1 -c 'REVOKE ALL ON DATABASE flexpos_restore FROM PUBLIC;'
if ($LASTEXITCODE -ne 0) { throw 'Could not restrict access to the restore database' }
docker compose cp $flexposDump postgres:/tmp/flexpos-restore.dump
if ($LASTEXITCODE -ne 0) { throw 'Restore copy failed' }
docker compose exec -T postgres pg_restore -U $flexposAdmin -d $flexposRestore --exit-on-error --single-transaction /tmp/flexpos-restore.dump
if ($LASTEXITCODE -ne 0) { throw 'Restore failed' }
docker compose exec -T postgres psql -U $flexposAdmin -d $flexposRestore -c 'SELECT version_num FROM public.alembic_version;'
docker compose exec -T postgres rm -f /tmp/flexpos-restore.dump
```

Keep the SQL database name in sync if you change `$flexposRestore`. Compare the restored revision and relevant table counts with the source database. To use the restored database locally, first grant CONNECT on it to your configured `DB_APP_USER` as the bootstrap account. Then set `DB_NAME=flexpos_restore` in `.env`, run `docker compose up -d`, and repeat the readiness check. Retain the source database until you verify the restored state. [PostgreSQL pg_restore manual](https://www.postgresql.org/docs/17/app-pgrestore.html)

## S. Troubleshooting

Run the diagnostics from the project root. For a failed container, inspect its logs before editing settings. Compose injects new environment variables when it recreates a container with `up -d`.

| Problem and likely cause | Diagnose in PowerShell | Resolution and expected result |
| --- | --- | --- |
| Docker Desktop is closed or the engine is still starting | `docker version` | Open Docker Desktop, wait for the engine, rerun the command, and confirm a **Server** section appears. |
| WSL 2 is missing or out of date | `wsl --status`, `wsl -l -v` | Install or update WSL using section C. Restart Windows if prompted, then start Docker Desktop and confirm a version 2 distribution. |
| Docker engine connection fails | `docker context ls`, `docker info` | Switch Docker Desktop to Linux containers and select its Linux context if necessary. Open a normal local PowerShell session if a restricted shell cannot access the engine pipe. `docker info` should report `OSType: linux`. |
| Port 5432 is occupied by another PostgreSQL service | `Get-NetTCPConnection -LocalPort 5432 -State Listen` | Set `DB_PORT=55432` and run `docker compose up -d`. Check `docker compose port postgres 5432` for the new host address. |
| Port 5173 is occupied | `Get-NetTCPConnection -LocalPort 5173 -State Listen` | Set `FRONTEND_PORT=5174` and add the new web origin to `CORS_ALLOWED_ORIGINS`. Run `docker compose up -d` and open port `5174`. |
| Port 8000 is occupied | `Get-NetTCPConnection -LocalPort 8000 -State Listen` | Set `BACKEND_PORT=8001` and `VITE_API_URL=http://localhost:8001`, then run `docker compose up -d`. Readiness should respond on `8001`. |
| Port 5050 is occupied | `Get-NetTCPConnection -LocalPort 5050 -State Listen` | Set `PGADMIN_PORT=5051`, run `docker compose up -d pgadmin`, and load the pgAdmin login page on `5051`. |
| PostgreSQL connection refused | `docker compose ps -a`, `docker compose logs --tail 60 postgres` | Start `postgres`, wait for healthy, and check the configured host and port. Readiness should return HTTP 200. |
| Password authentication fails after editing `.env` | Try the TCP `psql` command from section H and inspect `docker compose logs postgres` | Use the credentials already initialized in the volume, or rotate the PostgreSQL password with `\password` as the bootstrap account and update `.env`. Recreate the affected containers and retry. |
| Wrong database hostname | `docker compose exec backend printenv DB_HOST` | The container should return `postgres`. A host backend uses `127.0.0.1` and the published port instead. Correct the appropriate configuration, restart the caller, and rerun readiness. |
| pgAdmin cannot connect | `docker compose exec postgres pg_isready -h postgres` | Edit the registration to use `postgres:5432`, `DB_NAME` and the role's current password. Save and run the query in section I. |
| Alembic fails or reports a stale revision | `docker compose logs migrate`, `docker compose run --rm migrate alembic current` | Confirm PostgreSQL is healthy and the migration role connects. Review the failing revision and check `alembic history`. Fix the issue and rerun `upgrade head` before starting the API. |
| Missing environment variable | `Test-Path .env`, `docker compose config --quiet` | Create `.env` from the example and fill all passwords. Correct malformed JSON or out-of-range ports. Config validation should exit successfully. |
| Python dependency installation fails | `python --version`, `python -m pip --version` | Recreate the virtual environment with Python 3.12, verify package registry access, and install `requirements.txt` again. Run `python -m pip check`. |
| npm dependencies are missing or out of sync | `node --version`, `npm.cmd --version` | Use Node 24 and npm 11, then run `npm.cmd ci` within `frontend`. If a dependency change is intentional, regenerate `package-lock.json` with `npm.cmd install` and rerun checks. |
| Frontend cannot reach the backend | Browser Network panel and `Invoke-RestMethod http://localhost:8000/api/v1/health/live` | Set `VITE_API_URL` to the host-reachable API address, then restart Vite or recreate the container. The browser should request that URL and show a readiness result. |
| Browser reports a CORS error | Inspect the request's `Origin` and response headers in the browser Network panel | Add the exact scheme, host and port used by the frontend to `CORS_ALLOWED_ORIGINS`. Recreate or restart the API and check for a matching `Access-Control-Allow-Origin` response. |
| JWT errors from an older client | Inspect the requested URL and frontend origin | Open the current frontend and hard refresh. This phase exposes public health endpoints. JWT configuration begins with Phase 2. |
| A container repeatedly exits or restarts | `docker compose ps -a`, `docker compose logs --tail 80 SERVICE` | Replace `SERVICE` with the failing service, address the first error, then recreate it with `docker compose up -d SERVICE`. The migration job is expected to exit once with status 0. |
| PostgreSQL health check fails | `docker compose logs --tail 100 postgres`, `docker compose exec postgres pg_isready -h 127.0.0.1` | Look for bootstrap SQL errors, storage errors or a port conflict. Correct the failing setting, then rerun Compose and confirm healthy. Init scripts only run on fresh volumes. Back up or use a separate test project before deciding whether to reset a data volume. |
| Hot reload misses Windows edits | `docker compose logs --tail 30 frontend backend` | Edit the file under the mounted frontend or backend folder. Verify Docker Desktop can share the checkout and that polling is enabled. If running host processes, restart them after environment changes. |
| Volume permissions prevent startup | `docker volume ls`, `docker compose logs postgres pgadmin` | Keep PostgreSQL and pgAdmin on the Compose-managed named volumes. If a custom data directory caused the issue, take a backup before moving it and restore into a properly initialized named volume. Confirm the affected service can read and write its storage. |

## T. Development workflow

1. Start Docker Desktop.
2. Open the project folder in VS Code and open PowerShell.
3. Run `docker compose up -d`.
4. Check `docker compose ps -a` and the dashboard readiness.
5. Make code changes in the relevant feature folder.
6. Create and review an Alembic revision when SQLAlchemy metadata changes.
7. Run backend and frontend tests, and use the isolated PostgreSQL test project for database changes.
8. Run TypeScript checks and the frontend production build.
9. Review `git status` and `git diff` in a Git checkout, including dependency changes and migration SQL.
10. Commit intended source files and updated lockfiles. Keep `.env` and backups private.
11. Use `docker compose stop` when finished.

## U. Security guidelines

- Keep each database role's credentials independent. The API receives only its runtime role credentials. Use the migration role for schema ownership and the bootstrap role for local database maintenance.
- Treat Compose config output and the `.env` file as secret. If a password changes after PostgreSQL initialization, rotate it in PostgreSQL as the bootstrap account and update `.env`. Recreate affected containers and verify readiness.
- Keep origins explicit and bind development ports to localhost. Production needs a separate deployment configuration with TLS, secrets management, limited exposure, backup and restore testing, and restricted administrative interfaces. The dev stack uses reload servers and pgAdmin.
- Phase 2 will use Argon2id for application passwords, short-lived access tokens, rotating revocable refresh tokens in HTTP-only cookies, and CSRF protection. Store signing material on the server and plan staged rotation.
- Tenant isolation will require membership authorization, tenant-aware constraints, explicit grants, RLS under the separate app role, and transaction-local user and business context. Test tenant isolation using the restricted runtime role. [PostgreSQL row security policies](https://www.postgresql.org/docs/17/ddl-rowsecurity.html)
- Limit database dump access, use encrypted backup storage, and rehearse restoration into an isolated target before destructive migrations.

## V. Development roadmap and status

- [x] **1. Project Foundation** — API health, database roles, Alembic baseline, dashboard shell and development stack.
- [ ] **2. Authentication and Multi-Tenancy** — users, credentials, role and permission models, refresh sessions, business and branch provisioning, tenant RLS and isolation tests.
- [ ] **3. Products and Inventory** — categories, variants, stock and stock movements.
- [ ] **4. Core POS Transaction Engine** — transactions and line items, payment records, receipts and atomic stock deduction.
- [ ] **5. No-Code POS Builder** — component registry, responsive canvas, drag and drop, properties and drafts.
- [ ] **6. Dynamic POS Rendering Engine** — JSONB configuration, schema validation, publishing, version history and rollback.
- [ ] **7. Modular Feature Management** — registry, dependencies, permission gating and configurable navigation.
- [ ] **8. Templates and Custom Fields** — industry templates, custom field definitions and values, dynamic forms.
- [ ] **9. Reports and Analytics** — sales, revenue, stock and product performance.
- [ ] **10. Workflow Automation** — triggers, conditions, actions and operational notifications.
- [ ] **11. Intelligent Business Management** — forecasting, recommendations and business health.
- [ ] **12. Offline Functionality** — local storage for offline transactions, synchronization and conflict handling.
- [ ] **13. Production Deployment** — NGINX, HTTPS, security hardening, backups and monitoring.

The database currently contains infrastructure metadata. Future schema work includes profiles and business settings, customers and loyalty, suppliers and purchase orders, discounts and refunds, and platform subscriptions and audit logs. Add tables through Alembic in the phase that introduces their behavior and authorization. Production deployment and migration of legacy hosted business data are outside the Phase 1 verification scope.

Phase 1 verification used Docker Desktop on Windows, with PostgreSQL 17 and Alembic at `0001 (head)`. The backend passed 14 tests including two live PostgreSQL tests. A scratch record survived database container recreation, and both the record and Alembic revision were recovered from a dump. The frontend passed six tests, TypeScript checks and a production build. An Edge browser confirmed API connectivity, responsive routes, keyboard navigation, persisted theme changes and a successful pgAdmin connection to PostgreSQL. Automated accessibility scans reported zero violations in both themes on the overview page. The test tooling emitted a Starlette TestClient deprecation warning and the frontend build emitted Rollup warnings about dependency annotations.
