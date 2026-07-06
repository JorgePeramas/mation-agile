# Mation Agile

**Mation Agile** is an open-source project management tool for cross-functional
agile teams — a Taiga-inspired workspace for running Scrum and Kanban in one
place. Plan sprints, groom a backlog, run a drag-and-drop board, and track
issues, all backed by [Supabase](https://supabase.com/).

> Inspired by [Taiga](https://taiga.io/). Not affiliated with or endorsed by
> Taiga Agile LLC.

## Features

- 🗂️ **Projects** with auto-generated unique slugs and per-project membership
- 🧑‍🤝‍🧑 **Cross-functional teams** — members, roles and assignees
- 📋 **Kanban / Scrum board** with columns (New → Ready → In progress →
  Ready for test → Done), drag-and-drop **and** keyboard-accessible move buttons
- 📝 **User stories** with story points, status, assignee and descriptions
- 🏃 **Sprints & backlog** with per-sprint point/completion stats
- 🐞 **Issue tracker** (bugs, questions, enhancements) with priority & status
- 🔐 **Auth** via Supabase (email/password) with row-level security
- 🧪 **Demo mode** — runs fully in-memory with seed data when no credentials are
  configured, so you can try it instantly

## Tech stack

| Layer     | Choice                                  |
| --------- | --------------------------------------- |
| Frontend  | React 18 + TypeScript + Vite            |
| Routing   | React Router 6                          |
| Board DnD | dnd-kit                                 |
| Backend   | Supabase (PostgreSQL + Auth + RLS)      |
| Tests     | Vitest + Testing Library (jsdom)        |

The UI depends only on a `DataStore` interface (`src/data/store.ts`). Two
implementations satisfy it: `SupabaseStore` (production) and `MemoryStore`
(demo mode + tests). This keeps the React layer backend-agnostic and lets the
whole test suite run without a network.

## Getting started

```bash
npm install
npm run dev        # http://localhost:5173  (demo mode, no setup required)
```

### Connect Supabase (optional, for real persistence)

1. Create a project at [app.supabase.com](https://app.supabase.com).
2. In the SQL editor, run [`supabase/schema.sql`](supabase/schema.sql).
3. Copy `.env.example` to `.env` and fill in:

   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-public-key
   ```

4. Restart `npm run dev`. The "demo mode" badge disappears once credentials are
   detected.

## Scripts

| Command                    | Description                                  |
| -------------------------- | -------------------------------------------- |
| `npm run dev`              | Start the Vite dev server                    |
| `npm run build`            | Type-check and build for production          |
| `npm test`                 | Run the full test suite once                 |
| `npm run test:unit`        | Run domain (pure-logic) unit tests           |
| `npm run test:integration` | Run React/data integration tests            |
| `npm run test:coverage`    | Run tests with a coverage report             |
| `npm run typecheck`        | Type-check without emitting                  |

## Project structure

```
src/
  domain/      Pure business logic (board moves, points, sprints) — unit tested
  data/        DataStore interface + Supabase and in-memory implementations
  context/     React store/auth context
  components/  Board, backlog, issues, and shared UI
  pages/       Login, projects list, project workspace
  test/        Test helpers and integration tests
supabase/
  schema.sql   Postgres schema with row-level security
```

## License

[MIT](LICENSE)
