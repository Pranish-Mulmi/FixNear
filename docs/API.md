# FixNear API contract (v3)

Base URL: `http://localhost:5000/api` (React reads `VITE_API_URL`). JSON everywhere.
Auth: `Authorization: Bearer <jwt>`. Errors: `{ "message": "..." }` with 4xx/5xx.
Money is **integer NPR**. Deposit = 30 % of `price`, commission = 5 % of `price`.
Categories: `plumbing, electrical, computer_repair, mobile_repair, vehicle_repair, cleaning, ac_repair, furniture_repair`.
Urgency: `Low | Medium | High`. Roles: `customer | provider | admin`.

## Auth
- `POST /auth/register` `{name,email,password,role:'customer'|'provider',businessName?,category?,phone?,ward?}` -> 201 `{token,user}`
- `POST /auth/login` `{email,password,expectedRole?}` -> `{token,user}`  (403 `{actualRole}` on wrong tab)
- `GET /auth/me` -> `{user}`
- `user = {id,name,email,role,providerId|null}`

## Public
- `GET /categories` -> `[{key,label}]`
- `GET /providers?category=&sort=rating` -> approved providers only: `[{_id,businessName,category,bio,priceLabel,priceHr,ratingAvg,reviewCount,phone,location:{area},verified}]`
- `GET /providers/:id`
- `PUT /providers/:id` (own provider) `{businessName?,bio?,priceHr?,priceLabel?,phone?}`
- `GET /providers/me/stats` (provider) -> `{pending,accepted,completed,earnings,awaitingFinalPayment,ratingAvg,reviewCount}`
- `POST /classify` `{description}` -> `{category,issue,urgency,source:'gemini'|'naive-bayes'}`

## Requests (service bookings)
Request object: `{_id,customerId,providerId,category,description,photoUrl,aiCategory,aiIssue,aiUrgency,status,scheduledDate,scheduledTime,address,notes,price,depositAmount,depositPaid,finalAmount,finalPaid,paymentGateway,commissionAmount,providerSettlement,escrowStatus,billId|null,reviewed:boolean,createdAt}`
`status`: `pending -> accepted -> completed` or `declined | cancelled`.
- `POST /requests` (customer) `{providerId,category,description,aiCategory?,aiIssue?,aiUrgency?,scheduledDate,scheduledTime,address,notes?,photoUrl?,price?}` -> 201 request (deposit unpaid)
- `GET /requests/mine` (customer; providerId populated: `businessName category ratingAvg reviewCount phone`)
- `GET /requests/incoming` (provider; customerId populated: `name email`)
- `GET /requests/:id` (customer owner, provider owner, admin)
- `PATCH /requests/:id/status` `{status}`
  - provider: pending->accepted (**only if depositPaid**) / declined; accepted->completed
  - customer: cancel while pending (deposit refunded -> escrow `refunded`)
- Flow: create -> customer pays deposit (30 %) -> provider accepts -> service -> provider marks completed -> customer pays remainder (`finalAmount = price - depositAmount`) -> **bill issued to both** -> customer may review.

## Payments (Khalti & eSewa are real REST integrations; Fonepay / Google Pay QR are simulated only)
- `GET /payments/config` -> `{simulated:boolean, gateways:[{key:'khalti'|'esewa'|'fonepay'|'googlepay',label,mode:'live'|'simulated'}]}`
- `POST /payments/initiate` (customer) `{requestId,kind:'deposit'|'final',gateway}` -> 201
  `{paymentId,amount,gateway,mode,redirect}` where `redirect` is
  `{method:'GET',url}` (Khalti) | `{method:'POST',url,fields:{...}}` (eSewa form, auto-submit) | `null` (simulated -> call `/simulate`).
- Gateways send the browser back to `${FRONTEND_URL}/pay/return?paymentId=<id>&...gateway params`.
- `POST /payments/:id/verify` (customer) `{pidx?,data?}` (Khalti `pidx` / eSewa base64 `data`; both optional for simulated) -> `{payment,request,bill|null}`
- `POST /payments/:id/simulate` (customer) -> `{payment,request,bill|null}`; 403 unless `ALLOW_SIMULATED_PAYMENTS=true`.
- `GET /payments/mine?requestId=` -> `[{_id,requestId,kind,amount,gateway,status:'initiated'|'completed'|'failed',mode,createdAt}]`

## Bills (digital bill for BOTH parties)
`bill = {_id,billNo:'FN-2026-000001',requestId,customer:{name,email},provider:{businessName,phone},category,description,address,serviceDate,lineItems:[{label,amount}],subtotal,depositPaid,finalPaid,commission,providerNet,gateways:[..],issuedAt}`
- `GET /bills/mine` (customer or provider: own only; admin: all)
- `GET /bills/:id`, `GET /bills/by-request/:requestId`

## Reviews
- `POST /reviews` (customer) `{requestId,rating:1-5,comment?}` only for completed + finally paid, once per request
- `GET /reviews?providerId=` -> `[{rating,comment,customerName,createdAt}]`

## Notifications (written by the background job queue)
- `GET /notifications` -> `{unread:number,items:[{_id,type,title,body,requestId,read,createdAt}]}`
- `PATCH /notifications/:id/read`, `POST /notifications/read-all`

## Uploads (ImageKit)
- `GET /uploads/auth` (any user) -> `{token,expire,signature,publicKey,urlEndpoint}`; 503 `{message}` if ImageKit env not set.
  Client uploads directly to `https://upload.imagekit.io/api/v1/files/upload` (multipart: file, fileName, publicKey, signature, expire, token) and sends the returned `url` as `photoUrl`.

## Admin (role admin)
- `GET /admin/overview` -> `{totalRequests,activeJobs,pendingVerification,activeProviders,commissionEarned,recent[]}`
- `GET /admin/providers?status=pending|approved|flagged`
- `PATCH /admin/providers/:id/verification` `{status,note?}`
- `GET /admin/requests?status=&category=&search=` (dispatch view)
- `GET /admin/commission` -> `{grossVolume,platformRevenue,providerSettlements,depositsHeld,ledger:[{id,provider,category,price,deposit,commission,providerSettlement,gateway,date}]}`
- `GET /admin/jobs` -> `{counts:{queued,done,failed},recent[]}` (queue health)

## Seed accounts (password `password123`)
`customer@example.com`, `techfix@example.com` (computer_repair), `himal@example.com`, `quickpipe@example.com`, `mobicare@example.com`, `coolfix@example.com`, `safedrive@example.com`, `admin@fixnear.com`.

---
# v3.1 additions (new design panels)

## Ticket numbers
Every request now has `ticketNo` (e.g. `FN-2214`, atomic counter, starts at 2100). Shown as `#FN-2214` in the UIs.

## Provider payment QR (provider uploads the QR customers scan)
`paymentQr = {wallet:'khalti'|'esewa'|'fonepay'|'googlepay', accountName, image (data URL png/jpeg, max ~600 KB), updatedAt}`
- `GET /providers/me/payment-qr` (provider) -> `{paymentQr|null}`
- `PUT /providers/me/payment-qr` (provider) `{wallet,accountName,image}` -> `{paymentQr}`; 400 on bad wallet / not a png/jpeg data URL / too large
- `DELETE /providers/me/payment-qr` (provider) -> `{ok:true}`
- Public provider objects carry only `hasPaymentQr:boolean` and `paymentQrWallet`, never the image.
- `GET /requests/:id/payment-qr` (the booking's customer) -> `{wallet,accountName,image}`; 404 if the provider has none. The customer app shows it on the "Scan to pay" screen.

## Admin (for the web console)
- `GET /admin/overview` also returns `weekly:[{day:'Mon',requested,completed}]` (last 7 days, oldest first)
- `GET /admin/commission` also returns `weekly:[{label:'Week 1',commission,payouts}]` (last 4 weeks, oldest first)
- `GET /admin/providers` items also carry `documents:[{label,fileName,size,status}]`, `appliedAt`, `location.area`
- `GET /admin/requests` items carry `ticketNo`, `customerId:{name}`, `providerId:{businessName}|null` (null = Unassigned), `address`, `category`, `status`, `price`
- NEW `GET /admin/payments?status=held|released|refunded&search=` ->
  `{summary:{depositsHeld,commissionEarned,providerPayouts}, items:[{id:'TXN-90482',ticketNo,customer,amount,kind:'deposit'|'final',gateway,status:'Held'|'Released'|'Refunded',date}]}`

### v3.1 implementation notes
- `PUT /providers/me/payment-qr` accepts bodies up to 1 MB (413 above that); images over 600 KB decoded -> 400.
- Weekly buckets use Nepal time (UTC+05:45). `commission.weekly[].payouts` = sum of `price - commission` of finally-paid requests.
- `/admin/payments` lists completed payments only; deposit status follows the request's escrow (held/released/refunded), final payments are `Released`; `status` filter is case-insensitive, 400 if unknown. `search` matches id, ticketNo, customer, gateway.
