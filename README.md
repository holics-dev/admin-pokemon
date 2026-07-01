# admin

Painel administrativo do **Slab** — plataforma phygital de cartas Pokémon TCG.

Snapshot inicial derivado de um painel base — código próprio, sem laço com o upstream.

## Stack

- Vite 7 · React 19 · TypeScript strict
- Tailwind CSS 4 · shadcn/ui · base-ui · Solar/Lucide icons
- react-router 7 · react-hook-form + Zod 4
- @tanstack/react-query · Zustand
- Biome (lint/format)
- Orval (gera cliente HTTP a partir do `openapi.yaml` da API)

## Dev

```bash
# a partir da raiz do monorepo
bun run install:all
bun run dev:admin   # http://localhost:5173 (Vite default)
```

Aponta pra API local em `VITE_API_URL=http://localhost:3000` (ver `.env.example`).

## Scripts

- `bun run dev` — Vite dev server
- `bun run build` — `tsc -b` + `vite build`
- `bun run typecheck` — `tsc --noEmit`
- `bun run lint` — Biome check
- `bun run lint:fix` — Biome check + auto-fix
- `bun run orval` — regenera cliente HTTP a partir do `openapi.yaml`
