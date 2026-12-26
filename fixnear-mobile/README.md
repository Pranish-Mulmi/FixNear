# FixNear Mobile (customers + providers, one PWA)

React 18 + Vite + react-router, plain CSS. Redesigned to the v3.1 mobile panels (cream background, white cards, amber buttons, 3-tab bottom nav).

## Run
- `npm install && npm run dev` (port 5173). Copy `.env.example` to `.env`.
- `VITE_API_URL` (default `http://localhost:5000/api`) points at the real API (`../docs/API.md`, incl. v3.1).
- **Mock mode (no backend):** `VITE_USE_MOCK=true npm run dev` (or build). `src/mockApi.js` implements every endpoint the app calls, stored in localStorage key `fixnear.mobile.mockdb`. Demo logins (password `password123`): `customer@example.com`, `techfix@example.com`, `quickpipe@example.com` (providers). Clear that key to reset the data.
- Build: `npm run build`; deploy `dist` as a static site with `/* -> /index.html`.

## Screens
Customer: Home dashboard, New request (describe + 8 categories), Diagnosis (AI result, change category), Choose provider, Schedule & Pay, Scan to pay (provider QR from `GET /requests/:id/payment-qr`, "Demo mode" badge, live Khalti/eSewa redirects still supported), Booking success, My requests, Request details (bill link, cancel, review), Profile (Payment methods, Bills, Notifications, Security, Log out).
Provider: Home (incoming with Decline/Accept), Requests, Request details (Accept needs the deposit; Mark completed), Profile/Earnings, Payment QR upload (`/providers/me/payment-qr`), Business profile, Bills, Notifications.
Shared: login/register (role toggle), pay-return, bills, notifications.

## Code layout (built to be cut into weekly zips)
- `src/pages/customer/*` and `src/routes/CustomerRoutes.jsx` (all customer routes + `CUSTOMER_TABS`).
- `src/pages/provider/*` and `src/routes/ProviderRoutes.jsx` (all provider routes + `PROVIDER_TABS`).
- Customer and provider code never import each other. Shared pieces live in `src/components/` (Bill, BillsPage, NotificationsPage, ProfileShell, PaymentQrCard, Timeline, AppShell, icons).
- `src/App.jsx` has one import line per role. To drop a role, delete its routes file, its `pages/<role>/` folder and that one import line; the `typeof` guards in `App.jsx` keep the app running, and that role's users land on a "Not available" screen.
