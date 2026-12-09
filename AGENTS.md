# Repository Guidelines

## Project Structure

This is an npm-workspaces monorepo. `client/` contains the React + Vite single-page app; its `src/` folders separate reusable UI, layouts, pages, routes, services, context, hooks, utilities, and assets. `server/` contains the Express API, split into config, controllers, middleware, models, routes, services, validators, and utilities. Keep browser code and API code in their respective workspaces.

## Setup and Development

- `npm install` installs workspace dependencies from the repository root.
- `npm run dev` starts the Vite client and Express server together.
- `npm run dev:client` and `npm run dev:server` start one workspace at a time.
- `npm run build` creates the production client bundle; `npm start` starts the API.

Copy `client/.env.example` to `client/.env` and `server/.env.example` to `server/.env` for local settings. Never commit secrets or real credentials.

## Code Style

Use ES modules and two spaces for indentation. Name React components and page files in PascalCase; use camelCase for functions, variables, hooks (`useSession`), and service modules. Keep UI primitives in `client/src/components/ui` and compose them into feature components. Use Tailwind utilities and the configured `@/` alias; validate external input with Zod on both client and server.

## Testing and Validation

No test framework is configured yet. When adding tests, colocate them with the relevant module or use a `tests/` directory, name files `*.test.js` or `*.test.jsx`, and document the test command in the relevant workspace package.

## Commits and Pull Requests

The repository currently has only its initial commit, so no established commit convention exists. Use concise imperative messages (for example, `Add event list page`). PRs should summarize behavior changes, note setup or environment changes, link the related assignment issue when applicable, and include screenshots for UI changes.

## Security and Authorization

Keep secrets in ignored `.env` files and update `.env.example` with placeholder names when configuration changes. Enforce organization ownership and role checks in server middleware or services for every protected data operation; never rely on client-side filtering for tenant isolation.
