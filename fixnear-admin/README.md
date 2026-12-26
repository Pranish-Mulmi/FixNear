# FixNear Admin (web)
Desktop admin console, React 18 + Vite + react-router, plain CSS. Dev: `npm i && npm run dev` (port 5174), sign in at `/admin/login`.
Pages: Overview, Requests, Providers (verification), Commission, Payments.

Env (see `.env.example`): `VITE_API_URL` (API base incl. `/api`), `VITE_USE_MOCK` (default `false`).
Demo mode with no backend: `VITE_USE_MOCK=true npm run dev` (or build). Data is in `src/mockApi.js`, persisted in localStorage key `fixnear.admin.mockdb` (clear it to reset). Demo admin: admin@fixnear.com / password123.

Deploy: Render static site, build `npm ci && npm run build`, publish `dist`, rewrite `/* -> /index.html`.
