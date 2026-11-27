# SmartDesk — Project Overview

A summary of what has been built for the **SmartDesk — Intelligent Support Ticket and Workflow Management System** minor project.

---

## 1. Project at a glance

| Attribute | Value |
| --- | --- |
| Project name | SmartDesk |
| Submitted by | Naman — 230160203056 |
| Course | EGR4501 — Minor Project |
| Guide | Prakhar Mishra |
| Repository layout | Monorepo (npm workspaces) |
| Frontend | React 18 + TypeScript + Vite + React Router + Recharts |
| Backend | Node.js 20 + Express + TypeScript + Prisma ORM |
| Database | PostgreSQL 16 (Dockerized for local dev) |
| Auth | JWT (HS256) + bcryptjs password hashing |
| Testing | Vitest + Supertest (integration) |
| API docs | OpenAPI 3.0 served via Swagger UI |
| Deployment | Render blueprint + Dockerfiles for client and server |

---

## 2. Architecture

A three-layer architecture as described in the synopsis §7:

```
┌───────────────────────┐        ┌──────────────────────┐        ┌────────────────┐
│  React + TypeScript   │  HTTP  │   Express REST API   │  SQL   │  PostgreSQL    │
│  (Vite, Router,       │ ─────► │   (TypeScript,       │ ─────► │  via Prisma    │
│   Recharts)           │        │    Prisma, Zod)      │        │                │
└───────────────────────┘        └──────────────────────┘        └────────────────┘
      :5173                              :4000                         :5432
```

- **Client** renders pages and sends authenticated HTTPS requests to `/api/*`.
- **Server** validates every payload with Zod, authenticates with JWT, enforces role and ownership rules, executes workflow logic, and talks to Postgres via Prisma.
- **Database** persists users, tickets, comments, and audit history with foreign-key integrity and indexed query columns.

---

## 3. Features delivered

### 3.1 Objectives from synopsis §3

| Objective | Status | Where |
| --- | --- | --- |
| Responsive web app for ticket create / track / assign / resolve | Done | `client/src/pages/*` |
| Secure authentication and role-based authorization | Done | `server/src/routes/auth.ts`, `middleware/auth.ts` |
| Comments and timestamped audit trail | Done | `Comment`, `TicketHistory` models + ticket detail UI |
| Searchable, filterable ticket lists + dashboard metrics | Done | `pages/Tickets.tsx`, `pages/Dashboard.tsx` |
| Modular architecture, tests, API docs, version control, deployment | Done | tests/, OpenAPI, git, Dockerfiles, `render.yaml` |
| Optional category suggestion | Done (baseline) | `server/src/classify/classifier.ts` + evaluation test |

### 3.2 Functional modules (synopsis §6.1)

- **Authentication module** — registration, login, bcrypt password hashing, JWT tokens, protected routes, token refresh via login.
- **Ticket module** — create, view, edit (title/description/status/priority/category/dueAt/assignee), status + priority enums, search (title/description), filter by status/priority/assignee, pagination.
- **Comments & history module** — threaded comments on each ticket; history auto-recorded whenever status, priority, assignee, or category changes (field, old value, new value, user, timestamp).
- **Administration module** — ADMIN role gates: priority changes, assignee changes, user list, role promotion/demotion (Users page at `/admin/users`).
- **Analytics module** — counts by status, counts by priority, overdue total, open workload by assignee, average resolution time in hours.
- **Optional classifier** — rules-based keyword classifier at `POST /api/classify`; suggestion surfaced inline on the New Ticket form; evaluation test reports accuracy, per-class precision/recall/F1, macro F1.

### 3.3 Non-functional requirements (synopsis §6.2)

| Requirement | Approach taken |
| --- | --- |
| Usability | Clean card layout, status/priority badges, empty states on ticket list, inline error messages |
| Efficiency | Prisma `@@index` on `Ticket.status`, `assigneeId`, `creatorId`; pagination on list endpoint (page, pageSize) |
| Accuracy | Zod validation on every request body; analytics computed from stored records with explicit rules |
| Reliability | FK constraints, cascading deletes on comments/history, Zod + global error handler, DB-backed integration tests |
| Maintainability | TypeScript end-to-end, modular routes/middleware/utils, Prisma migrations, ESLint + Prettier, OpenAPI contract |
| Security | bcrypt password hashing, JWT with 7-day expiry, Zod input validation, server-side authorization checks on every mutation, secrets via `.env` (not committed), CORS restricted to configured origin |

---

## 4. Data model

```
User ──┬── creates ──► Ticket ──► Comment ──► (author: User)
       └── assigned ─► Ticket ──► TicketHistory ──► (user: User)
```

### Tables

| Table | Key fields |
| --- | --- |
| `User` | id, email (unique), name, passwordHash, role (USER/ADMIN), createdAt |
| `Ticket` | id, title, description, status (OPEN/IN_PROGRESS/RESOLVED/CLOSED), priority (LOW/MEDIUM/HIGH/URGENT), category, dueAt, createdAt, updatedAt, resolvedAt, creatorId, assigneeId |
| `Comment` | id, body, createdAt, ticketId, authorId |
| `TicketHistory` | id, field, oldValue, newValue, createdAt, ticketId, userId |

Enums: `Role`, `TicketStatus`, `TicketPriority`.

Full schema: `server/prisma/schema.prisma`.

---

## 5. REST API

Base URL: `http://localhost:4000`. Interactive docs at `http://localhost:4000/api/docs`.

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/health` | public | liveness probe |
| POST | `/api/auth/register` | public | create user, returns JWT |
| POST | `/api/auth/login` | public | returns JWT |
| GET | `/api/users/me` | user | current user profile |
| GET | `/api/users` | user | list users (used for assignee picker) |
| PATCH | `/api/users/:id/role` | admin | promote / demote |
| GET | `/api/tickets` | user | list with `status`, `priority`, `assigneeId`, `q`, `page`, `pageSize` |
| POST | `/api/tickets` | user | create ticket |
| GET | `/api/tickets/:id` | owner/assignee/admin | ticket with comments + history |
| PATCH | `/api/tickets/:id` | owner (limited) / admin | edit; auto-logs history |
| POST | `/api/tickets/:id/comments` | owner/assignee/admin | add comment |
| GET | `/api/analytics/summary` | user (scoped) / admin (all) | dashboard metrics |
| POST | `/api/classify` | user | rules-based category suggestion |
| GET | `/api/docs` | public | Swagger UI |
| GET | `/api/openapi.json` | public | raw OpenAPI 3 spec |

Role rules enforced server-side in `server/src/routes/tickets.ts` and `routes/users.ts`.

---

## 6. Frontend pages

| Route | Page | Access |
| --- | --- | --- |
| `/login` | Email + password login form | public |
| `/register` | Create a new account | public |
| `/tickets` | Searchable + filterable ticket list, paginated | authenticated |
| `/tickets/new` | Create ticket form with category suggestion | authenticated |
| `/tickets/:id` | Ticket detail: edit controls, comments thread, history timeline | owner / assignee / admin |
| `/dashboard` | Pie (status), bar (priority), overdue + avg resolution-time tiles | authenticated |
| `/admin/users` | User table with role toggle | admin only |

All protected routes use a `<RequireAuth>` (or `<RequireAdmin>`) guard component.

---

## 7. Classifier (optional extension)

A rules-based baseline (synopsis §5 called this out explicitly):

- 8 built-in categories: **Account, Network, Hardware, Software, Storage, Email, Access, Billing**.
- Each category has a keyword list; the classifier scores a ticket's text (title + description) by keyword matches and returns the top category with confidence.
- Endpoint: `POST /api/classify` with `{ text }`.
- Called by the **New Ticket** form on blur of the description field; suggestion shown as a clickable chip.

### Evaluation

`server/tests/classifier.test.ts` runs the classifier against 16 hand-labeled examples and prints metrics:

```
Accuracy: 93.8%
Macro F1: 0.958
  Account    P=1.00 R=1.00 F1=1.00
  Network    P=1.00 R=1.00 F1=1.00
  Hardware   P=1.00 R=1.00 F1=1.00
  Software   P=1.00 R=0.50 F1=0.67
  Storage    P=1.00 R=1.00 F1=1.00
  Email      P=1.00 R=1.00 F1=1.00
  Access     P=1.00 R=1.00 F1=1.00
  Billing    P=1.00 R=1.00 F1=1.00
```

(Treated as a baseline, not a production-quality model — per the synopsis.)

---

## 8. Testing

Framework: **Vitest** + **Supertest**. Config: `server/vitest.config.ts`.

| File | Tests | Requires DB? |
| --- | --- | --- |
| `tests/auth.test.ts` | Register / login / duplicate email / bad password / unauthorized access | Yes |
| `tests/tickets.test.ts` | Create, list, RBAC on priority & assignee, history logged, resolvedAt set, cross-user visibility, text search, comments | Yes |
| `tests/classifier.test.ts` | Accuracy, macro F1, per-class P/R/F1 on labeled fixtures | No |

DB-backed tests use a separate `smartdesk_test` database; the `useDatabase()` helper (`tests/db-helper.ts`) runs migrations and truncates all tables before each test.

---

## 9. Deployment

Three deployable artifacts and one blueprint:

| Artifact | Purpose |
| --- | --- |
| `server/Dockerfile` | Multi-stage Node 20 image; runs `prisma migrate deploy` then `node dist/index.js` |
| `client/Dockerfile` + `client/nginx.conf` | Static bundle served by nginx; SPA fallback to `index.html` |
| `docker-compose.yml` | Local Postgres for development |
| `render.yaml` | One-click Render.com Blueprint: managed Postgres + API Docker service + static site, with env vars auto-wired |

The API server supports `CLIENT_ORIGIN` for CORS and `VITE_API_BASE` on the client lets you point it at any API host (defaults to `/api` so it works through Vite's dev proxy out of the box).

---

## 10. Engineering practices applied

- **TypeScript** on both tiers for type safety.
- **Prisma** migrations in `server/prisma/migrations/` for schema change tracking.
- **Zod** validators co-located with each route for request/response safety.
- **ESLint** + **Prettier** configured for client and server.
- **Workspaces** so `npm install` from root installs everything, and `npm run dev` starts both services.
- **OpenAPI 3** spec is the single source of truth for the API contract.
- **Environment variables** kept out of source control (`.env` ignored; `.env.example` and `.env.test.example` are templates).
- **Git** initialized with a sane `.gitignore`.
- **Automated tests** cover both HTTP integration paths and the standalone classifier module.

---

## 11. Mapped to synopsis Gantt chart

| Activity (synopsis §8) | Status |
| --- | --- |
| Requirements and design | Covered by this document and `server/prisma/schema.prisma` |
| Database and backend | Prisma schema + Express + routes + middleware |
| Frontend and integration | React + Vite + 7 pages wired to the API |
| Workflow and analytics | Status transitions, history logging, dashboard endpoint and charts |
| Testing and security review | Integration tests, Zod validation, RBAC enforcement, JWT, bcrypt |
| Deployment and documentation | Dockerfiles, `render.yaml`, Swagger UI, README.md, OVERVIEW.md |
| Optional classification | Rules-based classifier + evaluation metrics |

Every row in the synopsis Gantt has at least one concrete deliverable in the repo.

---

## 12. Repository layout

```
naman-prod/
├── client/                        React + Vite frontend
│   ├── src/
│   │   ├── pages/                 Login, Register, Tickets, TicketDetail, NewTicket, Dashboard, AdminUsers
│   │   ├── api.ts                 fetch wrapper (token injection, error normalization)
│   │   ├── auth.tsx               React auth context
│   │   ├── App.tsx                routes + navbar + guards
│   │   ├── main.tsx               entry point
│   │   ├── styles.css             design system (badges, cards, tables)
│   │   └── vite-env.d.ts          env var types
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── vite.config.ts
│   ├── index.html
│   └── package.json
├── server/                        Express + Prisma backend
│   ├── src/
│   │   ├── routes/                auth, tickets, users, analytics, classify
│   │   ├── middleware/            auth (JWT), error handler
│   │   ├── classify/              rules-based classifier
│   │   ├── utils/                 password (bcrypt), jwt
│   │   ├── openapi.ts             OpenAPI 3 spec
│   │   ├── env.ts                 env var loader with required() checks
│   │   ├── db.ts                  Prisma client
│   │   ├── app.ts                 Express app factory
│   │   └── index.ts               HTTP server entry
│   ├── prisma/
│   │   ├── schema.prisma          data model
│   │   └── seed.ts                demo data
│   ├── tests/
│   │   ├── auth.test.ts
│   │   ├── tickets.test.ts
│   │   ├── classifier.test.ts
│   │   ├── db-helper.ts           truncation + migration before each test
│   │   └── setup.ts               loads .env.test
│   ├── Dockerfile
│   ├── vitest.config.ts
│   ├── tsconfig.json              build config
│   ├── tsconfig.test.json         typecheck config (includes tests)
│   └── package.json
├── docker-compose.yml             local Postgres
├── render.yaml                    Render blueprint
├── package.json                   root workspace + shared scripts
├── .prettierrc.json
├── .gitignore
├── README.md                      full setup guide (from zero)
└── OVERVIEW.md                    this file
```

---

## 13. Expected outcome (synopsis §9 recap)

The project delivers all the items listed in §9:

- **Deployed, responsive ticket-management application** — `render.yaml` + Dockerfiles ready to ship; UI is responsive.
- **Secure user roles** — USER + ADMIN enforced server-side.
- **Traceable ticket lifecycle** — history log recorded automatically for status/priority/assignee/category changes.
- **Searchable records** — text search + status + priority + assignee filters + pagination.
- **Operational dashboards** — status pie, priority bar, overdue, avg resolution time.
- **Automated tests** — auth, tickets, classifier.
- **API documentation** — OpenAPI 3 + Swagger UI.
- **Clear setup guide** — `README.md`.
- **Optional classification module** — rules-based baseline with evaluation metrics.

---

## 14. How to run it

See **README.md** for a complete, from-zero installation and setup guide. Short version once the DB is up:

```bash
npm install
cp server/.env.example server/.env
docker compose up -d
npm run db:migrate --workspace server
npm run db:seed --workspace server
npm run dev
```

Then open http://localhost:5173 and log in with `admin@smartdesk.local` / `admin1234`.
