# CloudCost

## Project name and description

CloudCost is a cloud cost intelligence app for development teams and startups. It turns manually entered or CSV-imported billing records into a monthly spending overview, budget status, and cost observations. It does not connect to cloud billing APIs or fetch live usage.

**Live Demo:** [CloudCost – Live Application](https://frigga-cloud-assessment.nileshkashani45.workers.dev/)

## Features and functionality

- Register and sign in with account-scoped expense records.
- Create, view, edit, delete, search, filter, sort, and paginate expense records.
- Review monthly spending, trends, category and provider breakdowns, budget status, and month-end estimates.
- Create monthly overall and category budgets.
- Review deterministic daily-spend anomaly observations.
- Preview and validate CSV billing data, then import valid records with duplicate detection.
- Update display name and default currency settings.

## Technologies used

React 19, Vite, React Router, Recharts, Lucide, Axios, React Hook Form, Zod, Express 5, MongoDB, Mongoose, JWT, bcryptjs, Helmet, CORS, express-rate-limit, Morgan, and csv-parse.

## Application architecture

The React and Vite client sends JSON requests to the Express API. The API validates requests, checks JWT authentication, and uses Mongoose models to store account-scoped data in MongoDB. Analytics and CSV validation run in server-side services.

```mermaid
flowchart LR
    Browser[React + Vite client] -->|HTTP JSON + HTTP-only cookie| API[Express API]
    API --> Auth[JWT auth middleware]
    API --> Services[Analytics and validation]
    API --> Models[Mongoose models]
    Models --> Mongo[(MongoDB)]
```

## Setup and installation instructions

Prerequisites: Node.js 22 or compatible, npm, and a reachable MongoDB instance or Atlas database.

Install dependencies in both application folders:

```powershell
cd client; npm install
cd ../server; npm install
```

Create `server/.env` from `server/.env.example` and set `MONGODB_URI` and a `JWT_SECRET` of at least 32 characters. Set `CLIENT_URL` to the client origin if it differs from `http://localhost:5173`.

Create `client/.env` and set:

```env
VITE_PUBLIC_API_URL=http://localhost:4000/api
```

## Instructions to run the application

Start the server and client in separate terminals.

**Terminal 1 — Backend**

```powershell
cd server; npm run dev
```

**Terminal 2 — Frontend**

```powershell
cd client; npm run dev
```

Open the local URL shown by Vite, normally `http://localhost:5173`.

## Screenshots or a short demonstration

The screenshots show the sign-in screen, spending overview, expense records, budgets, insights, and CSV import flow. They use sample or test data.

![CloudCost sign-in screen](public/cloudcost1.png)

![CloudCost spending overview](public/cloudcost2.png)

![CloudCost expense records](public/cloudcost3.png)

![CloudCost budgets](public/cloudcost4.png)

![CloudCost cost insights](public/cloudcost5.png)

![CloudCost CSV import](public/cloudcost6.png)

## AI development experience – how I used Code0

Code0 supported development by helping inspect existing code paths, reason about edge cases, and shape review and verification work. I used it for these tasks:

1. Tracing expense requests across the React client, Express routes, validation, authentication, and MongoDB models.
2. Reviewing expense CRUD validation and account-level data access.
3. Checking analytics edge cases for monthly totals, projections, budget thresholds, and anomaly observations.
4. Reviewing CSV preview, row validation, duplicate detection, and staged import behavior.