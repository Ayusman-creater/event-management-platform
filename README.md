# Event Management & Registration Platform

A three-day hiring assignment building a responsive event management SaaS with separate React and Express workspaces. The planned stack uses Vite, Tailwind CSS, shadcn/ui, React Router, Axios, React Hook Form, Zod, Node.js, Express, MongoDB Atlas/Mongoose, JWT, and bcrypt.

## Getting Started

Requirements: Node.js 20+ and npm 10+.

```sh
npm install
```

Copy `client/.env.example` to `client/.env` and `server/.env.example` to `server/.env`, then set local values. Start both development servers with:

```sh
npm run dev
```

The Vite client runs at `http://localhost:5173`; the API health check is at `http://localhost:5000/api/health`. Run `npm run build` for a client production build and `npm start` to start the server.

## Workspaces

- `client/` — React SPA, shared UI, routes, and API client.
- `server/` — Express API and modular backend layers.

Organization-scoped access must be authorized on the server. Do not commit credentials; local environment files are ignored by Git. See [AGENTS.md](./AGENTS.md) for repository contribution guidance.
