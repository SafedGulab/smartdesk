# SmartDesk — Complete Setup Guide

SmartDesk is a support ticket and workflow management system built with React + TypeScript (frontend), Node.js + Express + Prisma (backend), and PostgreSQL.

This guide assumes **nothing is installed** on your machine. Follow the sections in order.

---

## Table of contents

1. [What yo u will install](#1-what-you-will-install)
2. [Install Node.js](#2-install-nodejs)
3. [Install Docker Desktop](#3-install-docker-desktop)
4. [Install Git](#4-install-git-optional-but-recommended)
5. [Get the project code](#5-get-the-project-code)
6. [Install project dependencies](#6-install-project-dependencies)
7. [Start the database](#7-start-the-database)
8. [Configure environment variables](#8-configure-environment-variables)
9. [Create the database schema](#9-create-the-database-schema)
10. [Seed demo data](#10-seed-demo-data-optional)
11. [Run the app](#11-run-the-app)
12. [Log in and use the app](#12-log-in-and-use-the-app)
13. [Running tests](#13-running-tests)
14. [Everyday commands cheat sheet](#14-everyday-commands-cheat-sheet)
15. [Troubleshooting](#15-troubleshooting)

---

## 1. What you will install

| Tool | Purpose | Minimum version |
| --- | --- | --- |
| Node.js | Runs the backend and builds the frontend | 20.0 |
| npm | Comes with Node.js; installs packages | 10.0 (comes with Node 20) |
| Docker Desktop | Runs PostgreSQL in a container | latest |
| Git | Downloads the project code | any |

Everything else (Postgres, React, Express, Prisma, etc.) is installed automatically by `npm install`.

---

## 2. Install Node.js

### macOS

**Option A — Download installer (easiest):**
1. Go to https://nodejs.org/
2. Download the **LTS** version (should be 20.x or newer).
3. Open the `.pkg` file and click through the installer.

**Option B — Homebrew (if you have it):**
```bash
brew install node@20
```

### Windows

1. Go to https://nodejs.org/
2. Download the **LTS Windows Installer (.msi)**.
3. Run the installer. Keep every default option.
4. Restart any open terminals/PowerShell windows after install.

### Linux (Ubuntu / Debian)

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
```

### Verify

Open a new terminal window and run:

```bash
node --version
npm --version
```

You should see `v20.x.x` or higher and `10.x.x` or higher.

---

## 3. Install Docker Desktop

Docker runs PostgreSQL for you. You will **not** need to install PostgreSQL manually.

### macOS

1. Go to https://www.docker.com/products/docker-desktop/
2. Download **Docker Desktop for Mac** (choose the right chip — Apple Silicon or Intel).
3. Open the `.dmg` file and drag Docker to Applications.
4. Launch Docker Desktop from Applications. **Wait for the whale icon in the menu bar to stop animating** — this means Docker is ready.

### Windows

1. Go to https://www.docker.com/products/docker-desktop/
2. Download **Docker Desktop for Windows**.
3. Run the installer. When asked, enable **WSL 2** integration.
4. Restart your PC when prompted.
5. Launch Docker Desktop. Wait for the whale icon in the system tray to stop animating.

### Linux

Follow https://docs.docker.com/engine/install/ for your distribution. On Ubuntu:

```bash
sudo apt-get update
sudo apt-get install -y docker.io docker-compose-plugin
sudo usermod -aG docker $USER
# Log out and back in so the group change takes effect
```

### Verify

```bash
docker --version
docker compose version
```

Both commands should print a version. If not, Docker Desktop is not running — open it from your Applications/Start menu and wait for it to finish starting.

---

## 4. Install Git (optional but recommended)

### macOS

Git ships with Xcode Command Line Tools. If not already installed:

```bash
xcode-select --install
```

### Windows

Download from https://git-scm.com/download/win and install with defaults.

### Linux

```bash
sudo apt-get install -y git
```

### Verify

```bash
git --version
```

---

## 5. Get the project code

If you already have the `naman-prod` folder locally, **skip to step 6**.

If you are starting from scratch on a new machine and have pushed the code to GitHub:

```bash
cd ~                                       # or wherever you want it to live
git clone <your-github-repo-url> naman-prod
cd naman-prod
```

Otherwise, copy the project folder onto the new machine via a USB stick, Google Drive, etc., and `cd` into it:

```bash
cd /path/to/naman-prod
```

### Verify

You should see these files/folders:

```bash
ls
# client  server  docker-compose.yml  package.json  README.md  render.yaml  (and more)
```

---

## 6. Install project dependencies

From the project root (`naman-prod/`):

```bash
npm install
```

This installs packages for the root, `client/`, and `server/` workspaces — React, Express, Prisma, everything. It can take 1–3 minutes.

If you see **warnings** about deprecated packages or vulnerabilities, that is normal — the project will still work.

### Verify

```bash
ls node_modules | head
# Should print a long list of installed packages
```

---

## 7. Start the database

Make sure Docker Desktop is running (whale icon not animating).

From the project root:

```bash
docker compose up -d
```

This downloads and starts a PostgreSQL 16 container named `smartdesk-db` in the background. It takes ~30 seconds the first time (downloads the image), then ~5 seconds every other time.

### Verify

```bash
docker ps
# You should see a row with "smartdesk-db" and STATUS "Up ... (healthy)"
```

If STATUS shows "(unhealthy)" or "(starting)" for more than a minute, run:

```bash
docker logs smartdesk-db
```

---

## 8. Configure environment variables

Copy the template to a real `.env` file:

### macOS / Linux

```bash
cp server/.env.example server/.env
```

### Windows PowerShell

```powershell
Copy-Item server\.env.example server\.env
```

The default values in `server/.env` work for local development. You do not need to edit anything for local use.

**File contents (for reference — no edit needed):**

```
DATABASE_URL="postgresql://smartdesk:smartdesk@localhost:5432/smartdesk?schema=public"
JWT_SECRET="change-me-in-production"
PORT=4000
CLIENT_ORIGIN="http://localhost:5173"
```

---

## 9. Create the database schema

This creates the `User`, `Ticket`, `Comment`, and `TicketHistory` tables inside the Postgres container.

```bash
npm run db:migrate --workspace server
```

When prompted for a migration name (first run only), type:

```
init
```

and press Enter. You should see output ending with:

```
Your database is now in sync with your schema.
```

### Verify

```bash
docker exec -it smartdesk-db psql -U smartdesk -d smartdesk -c "\dt"
# You should see tables: User, Ticket, Comment, TicketHistory, _prisma_migrations
```

Press Ctrl+C to close the psql prompt if needed.

---

## 10. Seed demo data (optional)

This adds 1 admin user, 1 regular user, and 2 sample tickets so you can log in immediately.

```bash
npm run db:seed --workspace server
```

You should see: `Seeded admin and user, plus 2 tickets.`

**Demo credentials:**

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@smartdesk.local` | `admin1234` |
| User | `user@smartdesk.local` | `user1234` |

---

## 11. Run the app

From the project root:

```bash
npm run dev
```

This starts **both** the backend and frontend together. You should see output like:

```
[server] SmartDesk API listening on http://localhost:4000
[client] ➜  Local:   http://localhost:5173/
```

Open http://localhost:5173 in your browser.

To stop, press **Ctrl+C** in the terminal.

---

## 12. Log in and use the app

1. Browser is on http://localhost:5173
2. Click **Log in** (or go to http://localhost:5173/login)
3. Use one of the seeded accounts (step 10) — or register a fresh one
4. Try:
   - Create a new ticket (should get a category suggestion)
   - Open a ticket and add a comment
   - Change its status
   - Visit **Dashboard** for charts
   - Log in as admin to see the **Users** tab and assign tickets

**API docs:** http://localhost:4000/api/docs (Swagger UI)

---

## 13. Running tests

Tests use a **separate** database (`smartdesk_test`) so they do not touch your real data.

### One-time setup

**Make sure Docker is running and the DB container is up (`docker ps`).**

Create the test database inside the running Postgres container:

```bash
docker exec smartdesk-db createdb -U smartdesk smartdesk_test
```

Copy the test env file:

```bash
# macOS / Linux
cp server/.env.test.example server/.env.test

# Windows PowerShell
Copy-Item server\.env.test.example server\.env.test
```

### Run tests

```bash
npm run test --workspace server
```

The first run applies the schema to the test DB. You will see:

- `auth.test.ts` — register, login, duplicate email, bad password
- `tickets.test.ts` — create, list, permissions, history, resolution, search, comments
- `classifier.test.ts` — classifier accuracy + per-class precision/recall/F1 printed to console

---

## 14. Everyday commands cheat sheet

Run all of these from the project root (`naman-prod/`).

| Command | What it does |
| --- | --- |
| `docker compose up -d` | Start the Postgres container |
| `docker compose down` | Stop the Postgres container (data preserved) |
| `docker compose down -v` | Stop and **delete all data** |
| `npm run dev` | Run client + server in dev mode |
| `npm run build` | Build client and server for production |
| `npm run test --workspace server` | Run backend tests |
| `npm run db:migrate --workspace server` | Apply new migrations |
| `npm run db:seed --workspace server` | Reseed demo data |
| `npm run db:studio --workspace server` | Open Prisma Studio (DB GUI) at http://localhost:5555 |
| `npm run lint` | Lint both packages |
| `npm run format` | Format all files with Prettier |

---

## 15. Troubleshooting

### "docker: command not found"

Docker Desktop is installed but not running. Open it from your Applications/Start menu and wait for the whale icon to stop animating. Then retry.

### "Cannot connect to the Docker daemon"

Same cause — Docker Desktop is not running. Open it and wait.

### "Error: P1001: Can't reach database server at localhost:5432"

The Postgres container is not up. Run:

```bash
docker compose up -d
docker ps     # confirm smartdesk-db is "healthy"
```

If the container keeps restarting, check logs:

```bash
docker logs smartdesk-db
```

### "Port 5432 is already in use"

You have another Postgres running on your machine (installed outside Docker). Either stop it, or edit `docker-compose.yml` to use a different host port:

```yaml
ports:
  - "5433:5432"       # change 5432 to 5433 on the left
```

Then update `server/.env` to `localhost:5433` as well.

### "Port 4000 (or 5173) is already in use"

Something else is using it. Find and kill it:

**macOS / Linux:**
```bash
lsof -i :4000
kill <PID>
```

**Windows:**
```powershell
netstat -ano | findstr :4000
taskkill /PID <PID> /F
```

### Browser shows "This site can't be reached"

Dev servers are not running. Run `npm run dev` from the project root and leave the terminal open.

### Browser shows a blank page

Check the browser console (F12 → Console). The most common cause is that the API is not running, or CORS is misconfigured. Make sure both `[server]` and `[client]` lines appeared in `npm run dev`.

### "prisma: command not found" when running migrations

You skipped `npm install`, or dependencies didn't finish installing. Re-run:

```bash
npm install
npm run db:migrate --workspace server
```

### Tests fail with "Refusing to run DB tests"

You forgot to copy `server/.env.test.example` to `server/.env.test`, or `DATABASE_URL` in it doesn't include `smartdesk_test`.

### "relation does not exist" when running tests

You forgot to create the test database:

```bash
docker exec smartdesk-db createdb -U smartdesk smartdesk_test
```

### Want a completely fresh start

```bash
docker compose down -v           # nukes all DB data
docker compose up -d             # new empty DB
npm run db:migrate --workspace server
npm run db:seed --workspace server
```

---

## Where things live

```
naman-prod/
├── client/                      # React frontend (Vite)
│   ├── src/pages/               # Login, Register, Tickets, TicketDetail, NewTicket, Dashboard, AdminUsers
│   ├── src/api.ts               # fetch wrapper
│   └── src/auth.tsx             # auth context
├── server/                      # Express backend
│   ├── prisma/schema.prisma     # database schema
│   ├── prisma/seed.ts           # demo data
│   ├── src/routes/              # auth, tickets, users, analytics, classify
│   ├── src/middleware/          # JWT auth, error handler
│   ├── src/classify/            # rules-based category classifier
│   └── tests/                   # Vitest + Supertest
├── docker-compose.yml           # Postgres container config
├── render.yaml                  # one-click Render.com deploy
└── README.md                    # (this file)
```

---

## What's running where

| Service | URL | Started by |
| --- | --- | --- |
| Frontend (Vite dev server) | http://localhost:5173 | `npm run dev` |
| Backend API (Express) | http://localhost:4000 | `npm run dev` |
| API health check | http://localhost:4000/health | — |
| Swagger UI (API docs) | http://localhost:4000/api/docs | — |
| OpenAPI spec (JSON) | http://localhost:4000/api/openapi.json | — |
| PostgreSQL | localhost:5432 | `docker compose up -d` |
| Prisma Studio (DB GUI) | http://localhost:5555 | `npm run db:studio --workspace server` |

---

Done. If anything fails, check **section 15 (Troubleshooting)** first.
