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
