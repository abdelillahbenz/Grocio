# Grocio

Grocio creates budget-aware meal plans and reusable shopping lists for Polish households. Set a budget, a number of days, a store, a household size, a dietary preference, and any ingredients to exclude — Grocio generates a meal plan, an aggregated shopping list with estimated prices, your remaining budget, and alternative plans at different price points.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 19, Vite, Tailwind CSS, TanStack Query, wouter (routing), Radix UI
- API: Express 5
- Validation: Zod, `drizzle-zod`
- API codegen: Orval (generates the typed client/hooks from the OpenAPI spec)
- Data: a JSON document catalog (`artifacts/api-server/src/data/recipes.json`) rather than a live database in this first version

## Running locally

This project is a **pnpm monorepo**. `npm` will not work — there's an intentional guard that blocks it.

### 1. Prerequisites
- Node.js 24 (`node -v` to check)
- pnpm: `npm install -g pnpm` (the only npm command you'll need)

### 2. Install dependencies
```
pnpm install
```
If it stops and says `Ignored build scripts: esbuild`, run:
```
pnpm approve-builds esbuild
pnpm install
```

### 3. Data storage
No database server needed for the first version. The product/recipe catalog lives in
`artifacts/api-server/src/data/recipes.json` — a plain JSON document store.
Edit that file directly to add or change products and recipes.

### 4. Run it
No `.env` files needed — ports are already set in the scripts.

In one terminal:
```
pnpm --filter @workspace/api-server run dev
```
In another terminal:
```
pnpm --filter @workspace/grocio run dev
```
Frontend: http://localhost:5173
API: http://localhost:8080

## Where the code lives
- `artifacts/grocio/src/App.tsx` — main UI (planner, shopping list, recipes, guide)
- `artifacts/grocio/src/index.css` — visual theme
- `artifacts/api-server/src/data/recipes.json` — the catalog (shops, preferences, recipes, ingredients, prices)
- `artifacts/api-server/src/routes/planner.ts` — reads `recipes.json` and runs the meal-plan selection / budget logic
- `lib/api-spec/openapi.yaml` — API contract (source of truth for the planner and catalog endpoints)

If you change `lib/api-spec/openapi.yaml`, regenerate the typed client with:
```
pnpm --filter @workspace/api-spec run codegen
```

## Architecture notes

- The first version intentionally uses an embedded sample catalog with estimated prices instead of live retailer feeds.
- The planner groups repeated ingredients into one shopping-list row so ingredient reuse is visible and totals stay understandable.
- The latest generated plan is stored in the browser (`localStorage`) so the shopping-list and recipe views stay useful after navigation or a page reload.

## Useful scripts

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
