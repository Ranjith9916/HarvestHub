# HarvestHub Testing & Debugging Report

This document covers the automated test setup, verified end-to-end API and database test results, bugs identified and resolved during debugging, and known platform limitations for **HarvestHub**.

---

## 1. Test Setup & Execution

### Stack & Isolation
- **Test Runner**: `jest` (`^29.7.0`) configured via [jest.config.js](../backend/jest.config.js) (`testEnvironment: 'node'`, sequential `--runInBand`).
- **HTTP Assertions**: `supertest` (`^7.0.0`) exercising the Express app exported from [app.js](../backend/src/app.js) directly without port conflicts.
- **Database Isolation**: `mongodb-memory-server` (`^10.1.4`) managed in [setup.js](../backend/tests/setup.js) spins up an isolated in-memory MongoDB instance (`mongod-x64-win32-7.0.24`), clears all collections in `afterEach`, and disconnects cleanly in `afterAll`.

### Running Tests & Frontend Build Verification
```bash
# Run full backend + database integration suite (from workspace root or backend/)
npm test
# or
npm --prefix backend test

# Verify frontend production bundle (JSX syntax, imports, Vite build)
npm --prefix frontend run build
```

**Latest Verified Run Results**:
- `npm --prefix backend test`: **`Test Suites: 1 passed, 1 total`**, **`Tests: 14 passed, 14 total`** (`18.016 s`).
- `npm --prefix frontend run build`: exited `0`, **`2220` modules transformed** cleanly (`7.58s`).

---

## 2. Verified Test Matrix ([api.test.js](../backend/tests/api.test.js))

| # | Workflow / Test Case | Expected API Behavior | Verified Response & MongoDB State |
| :--- | :--- | :--- | :--- |
| **1** | **Health Check** | `GET /api/v1/health` reports service health & active DB connection | `200 OK`, `ok: true`, `service: "HarvestHub API"`, `dbState: "connected"` |
| **2** | **Auth Registration, Duplicate Block, Admin Guard & `/auth/me`** | Registers `Farmer`, hashes password (`password` omitted from response), returns JWT; rejects duplicate email (`409`); blocks public `Admin` registration (`400`/`403`); validates `GET /auth/me` | `201`, `409`, `400`/`403`, `200`; `User` stored with hashed password |
| **3** | **RBAC & UI Modal Product Values** | Rejects `Consumer/Buyer` on `POST /api/v1/products` (`403`); accepts `Farmer` creating product with modal enums (`Grade A+`, `tonne`) | `403` for Buyer; `201` for Farmer with persisted `unit` and `qualityGrade` |
| **4** | **Insufficient Stock Rejection** | Rejects order when requested `qty` (`25`) exceeds `availableQty` (`20`) | `400 Bad Request`; MongoDB `Product.availableQty` remains untouched at `20` |
| **5** | **Simulated Payments (`paid` vs `failed`) & Stock Rollback** | Demo UPI `paid` deducts stock (`50 -> 40`); immediate Demo Card `failed` does not deduct stock (`40`); COD `pending` deducts (`40 -> 35`), then transitioning to `failed` restores stock (`35 -> 40`) | `201`/`200`; `paymentStatus`, `deliveryStatus`, `stockRestored`, and DB `availableQty` verified at every step |
| **6** | **Group Buying Capacity Validation** | Accepts joins within capacity (`0 -> 60`), rejects excess join (`+50` vs `40` remaining -> `400`), marks pool `Funded` on exact fill (`100/100`) | `200`, `400`, `200`; atomic `$expr` check enforces `joinedQty <= requiredQty` and sets `status: "Funded"` |
| **7** | **Error Handling, Seed Idempotency & Pre-Harvest Capacity** | Seed creates Admin + 7 categories + 4 sample prices; invalid ObjectId & bad payloads return `400`; over-reserving harvest fails (`400`), valid reservation deducts `availableQty` (`30 -> 20`) | `400`, `201`; `Harvest.availableQty` decremented accurately |
| **8** | **Wholesale RFQ, Service Booking & Admin Workflows** | Role-mismatch login returns `403`; Admin verifies Farmer & Provider; RFQ quote -> accept -> bulk `Dispatched`; Service booking -> `Confirmed` + review avg; unauthenticated -> `401`, missing route -> `404` | `403`, `200`, `201`, `401`, `404`; `BulkOrder`, `ServiceBooking`, `Service.ratingAvg`, and `/admin/overview` metrics verified in DB |
| **9** | **Concurrent Order Oversell & Double-Failure Race Guard** | 5 concurrent `Promise.all` orders (`5 kg` each against `12 kg` stock) allow only 2 (`10 kg`); 2 concurrent `failed` callbacks on same COD order restore stock only once (`+5 kg`) | `2 x 201`, `3 x 400`, final `availableQty: 2`; double-failure restores to `7` (`stockRestored: true` lock) |
| **10** | **Product CRUD, Digital Quality Passport, Ownership 403 & Moderation** | Unauthorized role blocked on `/services` & `/admin/overview` (`403`); wrong password returns `401`; non-owner Farmer blocked (`403`) on `PATCH`/`DELETE`; paused & Admin `Flagged` products hidden from `GET /products`; delete removes DB doc; deactivated user login returns `403` | `403`, `401`, `200`; Digital Quality Passport fields (`qualityGrade`, `harvestDate`, `qualityInfo`, `images`) and DB deletion verified |
| **11** | **Delivery Tracking Progression & Harvest Cancellation Rollback** | Advances order through `Farmer Processing` -> `Ready for Dispatch` -> `Out for Delivery` -> `Delivered` with tracking history; cancelling harvest reservation restores `availableQty` (`35 -> 50`) | `200`; `trackingHistory` length >= `6` and `Harvest.availableQty` restored |
| **12** | **APMC Mandi Price Sync, RBAC & Deduplicated Upsert** | Rejects non-Admin on `POST /api/v1/market-prices/sync` (`403`); falls back gracefully when `DATA_GOV_API_KEY` is unset (`200`, `mode: "fallback"`); upserts mocked AGMARKNET rows (`Live APMC Feed`) without duplicating on same-day re-sync; filters `GET /api/v1/market-prices` | `403`, `200`; `inserted: 2` -> re-sync `updated: 2, inserted: 0`, `priceHistory` length `1`, `syncedAt` & `dataType` verified |
| **13** | **Buyer Order Cancellation & Farmer Verification Rollback** | Buyer requests cancel (`POST /orders/:id/cancel`) keeping stock deducted (`40`); non-involved farmer/buyer get `403` on `/cancel-verify`; rejecting keeps stock (`40`); approving atomically restores stock (`30 -> 40`); repeat approval returns `400` | `200`, `403`, `400`; `cancellationStatus`, `stockRestored`, and MongoDB `Product.availableQty` verified at each step |
| **14** | **Wholesaler Pricing & Minimum Bulk Quantity (`minBulkQty`)** | Auto-derives `wholesaleRate` (`85` vs `100` retail) and `minBulkQty` (`10` vs `1` customer min); rejects Wholesaler ordering `qty: 5` (`400`); charges `85` for Wholesaler vs `100` for Customer | `201`, `400`, `201`; `subtotal` `1000` (Customer) vs `850` (Wholesaler) verified |

---

## 3. Bugs Identified & Fixed During Testing

1. **Simulated Payment & Cancellation Double-Restore Race Condition (`orderController.js`)**:
   - *Cause*: `simulateOrderPayment` and `updateOrderStatus` originally checked `!order.stockRestored` in JS before calling `restoreOrderStock()`, allowing concurrent failed callbacks or cancellations to double-credit inventory; additionally, `Order.create` sat outside the deduction rollback `try/catch` block.
   - *Fix*: Wrapped `Order.create` inside the rollback guard, avoided deducting stock when `simulateOutcome === 'failed'`, added `moderationStatus: { $ne: 'Flagged' }` to the atomic `$gte` deduction filter, and introduced an atomic `findOneAndUpdate({ _id, stockRestored: false }, { $set: { stockRestored: true } })` lock. Verified with Test #9 (`Promise.all`).
2. **Product Default `image` Prepending Over `images[]` (`productValidator.js`, `productController.js`)**:
   - *Cause*: `createProductSchema` defaulted `image` to `'/images/prod-tomatoes.jpg'` even when callers submitted custom `images: [...]`, prepending an extra tomato image onto every product gallery (caught by Test #10).
   - *Fix*: Removed the Zod `.default(...)` on `image` and defaulted only when neither `image` nor `images` is provided.
3. **Product `qualityGrade` & `unit` Schema Mismatch (`Product.js`, `Modals.jsx`, `FarmerDashboard.jsx`)**:
   - *Cause*: Frontend forms submitted `Grade A+`, `Grade A`, `tonne`, `litre`, `dozen`, `crate`, while backend enums previously accepted only `['A', 'B', 'C']` and `['kg', 'quintal', 'ton', 'piece']`, and `express.json` used a `1mb` limit for base64 image uploads.
   - *Fix*: Aligned `PRODUCT_UNITS` and `QUALITY_GRADES` across models/validators, raised payload limit to `15mb`, and awaited API responses inside `ActionModal` and `FarmerDashboard` so validation/role errors surface inline.
4. **Farmer Order Accept/Reject & Market Price Classification Mismatches (`FarmerDashboard.jsx`, `App.jsx`)**:
   - *Cause*: `FarmerDashboard` checked `deliveryStatus === 'Pending'` (never matching backend `'Order Placed'` / `'Payment Confirmed'`) and sent `'Accepted'`/`'Rejected'`/`'Refunded'` rejected by `orderValidator`; `ActionModal` sent `'Recorded Market Data'`/`'Illustrative Sample'` instead of backend enum values.
   - *Fix*: Aligned UI status conditions and mapped order statuses (`Farmer Processing`, `Cancelled`) and market price `dataType` labels cleanly in `App.jsx` and `FarmerDashboard.jsx`.
5. **Marketplace Newest Sort (`NaN`) & Cross-Session Catalog Sync (`MarketplacePage.jsx`, `api.js`, `App.jsx`)**:
   - *Cause*: Sorting ISO `createdAt` strings with `b.createdAt - a.createdAt` produced `NaN`, and `App.jsx` only fetched public products once on mount.
   - *Fix*: Converted `createdAt` to epoch milliseconds in `MarketplacePage`, added `cache: 'no-store'` in `api.js`, and re-fetched `loadPublicData()` on login, logout, navigation, tab focus, and interval sync.

---

## 4. Known Limitations

- **Simulated Payments Only**: `Demo UPI`, `Demo Card`, and `Cash on Delivery` are simulated states (`paid`, `pending`, `failed`); no live payment gateway SDK or webhook verification is connected, and real banking/UPI/card credentials must not be entered.
- **Optional Live APMC API Key**: Daily and Admin-triggered live APMC mandi sync (`data.gov.in` AGMARKNET) requires setting `DATA_GOV_API_KEY` in `backend/.env`. When unset or if upstream is unreachable, HarvestHub falls back cleanly to database/benchmark records without mislabeling `Sample / Illustrative Data` as `Live APMC Feed`.
- **Client-Side Cart, Wishlist & Recurring Schedules**: `hh_cart`, `hh_wishlist`, `hh_joined_groups`, and `hh_recurring` persist in browser `localStorage` rather than dedicated user collections on MongoDB.
- **Media & Document Storage**: Product photos and farmer verification documents store filenames, preset paths (`/images/...`), or inline base64 strings directly rather than an external object store (e.g., S3 or Cloudinary).
