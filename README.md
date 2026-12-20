# CloudCost

CloudCost is a small cloud cost intelligence app for development teams and startups. It turns manually entered or CSV-imported billing line items into a monthly spending overview, budget status, and transparent cost observations. It does **not** connect to AWS, Azure, or Google Cloud billing APIs and does not claim to fetch live usage.

## Features

- Account registration and sign-in with bcrypt password hashes and a seven-day JWT in an HTTP-only cookie.
- Per-account expense records with create, view, edit, delete, search, category/provider/environment filters, date filters, sorting, and pagination.
- Monthly spending totals, previous month comparison, category/provider/environment breakdowns, daily chart data, recent records, budget utilization, and a month-end estimate calculated by average spend per elapsed day.
- Monthly overall and category budgets with 80%/100% default warning thresholds and an explicit warning/over-limit state. The API accepts custom thresholds; the UI currently uses defaults.
- Deterministic daily-spend anomaly review: latest day against up to seven earlier daily totals; at least four days, a baseline of $10 (or equivalent currency minor units), and a 100% increase are required. This is a simple heuristic, not machine learning.
- CSV upload preview with row-level validation, staged previews that expire after 30 minutes, partial imports, and duplicate detection by account/provider/service/date/amount/currency fingerprint.
- Persisted display name and default currency settings.
- Responsive, light interface with loading, empty, and error states.

## Screenshots and demo

The screenshots below show the working prototype in sequence. They were captured from the deployed assessment build; the data shown is sample/test data.

### 1. Sign in

The entry screen lets returning users sign in and links new users to account registration.

![CloudCost sign-in screen](public/cloudcost1.png)

### 2. Spending overview

The overview brings together the selected date range, spend totals, budget status, daily trend, and category breakdown. This capture shows the empty state before expenses have been added.

![CloudCost spending overview](public/cloudcost2.png)

### 3. Expense records

The expense page lists saved billing records and provides search, filters, sorting, and record actions.

![CloudCost expense records](public/cloudcost3.png)

### 4. Budgets

The budgets page is where users set monthly overall or category spending limits and review their status.

![CloudCost budgets](public/cloudcost4.png)

### 5. Cost insights

The insights page summarizes recorded spend patterns and explains the deterministic daily-spend anomaly rule.

![CloudCost cost insights](public/cloudcost5.png)

### 6. CSV import

The import page accepts billing CSV files for validation and preview before records are saved.

![CloudCost CSV import](public/cloudcost6.png)

## Technology

React 19, Vite, React Router, Recharts, Lucide, Axios, React Hook Form, Zod, React Hot Toast, Express 5, MongoDB, Mongoose, JWT, bcryptjs, Helmet, CORS, express-rate-limit, Morgan, and csv-parse. Frontend linting uses the repository's existing Oxlint setup. Backend unit tests use Node's built-in test runner.

## Architecture

```mermaid
flowchart LR
  Browser[React + Vite client] -->|HTTP JSON + HTTP-only cookie| API[Express API]
  API --> Auth[JWT auth middleware]
  API --> Services[Analytics and validation]
  API --> Models[Mongoose models]
  Models --> Mongo[(MongoDB)]
```

## Folder structure

```text
client/
  src/App.jsx                 Session check and application entry
  src/pages/                  Overview, expenses, budgets, insights, imports, settings
  src/components/layout/     Authentication and responsive app shell
  src/components/             Shared UI, charts, and feature dialogs
  src/hooks/                  Shared asynchronous data loading
  src/services/api.js         Axios client and API error messages
  src/utils/format.js         Currency and period formatting
server/
  src/config/                 Environment validation
  src/middleware/             Authentication and errors
  src/models/                 User, Expense, Budget, ImportJob
  src/routes/                 Feature routers mounted by routes/api.js
  src/validators/             Shared expense validation and money mapping
  src/utils/                  Period and route ID helpers
  src/services/analytics.js   Financial estimates and anomaly rule
  tests/                      Analytics unit tests
public/sample-billing.csv     Import-ready example
.env.example                  Safe configuration template
```

## Prerequisites

- Node.js 22 or compatible with the installed Vite version.
- npm.
- MongoDB local instance or MongoDB Atlas database. The app needs a reachable MongoDB URI to start. The HTTP tests use an isolated in-memory MongoDB binary; the analytics helper tests do not need MongoDB.

## Install and configure

Install each package set:

```bash
cd client && npm install
cd ../server && npm install
```

If `server/.env` does not already exist, copy `.env.example` to `server/.env` and set values for your machine. Preserve any existing local configuration. The server loads `server/.env` through dotenv; do not commit it.

| Variable | Purpose |
| --- | --- |
| `PORT` | Express listen port (default 4000) |
| `MONGODB_URI` | Local or Atlas connection string |
| `JWT_SECRET` | Random secret of at least 32 characters |
| `CLIENT_URL` | Exact allowed browser origin (default `http://localhost:5173`) |
| `NODE_ENV` | `development`, `test`, or `production` |

For Atlas, create a database user, allow the development machine's IP, and use its connection string. Never put credentials in frontend variables. Local default is `mongodb://127.0.0.1:27017/cloudcost`.

## Run locally

Use separate terminals:

```bash
cd server && npm run dev
cd client && npm run dev
```

Open Vite's displayed local URL, normally `http://localhost:5173`. `VITE_API_URL` may be set in `client/.env.local` if the API is not at `http://localhost:4000/api`. Registration requires a password of at least ten characters.

## Production build and startup

```bash
cd client && npm run build
cd ../server && npm start
```

Deploy the Vite `client/dist` output to a static host and run the server separately with a reachable MongoDB. Set `CLIENT_URL`, `MONGODB_URI`, `JWT_SECRET`, `NODE_ENV=production`, and `PORT` in the host's secret/configuration manager. HTTPS is required in production for the secure cookie. The API does not currently serve the client build.

## Tests and lint

```bash
cd server && npm test
cd server && npm run lint
cd server && npm run format:check
cd client && npm run lint
cd client && npm run format:check
cd client && npm run build
```

Use `npm run format` from either package directory to format its source and tests with the shared root `.prettierrc.json` configuration.

Server tests cover percentage change, month projection, anomaly thresholds, registration and duplicate handling, session checks, expense validation/CRUD and cross-account isolation, dashboard aggregation, duplicate budgets and thresholds, and staged CSV validation/deduplication. The integration suite uses `mongodb-memory-server` and downloads MongoDB 7.0.14 into the ignored `server/.cache` directory on first run. Frontend tests cover sign-in/registration validation and expense empty/form-validation states; broader page workflow and browser/device testing remains manual. Server Oxlint uses the installation under `client/node_modules`, so install both packages before running the server lint script.

## API

All endpoints are under `/api`. JSON errors use `{ "error": "..." }`; validation responses may include `details`.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Service health |
| POST | `/auth/register` | Create account |
| POST | `/auth/login` | Start session |
| POST | `/auth/logout` | Clear session cookie |
| GET | `/auth/me` | Current profile |
| GET, POST | `/expenses` | List/create user expenses |
| GET, PATCH, DELETE | `/expenses/:id` | Read/update/delete owned expense |
| GET | `/dashboard/summary?period=YYYY-MM` | Aggregated totals, trends, breakdowns, recent costs and budgets |
| GET, POST | `/budgets` | List/create budgets for `period` |
| PATCH, DELETE | `/budgets/:id` | Update/delete owned budget |
| GET | `/insights?period=YYYY-MM` | Spend context, anomalies and budget records |
| GET | `/insights/anomalies?period=YYYY-MM` | Deterministic anomaly results |
| POST | `/imports/preview` | Validate and stage CSV text; returns an owned, expiring import ID |
| POST | `/imports/confirm` | Persist valid staged rows and report duplicates/rejections |
| GET | `/imports` | Recent import jobs |
| GET | `/imports/:id` | One owned import job summary |
| GET, PATCH | `/settings` | Read/update name and default currency |

All data routes except health and auth endpoints require the session cookie (or an Authorization bearer token for API clients). Ownership comes from the verified token, never from request data. The dashboard aggregates records in the user's default currency; changing the default currency does not convert historical expenses.

## CSV format

Required headers are `provider,serviceName,category,amount,currency,billingDate,environment`. Optional headers are `projectName,resourceId,description`. Dates are ISO calendar dates such as `2026-11-01`, amount is a positive decimal currency amount, and allowed categories/providers/environments are shown in the import form and API validation. A sample is at `public/sample-billing.csv`.

Imports are partial: valid rows are inserted one at a time, invalid rows are rejected, and duplicates are skipped. If the server stops partway through confirmation, rows already written remain; retrying the same staged import skips those same fingerprints. The preview is stored in MongoDB, scoped to its owner, and expires after 30 minutes.

## Financial assumptions

- API and MongoDB store money as integer minor units. Input decimal amounts are rounded to two decimal places.
- Periods are UTC calendar months; daily chart groups billing dates by UTC day.
- Previous-period percent change is 100% if current spend is nonzero and previous spend is zero; it is 0% when both are zero.
- Month-end projection is current total divided by elapsed calendar days, multiplied by days in month. For a past month, all its days are elapsed. This is a straight-line estimate.
- Overall budgets compare to total spend. Category budgets compare only to their category and are not added to the overall total.
- Anomaly baseline is the average of up to seven preceding calendar days with expenses. Missing zero-spend dates are not inserted into the baseline; use judgment when reviewing alerts.

## Security and known limitations

- Passwords are bcrypt hashed. JWT sessions expire after seven days and use HTTP-only cookies; local sessions use SameSite=Lax, while production uses SameSite=None and Secure so the workers.dev UI can send the cookie to the onrender.com API. Cross-origin deployments require a precise `CLIENT_URL`.
- Helmet, explicit CORS, JSON request size limits, authentication rate limits, Zod validation, user-scoped queries, and upload row/size caps are configured.
- No CSRF token mechanism is implemented. SameSite=Lax reduces cross-site cookie sending but deployments should review their threat model and add CSRF protection if cross-site usage requires it.
- Currency totals aggregate only records matching the user's default currency; no foreign exchange conversion is offered.
- No live cloud provider connectors, scheduled alerts, password reset, email verification, account deletion, or multi-user/team workspaces exist.
- User settings and category budgets can be updated via API, but the UI currently exposes budget create/delete rather than budget editing.
- Automated coverage targets key API workflows and basic frontend validation states. It does not replace broader browser/device checks; insights do not yet compare category-level month-over-month changes, and the UI does not expose custom budget thresholds or editing.

## AI-Assisted Development: Code0

The repository does not include Code0 session history, so I cannot verify which of the following activities were actually completed with Code0. These are four specific development tasks in this project to document only when supported by your own Code0 session history. Replace each evidence-required cell with the real action, independent review, and outcome before submission; do not submit the placeholders as proof.

| Development activity | Problem being solved | How Code0 was used (developer: enter actual action) | Independent review or test (developer: enter evidence) | Final outcome | Files/tests |
| --- | --- | --- | --- | --- | --- |
| Architecture review | Module boundaries and data flow | **Developer evidence required: actual Code0 task/action** | **Developer evidence required: files or design reviewed** | **Developer evidence required: actual outcome** | `client/src`, `server/src` |
| Expense API review | Input validation and per-user access | **Developer evidence required: actual Code0 task/action** | **Developer evidence required: routes, validation, or tests checked** | **Developer evidence required: actual outcome** | `server/src/routes/expenses.js`, `server/src/validators/expense.js` |
| Financial calculations | Totals, projection, anomaly thresholds | **Developer evidence required: actual Code0 task/action** | **Developer evidence required: calculations or tests checked** | **Developer evidence required: actual outcome** | `server/src/services/analytics.js`, `server/tests/analytics.test.js` |
| CSV import review | Row errors, staged confirmation, duplicates | **Developer evidence required: actual Code0 task/action** | **Developer evidence required: import flow or tests checked** | **Developer evidence required: actual outcome** | `server/src/routes/imports.js`, `server/src/services/csvImport.js`, `public/sample-billing.csv` |

Do not submit the placeholders as proof. Record the actual Code0 request/action, the changed files, what you independently checked, and the real test outcome. Be prepared to explain authentication, Mongo ownership filters, money storage, budget calculations, anomaly limitations, and CSV partial-failure behavior.

## Future improvements

Expand React Testing Library coverage, add category-specific anomaly baselines and category month-over-month comparisons, CSRF protection, server-side currency conversion, export, and optional provider integrations with explicit user consent.

## Publish and deploy

To publish, create an empty public repository in your Git hosting account, review `git status` and verify `.env` and credentials are excluded, then add its remote and push the intended branch. No repository has been created or pushed for this project. Deploy only after supplying production MongoDB/secret configuration and HTTPS origins; capture real screenshots and record actual Code0 evidence before presenting the assessment.

