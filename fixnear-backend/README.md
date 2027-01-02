# FixNear API

Express + Mongoose backend for FixNear (customer, provider and admin roles).
The binding contract is [`../docs/API.md`](../docs/API.md).

## Setup

```bash
npm install
cp .env.example .env     # fill in MONGODB_URI and JWT_SECRET at minimum
npm run seed             # demo accounts, requests at every payment stage, bills, notifications
npm run dev              # http://localhost:5000  (npm start in production)
```

Seed accounts (password `password123`): `customer@example.com`, `techfix@example.com`,
`himal@example.com`, `quickpipe@example.com`, `mobicare@example.com`, `coolfix@example.com`,
`safedrive@example.com`, `admin@fixnear.com`.

## Environment variables

| Variable | Purpose |
|---|---|
| `PORT`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN` | Core server settings |
| `CORS_ORIGIN` | Comma-separated allowed origins (blank = any, dev only) |
| `FRONTEND_URL` | Gateways return the browser to `${FRONTEND_URL}/pay/return` |
| `GEMINI_API_KEY` | Primary classifier; blank/invalid -> Naive Bayes fallback |
| `KHALTI_SECRET_KEY`, `KHALTI_BASE_URL` | Khalti ePayment v2 (live only when the key is set) |
| `ESEWA_SECRET_KEY`, `ESEWA_PRODUCT_CODE`, `ESEWA_FORM_URL` | eSewa ePay v2 (live only when the key is set) |
| `IMAGEKIT_PUBLIC_KEY`, `IMAGEKIT_PRIVATE_KEY`, `IMAGEKIT_URL_ENDPOINT` | Direct image uploads (`/api/uploads/auth` -> 503 if unset) |
| `ALLOW_SIMULATED_PAYMENTS` | `true` enables `/payments/:id/simulate` (demo/dev only) |
| `DEPOSIT_HOLD_MINUTES` | Unpaid-deposit bookings auto-cancel after this (default 30) |
| `APP_TZ_OFFSET_MIN` | Minutes east of UTC used for admin weekly buckets (default 345 = Nepal) |
| `JOB_POLL_MS` | Job worker poll interval (default 3000) |
| `RATE_LIMIT_AUTH_MAX`, `RATE_LIMIT_CLASSIFY_MAX` | Optional limiter overrides (50 / 15 min, 30 / min) |

## v3.1 additions (see `../docs/API.md`)

- **Ticket numbers**: `ServiceRequest.ticketNo` (`FN-2100`, `FN-2101`, ...) from an atomic `Counter`; also on bills. `server.js` runs
  `services/tickets.js#backfillTickets()` at boot to migrate older requests/bills (idempotent); `seed.js` assigns them naturally.
- **Provider payment QR**: `GET/PUT/DELETE /providers/me/payment-qr` (provider only). The image (png/jpeg data URL, <= 600 KB decoded)
  is `select:false` and stripped by `Provider.toJSON`, so public and admin provider payloads only carry `hasPaymentQr` + `paymentQrWallet`.
  Only the owner and the booking's customer (`GET /requests/:id/payment-qr`) ever receive the image. This one route accepts a 1 MB JSON body
  (bigger bodies -> 413); the global limit stays 100 KB.
- **Admin**: `weekly` on `/admin/overview` (7 days) and `/admin/commission` (4 weeks, `payouts` = price - commission of finally-paid jobs),
  `documents`/`appliedAt` on `/admin/providers`, ticket/customer/provider on `/admin/requests`, new `/admin/payments?status=&search=`
  (display ids `TXN-9xxxx` derived from the payment id). Day buckets use Nepal time (UTC+05:45); override with `APP_TZ_OFFSET_MIN`.
- **Seed**: 12 requests (FN-2100..2111) in every state, Held/Released/Refunded payments, 4 pending + 2 flagged providers with documents,
  and a generated placeholder QR for `quickpipe@example.com` (not a scannable code).

## Scripts

`npm start`, `npm run dev`, `npm run seed`, `npm test`, `npm run evaluate` (Naive Bayes accuracy report).

## Tests

Jest + Supertest, run in band against a real MongoDB-compatible server:
`MONGODB_URI_TEST` (default `mongodb://127.0.0.1:27018/fixnear_test`). The test setup sets its own env
and never reads `.env`. Khalti and Gemini calls are mocked via `global.fetch`. No transactions or exotic
aggregation are used, so the suite also runs on FerretDB.

## Payment flow

1. Customer books (`POST /requests`) -> deposit unpaid; an `expire-unpaid-deposit` job is queued.
2. `POST /payments/initiate {requestId, kind:'deposit', gateway}`. The server computes the amount (30 % of price).
3. Live gateways return a `redirect` (Khalti GET url / eSewa signed POST form); the browser comes back to
   `/pay/return?paymentId=...`; the client calls `POST /payments/:id/verify` with Khalti `pidx` or eSewa `data`.
   The server verifies with the gateway (Khalti lookup; eSewa HMAC signature) and checks the amount. Verify is idempotent.
4. Deposit paid -> escrow `held`, provider can accept. After completion the customer pays the remainder
   (`kind:'final'`) -> escrow `released`, a bill (`FN-YYYY-######`) is issued to both parties, and the customer may review.
5. Background jobs (persisted in MongoDB) write notifications, send appointment reminders and expire unpaid deposits.

## Gateway honesty notes

- **Khalti** and **eSewa** are real REST integrations (sandbox by default). With no secret key configured they
  fall back to *simulated* mode and are reported as such by `GET /payments/config`.
- **Fonepay QR** and **Google Pay QR** have no public merchant API available to this project: they are
  *always simulated* and only completable via `/simulate` when `ALLOW_SIMULATED_PAYMENTS=true`. Never enable that in production.
- "Refunds" (cancel/decline with paid deposit) only change the escrow state to `refunded`; no gateway refund API is called.
- eSewa appends `?data=...` to `success_url`; since that URL already has a query string the frontend must
  read `data` from the part after the trailing `?data=`.
- Rate limiting is in-memory (per instance).

## AI classification: two layers, not one

`POST /api/classify` tries the **Gemini API first**. If that call fails for
*any* reason — no API key, an invalid key, a network problem, a timeout, or
Gemini returning something unparseable — it automatically falls back to a
**self-trained Naive Bayes classifier** (`ml/naiveBayes.js`), trained at
server startup from `ml/training-data.js`. The response always has the same
shape, plus a `source` field telling you which layer actually answered:

```json
{ "category": "plumbing", "issue": "Pipe / fitting leak", "urgency": "High", "source": "naive-bayes" }
```

With no `GEMINI_API_KEY` set, `/api/classify` still returns a real
classification from the trained model, and logs
`Gemini classification failed, falling back to self-trained model: ...` to
the console — this is the "AI classifier fallback" row in the proposal's
evaluation table, and it's worth demoing live in a viva: show the same
request working with and without a valid key.
