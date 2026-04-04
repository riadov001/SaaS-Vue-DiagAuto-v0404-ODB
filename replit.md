# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   └── api-server/         # Express API server
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts (single workspace package)
│   └── src/                # Individual .ts scripts, run via `pnpm --filter @workspace/scripts run <script>`
├── pnpm-workspace.yaml     # pnpm workspace (artifacts/*, lib/*, lib/integrations/*, scripts)
├── tsconfig.base.json      # Shared TS options (composite, bundler resolution, es2022)
├── tsconfig.json           # Root TS project references
└── package.json            # Root package with hoisted devDeps
```

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references. This means:

- **Always typecheck from the root** — run `pnpm run typecheck` (which runs `tsc --build --emitDeclarationOnly`). This builds the full dependency graph so that cross-package imports resolve correctly. Running `tsc` inside a single package will fail if its dependencies haven't been built yet.
- **`emitDeclarationOnly`** — we only emit `.d.ts` files during typecheck; actual JS bundling is handled by esbuild/tsx/vite...etc, not `tsc`.
- **Project references** — when package A depends on package B, A's `tsconfig.json` must list B in its `references` array. `tsc --build` uses this to determine build order and skip up-to-date packages.

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages that define it
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references

## DiagAuto Platform

DiagAuto is a French automotive OBD diagnostic appointment platform (PWA/web app). Key features:

- **Public**: Home page, 4-step booking wizard (vehicle → address → contact → summary), price calculation (€29 base + €0.50/km over 20km via OpenStreetMap Nominatim), Stripe Checkout, email confirmation via Resend
- **Auth**: Session-based (express-session + SESSION_SECRET). Roles: superadmin, admin, technician, customer
- **Admin/Superadmin**: Dashboard (stats), Appointments list with inline status/technician update, Appointment detail with OBD AI analysis, Users CRUD, Invoices with PDF print, OBD device config
- **Technician**: Route page (Leaflet map + appointment list for selected date, appointment status updates), Intervention sheet with AI OBD analysis
- **Customer**: My appointments list
- **AI**: GPT model via Replit AI proxy (AI_INTEGRATIONS_OPENAI_BASE_URL), French diagnostic analysis from OBD codes
- **Payments**: Stripe Checkout one-time payment, webhook updates appointment status to "paid", auto-creates invoice, sends confirmation email
- **Email**: Resend connector for booking confirmation emails

### UX Enhancements
- **Car make/model autocomplete**: `src/lib/car-data.ts` — 35+ brands, models auto-filter by selected make (`CarCombobox` component)
- **Address autocomplete**: `src/components/AddressAutocomplete.tsx` — OpenStreetMap Nominatim with debounced suggestions, French addresses
- **Technician route map**: OSRM routing draws polyline between appointments, shows distance/duration, links to Google Maps for live traffic

### Stripe Configuration
Stripe requires one of:
1. Replit Stripe connector (connect via integrations panel)
2. Direct env vars: `STRIPE_SECRET_KEY` (sk_test_... or sk_live_...) and `STRIPE_PUBLISHABLE_KEY`
Stripe initialization error at startup is non-fatal; server runs fine, payments will fail until configured.

### Seeds (dev)
- superadmin: admin@diagauto.fr / Admin123! (role: superadmin)
- technician: tech@diagauto.fr / Tech123! (role: technician)
- 1 OBD config (Paris base: lat 48.8566, lng 2.3522)

### Visual Identity
- Dark mode default with light mode toggle (ThemeProvider + useTheme hook)
- Futuristic SaaS design: glassmorphism cards, red-to-gold gradient buttons, glow effects
- Primary red: #CE1126, Secondary gold: #F5A623
- Dark sidebar: #0a0a0a, Background dark: hsl(0 0% 4%)
- Exo 2 font, JetBrains Mono for code
- CSS utilities: .glass, .btn-gradient, .text-gradient, .glow-red, .glow-gold
- All UI in French, no emojis
- Fully mobile responsive with hamburger menu

## Packages

### `artifacts/diagauto` (`@workspace/diagauto`)

React + Vite + Tailwind frontend for DiagAuto.

- Entry: `src/main.tsx` → `src/App.tsx`
- Auth: `src/lib/auth.tsx` (AuthContext, useAuth hook)
- API: `src/lib/api.ts` (apiRequest helper, api.get/post/put/delete)
- Utils: `src/lib/utils.ts` (cn, formatPrice, formatDate, getStatusLabel/Color)
- Pages: `src/pages/` — organized by role (admin/, technician/, customer/)
- Layout: `src/components/layout/AppLayout.tsx` — navy sidebar, role-based nav

### `artifacts/api-server` (`@workspace/api-server`)

Express 5 API server. Routes live in `src/routes/` and use `@workspace/api-zod` for request and response validation and `@workspace/db` for persistence.

- Entry: `src/index.ts` — reads `PORT`, starts Express
- App setup: `src/app.ts` — mounts CORS, JSON/urlencoded parsing, routes at `/api`
- Routes: `src/routes/index.ts` mounts sub-routers; `src/routes/health.ts` exposes `GET /health` (full path: `/api/health`)
- Depends on: `@workspace/db`, `@workspace/api-zod`
- `pnpm --filter @workspace/api-server run dev` — run the dev server
- `pnpm --filter @workspace/api-server run build` — production esbuild bundle (`dist/index.cjs`)
- Build bundles an allowlist of deps (express, cors, pg, drizzle-orm, zod, etc.) and externalizes the rest

### `lib/db` (`@workspace/db`)

Database layer using Drizzle ORM with PostgreSQL. Exports a Drizzle client instance and schema models.

- `src/index.ts` — creates a `Pool` + Drizzle instance, exports schema
- `src/schema/index.ts` — barrel re-export of all models
- `src/schema/<modelname>.ts` — table definitions with `drizzle-zod` insert schemas (no models definitions exist right now)
- `drizzle.config.ts` — Drizzle Kit config (requires `DATABASE_URL`, automatically provided by Replit)
- Exports: `.` (pool, db, schema), `./schema` (schema only)

Production migrations are handled by Replit when publishing. In development, we just use `pnpm --filter @workspace/db run push`, and we fallback to `pnpm --filter @workspace/db run push-force`.

### `lib/api-spec` (`@workspace/api-spec`)

Owns the OpenAPI 3.1 spec (`openapi.yaml`) and the Orval config (`orval.config.ts`). Running codegen produces output into two sibling packages:

1. `lib/api-client-react/src/generated/` — React Query hooks + fetch client
2. `lib/api-zod/src/generated/` — Zod schemas

Run codegen: `pnpm --filter @workspace/api-spec run codegen`

### `lib/api-zod` (`@workspace/api-zod`)

Generated Zod schemas from the OpenAPI spec (e.g. `HealthCheckResponse`). Used by `api-server` for response validation.

### `lib/api-client-react` (`@workspace/api-client-react`)

Generated React Query hooks and fetch client from the OpenAPI spec (e.g. `useHealthCheck`, `healthCheck`).

### `scripts` (`@workspace/scripts`)

Utility scripts package. Each script is a `.ts` file in `src/` with a corresponding npm script in `package.json`. Run scripts via `pnpm --filter @workspace/scripts run <script>`. Scripts can import any workspace package (e.g., `@workspace/db`) by adding it as a dependency in `scripts/package.json`.
