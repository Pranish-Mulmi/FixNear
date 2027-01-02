# FixNear
FixNear is a mobile-first platform where customers describe a problem and AI matches them with local service providers in Kathmandu.

# FixNear - Week 1: Admin web console (demo data)

Built from the Figma admin panels: Overview, Requests, Providers, Commission, Payments, sidebar with Admin Profile and sign-out.
Runs on demo data stored in localStorage; no backend yet.

Run: `cd fixnear-admin && npm install && npm run dev` -> http://localhost:5174/admin/login
Login: admin@fixnear.com / password123
Check: all five pages load, filters/search work, Approve/Flag on Providers updates the list.
Git: `git add . && git commit -m "week 1: admin console (demo data)" && git push`

# FixNear - Week 2: Provider mobile app

Adds the provider side of the mobile app (390px phone layout): Home, Requests, Request details (accept/decline/complete), Earnings & Profile, Payment QR upload (Khalti/eSewa/Fonepay/Google Pay).
Customer screens are not in this build yet; a customer login shows "Not available". Still demo data.

Run: `cd fixnear-mobile && npm install && npm run dev` -> http://localhost:5173 (open Chrome DevTools phone view)
Login tab "Provider": quickpipe@example.com or techfix@example.com / password123
Check: upload a QR image on Profile > Payment QR, accept a request, mark completed.

# FixNear - Week 3: Customer mobile app

Adds the customer side: Home, New request + AI diagnosis, Choose provider, Schedule & Pay (30% deposit), Scan-to-pay (provider's QR), Booking success, My requests, Request details, Profile, bills.
All three roles now work together on shared demo data in one browser (same localStorage per app).

Login: customer@example.com / password123
Journey to test: customer books quickpipe -> scans QR/pays -> provider accepts in a second browser profile -> complete -> bill.

# FixNear - Week 4: Backend core + linking all three apps

Express + MongoDB API: auth (JWT/bcrypt, roles), providers, requests with ticket numbers (FN-2100+), provider payment QR, escrow-style demo payments, bills, notifications, admin endpoints (overview, requests, providers, commission, payments). Apps now call the real API (VITE_USE_MOCK=false).
Payments run in simulated demo mode (ALLOW_SIMULATED_PAYMENTS=true). Classifier is the Naive Bayes model only.
Run the whole system:
1. Backend: `cd fixnear-backend && cp .env.example .env` (fill MONGODB_URI with YOUR Atlas or local URI, and a new JWT_SECRET; never commit .env), then `npm install && npm run seed && npm run dev` (seed ERASES the database it points at; use a dev database).
2. Admin: `cd fixnear-admin && cp .env.example .env && npm install && npm run dev` (port 5174)
3. Mobile: `cd fixnear-mobile && cp .env.example .env && npm install && npm run dev` (port 5173)
Check: log in as each role with the seed accounts (password123): admin@fixnear.com, customer@example.com, quickpipe@example.com.
