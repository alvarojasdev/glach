# Modules

Each business capability lives in its own folder here and is built and finished one at a time.

Planned order: `users` → `members` → `accounting` → `member-accounts` → `agenda` → `communications` → `library` → `reports`.

## Layers

```
page / server action / API route   <- transport: reads the request, maps the result
            |
         service                    <- business logic: permissions, validation, rules, audit
            |
          Prisma                    <- database
```

- **Services** (`services/`) are the only place with business rules. They receive an `Actor` and untrusted `input`, check permissions with the module `policy`, validate with `schemas`, and return a result (`{ ok: true, ... }` or `{ ok: false, errors }`) or throw `ForbiddenError`. They never read cookies or headers and cannot import `next` or `react` (enforced by ESLint).
- **Actions, pages and API routes** are thin adapters. A web form and a future `/api/v1/...` endpoint call the same service.
- **Sessions:** `shared/auth/session-store.ts` is transport-free; `shared/auth/session.ts` is the cookie adapter. A future API adds a bearer-token adapter next to it.

## Module layout

```
src/modules/<module-name>/
  components/   UI specific to the module
  actions/      server actions (thin web adapters)
  services/     business logic, no HTTP and no React
  schemas/      input validation (zod)
  policy.ts     who may do what in this module
  types.ts      public types
  index.ts      the ONLY file other modules may import from
```

## Rules

- A module imports from another module only through that module's `index.ts`.
- Shared code (db client, auth helpers, audit, config, UI primitives) goes in `src/shared`, never in a module.
- Pages and routes stay thin and call module services; they never call Prisma for business operations.
- Every lodge-scoped table carries `lodgeId`; queries must always filter by it unless the caller has global scope.
- Every state-changing service writes an audit entry with `recordAudit`.
- All names (folders, tables, columns, code, UI keys) are in English.
