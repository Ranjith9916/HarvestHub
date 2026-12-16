# HarvestHub

> **From Farm to Market, Everything in One Place.**

HarvestHub is a full-stack digital agricultural marketplace connecting **farmers**, **consumers/buyers**, **retailers/wholesalers**, **agricultural service providers**, and **platform administrators** in a single transparent MERN application.

---

## Project Description & Problem Solved

Agricultural trade often suffers from fragmented intermediaries, opaque farm-gate vs. mandi pricing, difficulty coordinating small-buyer bulk demand, lack of pre-harvest crop commitments, and separate channels for farm machinery or diagnostic services.

**HarvestHub** addresses these gaps by unifying:
- **Direct Farm-to-Market Commerce**: Verified farmers publish produce with quality grades, harvest dates, and stock levels directly to consumers and bulk buyers.
- **Price Transparency**: Side-by-side comparison of listed farm-gate prices against mandi averages, clearly separating observed listings from illustrative/sample market data.
- **Collaborative Demand & Planning**: **Group Buying Pools** let buyers combine smaller orders to unlock bulk farmer rates, while **Pre-Harvest Booking** lets buyers reserve upcoming crop yields before harvest.
- **Agricultural Services Ecosystem**: Farmers can discover and book tractor rentals, equipment rentals, soil testing, irrigation repair, crop spraying, and produce transport in the same workspace.

---

## Core Features & User Workflows

### Marketplace & Storefront Features
- **Digital Quality Passport**: Every product detail view displays farmer origin, verification status, harvest date, quality grade (`A`, `B`, `C`), available stock, minimum order quantity, multi-image gallery, and quality specifications.
- **Marketplace Filtering & Views**: Filter by crop category, farm location, price range, quality grade, and organic status; sort by price, popularity, or newest; toggle grid/list layouts.
- **Group Buying**: Create collective buying pools with target quantities and closing dates; buyers join pools with atomic remaining-capacity checks (`joinedQty + quantity <= requiredQty`). Pools automatically transition to `Funded` once target quantity is reached.
- **Pre-Harvest Booking**: Farmers publish expected crop yields and pre-book pricing; buyers reserve upcoming quantities with atomic availability validation before the expected harvest date.
- **Market Price Intelligence**: Filterable comparison table and trend view contrasting HarvestHub listed farm prices against reference mandi averages, labeled transparently with data source, last updated date, and `Sample / Illustrative Data` vs. `Verified Market Feed`.
- **Simulated Payments & Order Tracking**: Supports `Demo UPI`, `Demo Card`, and `Cash on Delivery` (no real payment credentials collected) with atomic `$gte` stock deduction, stock rollback on failed/cancelled payments, and 6-stage tracking (`Order Placed` -> `Payment Confirmed` -> `Farmer Processing` -> `Ready for Dispatch` -> `Out for Delivery` -> `Delivered`).

### Role-Specific Workflows
- **Farmer (`Farmer`)**: Separate login option; manage product listings, toggle stock availability, publish upcoming harvests, confirm/manage pre-harvest reservations, track/update customer orders, configure low-stock settings, and manage farm verification details.
- **Consumer / Buyer (`Consumer/Buyer`)**: Browse marketplace, manage persistent shopping cart & wishlist, run simulated checkout, track order stages, view group purchases & pre-harvest bookings, and submit product reviews.
- **Retailer / Wholesaler (`Retailer/Wholesaler`)**: Access bulk pricing listings, submit Requests for Quotation (RFQs), exchange price counteroffers/negotiations, confirm bulk orders, and manage recurring procurement schedules.
- **Agricultural Service Provider (`Agricultural Service Provider`)**: Register with service categories and equipment offerings, publish services, toggle availability, accept/update farmer service bookings, and review customer feedback.
- **Administrator (`Admin`)**: Seeded-only role (blocked from public self-registration). Manage user account activation/deactivation, verify Farmers and Service Providers, moderate product listings, add custom categories, review platform orders/bookings, and monitor analytics.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React.js (`^18.3.1`), Vite (`^5.4.11`), Lucide React (`^0.468.0`), Custom CSS Design System |
| **Backend** | Node.js (`v24+`), Express.js (`^4.21.2`), Mongoose (`^8.9.5`) |
| **Database** | MongoDB |
| **Auth & Security** | JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `express-rate-limit`, `dotenv` |
| **Validation** | `zod` (`^3.24.1`) |
| **Testing & Tooling** | Jest (`^29.7.0`), Supertest (`^7.0.0`), `mongodb-memory-server` (`^10.1.4`), `nodemon`, `concurrently` |

---

## Application Architecture

### Repository Structure

```text
mern/
├── package.json                     # Workspace scripts (dev, build, seed, test via concurrently)
├── .gitignore                       # Ignores node_modules/, .env*, dist/, build/, coverage/
├── README.md
├── docs/
│   └── testing.md                   # Testing setup, verified matrix, bugs fixed & limitations
├── screenshots/                     # UI screenshots directory
├── database/
│   ├── package.json                 # Database dependencies (mongoose, bcryptjs, dotenv)
│   ├── config/db.js                 # Mongoose instance, connectDB / disconnectDB helpers
│   ├── models/                      # User, Product, Harvest, GroupPurchase, Order,
│   │                                # WholesaleRequest, Service, ServiceBooking, Review,
│   │                                # Category, MarketPrice
│   └── seed.js                      # Idempotent Admin, Farmer, Provider, Product & Pool seeder
├── frontend/
│   ├── .env.example                 # VITE_API_URL=http://localhost:5000/api/v1
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── public/images/               # Static agricultural & produce photography
│   └── src/
│       ├── main.jsx
│       ├── App.jsx                  # Root state, API hydration, auth session, cart persistence
│       ├── services/api.js          # Fetch client with VITE_API_URL & Bearer token injection
│       ├── data/marketplaceData.js  # Default category, service category, & visual presets
│       ├── styles/
│       │   ├── theme.css            # HarvestHub forest green, fresh green, cream & white tokens
│       │   └── app.css              # Responsive layouts, dashboard & marketplace styles
│       └── components/              # Pages, AuthPages, ProductCard, Modals, 5 role dashboards
└── backend/
    ├── .env.example                 # Server, MongoDB URI, JWT, CORS & default Admin seed config
    ├── jest.config.js
    ├── package.json
    ├── tests/
    │   ├── setup.js                 # mongodb-memory-server test lifecycle setup
    │   └── api.test.js              # Supertest + Jest API & concurrency integration suite
    └── src/
        ├── app.js                   # Express app, Helmet, CORS, rate limiters, /api/v1 router
        ├── server.js                # HTTP listener + graceful DB shutdown
        ├── middleware/
        │   ├── authMiddleware.js    # JWT Bearer protect & authorizeRoles(...)
        │   ├── errorMiddleware.js   # Centralized Zod, Mongoose 11000, CastError, JWT handlers
        │   └── validateMiddleware.js
        ├── validators/              # Zod request validation schemas
        ├── controllers/             # Domain logic & atomic Mongoose inventory/pool updates
        ├── routes/                  # /api/v1 route modules
        └── utils/
            ├── AppError.js
            └── asyncHandler.js
```

### Client/Server Separation & Data Flow
1. **Frontend (`frontend/`)**: Renders the responsive storefront and lazy-loaded role dashboards using React state synchronized with the REST API through `frontend/src/services/api.js`. Shopping cart items (`hh_cart`), wishlist (`hh_wishlist`), and auth token (`hh_auth_token`) persist in browser `localStorage`. On startup, `App.jsx` fetches public catalog endpoints and validates any stored JWT via `GET /api/v1/auth/me`.
2. **Backend (`backend/`)**: Exposes versioned JSON endpoints under `/api/v1`. Requests pass through `helmet`, `cors` (`CLIENT_URL`), rate limiters, `validateBody(zodSchema)`, `protect` (JWT verification), and `authorizeRoles(...)` before executing controller operations against MongoDB via Mongoose. Inventory deductions, pre-harvest reservations, and group-buying joins use atomic conditional `findOneAndUpdate` filters to prevent overselling under concurrent load.

---

## Key REST API Endpoints (`/api/v1`)

| Domain | Method & Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| **Health** | `GET /api/v1/health` | Public | API status, service metadata, and MongoDB connection state |
| **Auth** | `POST /api/v1/auth/register` | Public | Register `Farmer`, `Consumer/Buyer`, `Retailer/Wholesaler`, or `Agricultural Service Provider` (`Admin` blocked) |
| **Auth** | `POST /api/v1/auth/login` | Public | Authenticate via email or mobile with optional `expectedRole` check; returns JWT |
| **Auth** | `GET /api/v1/auth/me` / `PATCH /api/v1/auth/profile` | Protected | Retrieve current authenticated user or update profile fields |
| **Products** | `GET /api/v1/products` / `GET /api/v1/products/:id` | Public | List/filter marketplace products or view details + reviews |
| **Products** | `POST` / `PATCH` / `DELETE /api/v1/products/:id` | Farmer, Admin | Create product listing, toggle active/paused status, update, or remove (ownership checked) |
| **Orders** | `POST /api/v1/orders` | Protected | Create order with atomic `$gte` stock deduction and simulated payment (`paid`/`pending`/`failed`) |
| **Orders** | `POST /api/v1/orders/:id/payment` | Buyer, Admin | Simulate payment outcome (`paid` or `failed`); atomically restores stock on `failed` |
| **Orders** | `GET /api/v1/orders` / `PATCH /api/v1/orders/:id/status` | Role-scoped | View buyer/farmer/admin orders and advance 6-stage delivery tracking |
| **Group Buying** | `GET /api/v1/group-purchases` / `POST /api/v1/group-purchases` | Public / Protected | Browse pools or create a collective bulk buying pool |
| **Group Buying** | `POST /api/v1/group-purchases/:id/join` | Protected | Join pool with atomic remaining-capacity check; sets `Funded` at 100% |
| **Harvests** | `GET /api/v1/harvests` / `POST /api/v1/harvests` | Public / Farmer | List upcoming harvests or publish expected harvest stock |
| **Harvests** | `POST /api/v1/harvests/:id/reserve` | Protected | Pre-book upcoming crop units with atomic remaining-quantity check |
| **Wholesale** | `GET` / `POST /api/v1/wholesale` | Protected | List RFQs/negotiations or submit a bulk quotation request |
| **Wholesale** | `PATCH /api/v1/wholesale/:id/negotiate` / `bulk-status` | Buyer, Farmer, Admin | Submit quotes, counteroffers, accept/reject offers, and update bulk order status |
| **Services** | `GET /api/v1/services` / `POST /api/v1/services` | Public / Provider | Browse agricultural services or publish a provider listing |
| **Bookings** | `GET` / `POST /api/v1/bookings` / `PATCH /api/v1/bookings/:id/status` | Protected | Book agricultural services and manage booking lifecycle (`Pending` -> `Completed`) |
| **Catalog** | `GET` / `POST /api/v1/categories`, `/api/v1/market-prices` | Public / Role-gated | Fetch or publish product categories and benchmark market price records |
| **Admin** | `GET /api/v1/admin/overview`, `/users`, `/reviews` | Admin | Platform analytics summary, user list, and review moderation |
| **Admin** | `PATCH /api/v1/admin/users/:id/status`, `/farmers/:id/verify`, `/providers/:id/verify`, `/products/:id/moderate` | Admin | Activate/deactivate accounts, verify farmers/providers, moderate listings |

---

## Local Setup & Run Instructions

### Prerequisites
- **Node.js** `v18+` (verified on `v24.16.0`) and **npm** (`11+`)
- **MongoDB** running locally (`mongodb://127.0.0.1:27017/harvesthub`) or a MongoDB Atlas connection string

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/Ranjith9916/HarvestHub.git
cd HarvestHub

# Workspace root (concurrently)
npm install

# Database dependencies
npm --prefix database install

# Backend dependencies
npm --prefix backend install

# Frontend dependencies
npm --prefix frontend install
```

### 2. Configure Environment Variables
Copy the example environment templates (never commit real `.env` files):

```bash
# Backend
cp backend/.env.example backend/.env

# Frontend
cp frontend/.env.example frontend/.env
```

`backend/.env.example`:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/harvesthub
JWT_SECRET=replace-with-a-strong-32-char-secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
ADMIN_NAME=HarvestHub Admin
ADMIN_EMAIL=admin@harvesthub.local
ADMIN_PASSWORD=ChangeMeAdmin123!
```

`frontend/.env.example`:
```env
VITE_API_URL=http://localhost:5000/api/v1
```

### 3. Seed Initial Admin, Farmers, Categories, Products & Sample Market Prices
```bash
npm run seed
```
This runs `database/seed.js` idempotently to populate the `Admin` account (`ADMIN_EMAIL` / `ADMIN_PASSWORD`), 3 verified `Farmer` accounts, 1 verified `Agricultural Service Provider`, 7 categories, 8 produce listings, 2 group buying pools, 2 upcoming harvests, 3 agricultural services, 3 product reviews, and 4 labeled `Sample / Illustrative Data` market price records.

### 4. Run the Application
```bash
# Run both backend API (port 5000) and Vite frontend (port 5173) concurrently
npm run dev

# Or run separately
npm run dev:backend
npm run dev:frontend

# Build frontend production bundle
npm run build
```

- **Frontend UI**: `http://localhost:5173`
- **Backend API Base**: `http://localhost:5000/api/v1`
- **API Health Check**: `http://localhost:5000/api/v1/health`

### Seeded Accounts & Evaluator Walkthrough
After running `npm run seed`, the following accounts are available immediately for testing each role workflow (public self-registration works for Farmers, Buyers, Wholesalers, and Service Providers; Admin is seeded-only):

| Role | Email | Default Password (`.env.example` / Seed) |
| :--- | :--- | :--- |
| **Admin** | `admin@harvesthub.local` (or `ADMIN_EMAIL`) | `ChangeMeAdmin123!` (or `ADMIN_PASSWORD`) |
| **Verified Farmer** | `anita.deshmukh@harvesthub.local` | `HarvestHub123!` (or `SEED_USER_PASSWORD`) |
| **Verified Farmer** | `lakshmi.narayanan@harvesthub.local` | `HarvestHub123!` |
| **Verified Farmer** | `harpreet.gill@harvesthub.local` | `HarvestHub123!` |
| **Service Provider** | `kaveri.agritech@harvesthub.local` | `HarvestHub123!` |
| **Buyer / Wholesaler** | Register any new account on `/register` | Self-chosen password (min 8 chars) |

---

## Testing & Verification

Integration tests run with **Jest**, **Supertest**, and an isolated **mongodb-memory-server** instance configured in `backend/tests/setup.js`:

```bash
npm test
```

See the complete report in [docs/testing.md](docs/testing.md) for detailed test assertions, debugging fixes, and DB state verification.

### Verified Integration Test Scenarios (`backend/tests/api.test.js` — 11/11 passing)
1. **Health Check**: `GET /api/v1/health` reports service metadata and active Mongoose connection.
2. **Auth & Role Boundaries**: Registration succeeds with `bcryptjs`-hashed passwords, returns JWT, blocks duplicate email (`409`), rejects public `Admin` registration (`400`/`403`), rejects wrong password (`401`) and deactivated login (`403`), verifies `GET /api/v1/auth/me`, and enforces `expectedRole` checks (`403`).
3. **RBAC Enforcement**: Returns `403` when unauthorized roles access Farmer (`POST /products`), Service Provider (`POST /services`), or Admin (`GET /admin/overview`) routes.
4. **Stock Oversell Rejection**: Rejects orders exceeding `availableQty` with `400` and preserves original stock.
5. **Concurrent Order Race Condition Protection**: Fires 5 concurrent orders of 5 units against 12 units stock — exactly 2 succeed, 3 reject with `400`, leaving `availableQty: 2`.
6. **Simulated Payment & Atomic Stock Rollback**: Verifies `paid` deducts stock cleanly, `failed` on creation avoids deducting stock, `failed` transition on pending COD restores stock once, and concurrent duplicate failed payment callbacks cannot double-restore stock.
7. **Group Buying Capacity**: Rejects joins exceeding remaining pool capacity and transitions the pool to `Funded` at 100%.
8. **Pre-Harvest Reservations & Error Handling**: Enforces remaining harvest quantity + cancellation rollback, checks seed idempotency, and returns structured `400`/`401`/`404` responses.
9. **Wholesale, Services & Admin Workflows**: Verifies Admin farmer/provider verification, wholesale quote -> accept -> bulk order status flow, agricultural service booking -> confirmation -> rating aggregation, and admin analytics.
10. **Product CRUD, Digital Quality Passport & Moderation**: Verifies Digital Quality Passport fields, owner-only `PATCH`/`DELETE` (`403` for non-owners), pause/Flagged hiding from public listings, and user deactivation.
11. **6-Stage Delivery Progression & Harvest Cancellation**: Verifies order delivery stage tracking updates and inventory restoration upon reservation cancellation.

### Known Limitations
- **Simulated Payments Only**: `Demo UPI`, `Demo Card`, and `Cash on Delivery` simulate payment state transitions for assessment purposes and must not be used with real payment credentials.
- **Market Price Feed**: Seeded market prices are clearly marked `Sample / Illustrative Data`; no live government APMC/eNAM external feed integration is connected.
- **Client-Only Preferences**: Shopping cart (`hh_cart`), wishlist (`hh_wishlist`), and recurring wholesale schedules remain stored in browser `localStorage` rather than dedicated backend collections.
- **Image Uploads**: Product and farmer verification forms currently store document filenames and preset/URL image paths without binary object storage (e.g., S3/Cloudinary).
- **Dashboard Access Control Scope**: Frontend routes allow exploring role dashboards locally via UI navigation while mutating API endpoints remain strictly enforced on the backend via JWT + `authorizeRoles`.

---

## Screenshots

| View | Screenshot |
| :--- | :--- |
| Homepage & Hero Storefront | ![HarvestHub Homepage](screenshots/homepage.png) |
| Marketplace Filters & Product Grid | ![HarvestHub Marketplace](screenshots/marketplace.png) |
| Product Details & Digital Quality Passport | ![Digital Quality Passport](screenshots/product-details.png) |
| Farmer Dashboard & Inventory | ![Farmer Dashboard](screenshots/farmer-dashboard.png) |
| Buyer Checkout & 6-Stage Order Tracker | ![Buyer Dashboard](screenshots/buyer-dashboard.png) |
| Group Buying & Pre-Harvest Booking | ![Group Buying](screenshots/group-buying.png) |
| Admin Verification & Platform Analytics | ![Admin Dashboard](screenshots/admin-dashboard.png) |

---

## AI Development Experience (Code0)

Code0 ([frigga.code0](https://marketplace.visualstudio.com/items?itemName=frigga.code0)) was used as an AI engineering pair-programmer across the HarvestHub full-stack build to accelerate architecture design, validation, debugging, and verification:

| Development Task | How Code0 Helped | Independent Verification & Final Outcome |
| :--- | :--- | :--- |
| **1. Design System & Multi-Page Frontend Scaffolding** | Generated consistent green/cream/white HarvestHub views across storefront, marketplace filters, Digital Quality Passport, group buying, pre-harvest booking, services, market prices, and 5 role-specific dashboards under `frontend/src/`. | Produced responsive UI components; `vite build` compiled `1605` modules cleanly with zero errors and all 7 UI views verified via headless Chromium at `1440x900`. |
| **2. Navbar Overflow Diagnosis & Authentication Flow Refinements** | Diagnosed right-edge clipping of `Login` and `Register` inside `.container` (`1280px`), refactored `Navbar.jsx` + `app.css` into a two-row responsive header, added per-role login validation, and scoped Farmer logins to their own listings without cart options. | Verified in `frontend/src/components/Navbar.jsx`, `AuthPages.jsx`, live `1440x900` screenshots (`homepage.png`, `farmer-dashboard.png`), and clean `vite build`. |
| **3. REST API, Mongoose Models & Zod Validation (`backend/`, `database/`)** | Organized 11 Mongoose schemas + idempotent Atlas seeder into `database/`, built JWT + `bcryptjs` RBAC middleware, centralized error handling, and `/api/v1` endpoints. | Seeded MongoDB Atlas (`8` products, `7` categories, `6` users, `3` services, `4` market prices) cleanly and verified `npm test` (`1/1` suite, `11/11` tests passed in `13.193 s`). |
| **4. Order Concurrency Audit & Payment Rollback Hardening** | Audited `backend/src/controllers/orderController.js` and fixed race conditions with rollback guards, immediate-failure skip, paid/cancelled state guards, and atomic `stockRestored: false -> true` locking. | Verified via `Promise.all` concurrency tests and direct MongoDB `Order`/`Product` document assertions in `backend/tests/api.test.js` (`11/11` passing). See [docs/testing.md](docs/testing.md). |
| **5. Frontend-to-Backend API Integration (`api.js` & `App.jsx`)** | Built `frontend/src/services/api.js` with `no-store` caching and Bearer token injection, connected `App.jsx` state and mutations to `/api/v1`, and fixed payload mappings (`FarmerDashboard` order statuses, `Modals` `unit`/`qualityGrade`/`dataType`). | Verified `vite build` (`1605` modules cleanly built), dev rate-limiter tuning in `backend/src/app.js`, and zero uncaught page errors across full UI screenshot capture. |
