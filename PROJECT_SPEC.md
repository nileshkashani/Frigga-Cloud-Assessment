# Codex Master Prompt: CloudCost — Cloud Cost Intelligence Platform

## 1. Your Role

Act as a senior full-stack software engineer, product designer, and QA engineer. Build a complete, functional MERN stack application called **CloudCost** that can be submitted as a technical assessment to Frigga Cloud Labs.

Work directly in the current VS Code workspace. Inspect the existing files before making changes, preserve any useful existing work, and implement the application incrementally.

Do not merely provide instructions or code snippets. Create and modify the actual project files, run the application and tests where possible, fix identified issues, and document the completed implementation.

Do not claim a feature, test, deployment, screenshot, or integration is complete unless it has actually been implemented or verified.

---

## 2. Technical Assessment Requirements

The application must demonstrate:

- Practical problem-solving and a clearly defined use case.
- A functional React frontend.
- A Node.js and Express.js backend.
- Real MongoDB integration using Mongoose.
- Clean, maintainable project architecture.
- Appropriate validation and error handling.
- Reliable API handling and database operations.
- Testing of major user workflows.
- Professional documentation and GitHub readiness.
- Responsible use of AI development tools.
- The ability of the developer to independently explain every implementation decision.

Mandatory AI development tool: **Code0 VS Code extension**.

Extension:
https://marketplace.visualstudio.com/items?itemName=frigga.code0

Do not falsely claim that Code0 was used. If it is available in the development environment, use it for suitable development activities and record what was actually done. If its usage cannot be verified, document the steps the developer must complete manually.

---

## 3. Project Overview

### Product name
CloudCost

### Product tagline
Understand cloud spending. Detect waste. Stay within budget.

### Problem statement
Small development teams and startups need a straightforward way to understand cloud infrastructure expenditure, compare spending over time, identify unexpected increases, and avoid exceeding budgets. Existing cloud billing data can be difficult to interpret without specialized tooling.

### Solution
Build a cloud cost intelligence dashboard that allows users to record cloud expenses, categorize resources, monitor monthly budgets, import billing data from CSV files, and identify unusual spending patterns.

This is a self-contained cost management application. Do not require real AWS, Azure, or Google Cloud credentials. Users must be able to demonstrate all major features using manually entered records and a sample CSV file.

Clearly distinguish this application from a real cloud-provider integration. Do not imply that it fetches live cloud billing data unless an actual integration has been implemented.

---

## 4. Mandatory Technology Stack

### Frontend
- React.js with Vite.
- JavaScript and JSX.
- React Router for navigation.
- Tailwind CSS for styling.
- Recharts for charts and visual analytics.
- Lucide React for icons.
- Axios for API requests.
- React Hook Form and Zod for form validation, where appropriate.
- A lightweight toast notification library.

Use stable, mutually compatible package versions. Avoid unnecessary dependencies.

### Backend
- Node.js.
- Express.js.
- MongoDB.
- Mongoose.
- JWT authentication.
- bcrypt or bcryptjs for password hashing.
- Zod or an equivalent validation library for API input validation.
- Helmet for HTTP security headers.
- CORS with explicit configuration.
- Express rate limiting for authentication endpoints.
- Morgan or an equivalent HTTP request logger.

### Testing
- Vitest and React Testing Library for frontend tests.
- Supertest for backend API tests.
- Node's test runner or a compatible testing framework where appropriate.

Use the tools already installed if the repository has an established testing setup. Do not introduce conflicting test frameworks unnecessarily.

### Database
Support MongoDB Atlas through environment configuration and local MongoDB when available.

Never hardcode credentials, JWT secrets, database URLs, or other secrets.

---

## 5. UI/UX Design Requirements — Extremely Important

The interface must look like a polished, minimalist SaaS product suitable for a real developer tools company.

Do not create a generic admin dashboard filled with gradients, oversized cards, excessive shadows, decorative illustrations, or unnecessary animations.

### Visual direction
- Minimalist, professional, calm, and information-dense.
- Light theme as the default.
- Off-white or white page backgrounds.
- Neutral gray borders and surfaces.
- Dark charcoal typography.
- One restrained accent color, such as indigo or blue.
- Green for favorable states, amber for warnings, and red for critical alerts.
- Consistent spacing, typography, alignment, and component sizing.
- Subtle borders and restrained shadows.
- Small, consistent corner radii.
- Clear hierarchy between page titles, section headings, metrics, and secondary information.
- Accessible contrast and visible focus states.
- Responsive design for desktop, tablet, and mobile.
- Thoughtful loading, empty, error, and success states.

Avoid emoji as interface icons. Use Lucide React consistently.

Use a coherent typography system with a modern sans-serif font. Avoid excessive font sizes and unnecessary font weight variations.

### Application layout
Create a responsive application shell with:

1. A collapsible left sidebar on desktop.
2. A mobile navigation drawer.
3. A top header containing the current page title, date context, and account menu.
4. A central content area with a sensible maximum width.
5. Consistent reusable buttons, inputs, tables, badges, dialogs, and cards.

Suggested sidebar navigation:

- Overview
- Expenses
- Budgets
- Cost Insights
- CSV Import
- Settings

The active route must be visually distinguishable.

### Dashboard design
The overview page should contain:

- A clear heading such as "Cloud cost overview".
- A month selector.
- Total cloud spending for the selected period.
- Month-over-month percentage change.
- Budget utilization.
- Projected month-end spending.
- A spending trend chart.
- Spending breakdown by service category.
- Recent expenses.
- Budget alerts and detected anomalies.

Use a restrained number of metric cards. Prioritize readability and meaningful data over decoration.

Charts must include proper labels, tooltips, legends where necessary, and responsive sizing.

Do not hardcode dashboard values. All displayed financial metrics and chart data must come from persisted records and backend calculations.

### Interaction quality
- Forms must provide clear validation feedback.
- Destructive actions must require confirmation.
- Tables should have useful empty states.
- Filters and selectors must work.
- Buttons must perform real actions.
- Toast notifications should communicate successful operations and failures.
- Use skeletons or equivalent loading states for asynchronous content.
- Prevent duplicate submissions when requests are in progress.
- Avoid unnecessary page reloads.
- Ensure keyboard accessibility for dialogs, menus, and forms.

Before finishing, review the UI for inconsistent spacing, overflowing tables, broken layouts, unreadable chart labels, and nonfunctional controls.

---

## 6. Core Features

### A. Authentication and account isolation

Implement:

- User registration.
- Login and logout.
- Password hashing.
- JWT-based authentication.
- Protected frontend routes.
- Protected backend endpoints.
- Current-user profile retrieval.
- Appropriate session expiration and invalid-token handling.

Use a secure authentication approach. Prefer an HTTP-only cookie with appropriate SameSite and Secure settings when supported by the deployment architecture, with CSRF protection where needed. If using bearer tokens instead, avoid insecure persistent storage and document the trade-offs.

Every user-owned expense, budget, and import record must be isolated by authenticated user ID.

Never trust a user ID supplied in request bodies or query parameters to determine ownership. Derive the user identity from the verified authentication context.

Add appropriate registration validation and duplicate-email handling.

### B. Expense management

Users must be able to:

- Create an expense.
- View expense records.
- Edit an existing expense.
- Delete an expense.
- Search expenses.
- Filter by date range, category, provider, and environment.
- Sort by date, amount, or service.
- Paginate results.
- View useful expense details.

Expense fields should include:

- Provider: AWS, Azure, GCP, or Other.
- Service or resource name.
- Category: Compute, Storage, Database, Networking, Monitoring, or Other.
- Amount.
- Currency.
- Billing date or billing period.
- Environment: Development, Staging, or Production.
- Optional project or resource identifier.
- Optional description.
- Creation and update timestamps.

Use a consistent financial data model. Store monetary amounts in integer minor units where practical, or use an appropriate decimal representation. Avoid relying on floating-point arithmetic for financial totals.

Validate that amounts are finite and positive, currencies are supported, dates are valid, and required strings meet length limits.

Do not allow users to edit or delete another user's expenses.

### C. Overview and financial analytics

Calculate the following from database records:

- Total spending for the selected period.
- Previous-period spending.
- Percentage change from the previous period.
- Spending by category.
- Spending by provider.
- Spending by environment.
- Daily or monthly spending trends.
- Recent expense activity.
- Number of expense records.
- Budget utilization.
- Projected month-end spending.

Define percentage-change behavior when the previous period has zero spending.

Define the month-end projection method clearly. For example, estimate the average daily spend so far multiplied by the number of days in the month. Explain that this is a simple estimate, not a predictive machine-learning model.

All date calculations must use consistent billing-period semantics and handle month boundaries correctly.

Avoid downloading every record to the browser to calculate dashboard metrics. Implement appropriate aggregation or filtered queries on the backend.

### D. Budget management

Users must be able to:

- Create a monthly budget.
- Set an overall budget or a category-specific budget.
- Edit a budget.
- Delete a budget.
- View actual spending against the budget.
- View remaining budget.
- See percentage utilization.
- Receive warnings at configurable thresholds, such as 80% and 100%.

Prevent duplicate budgets for the same user, period, and applicable category or scope.

Clearly define how category budgets interact with the overall budget. Category budgets must not be silently double-counted in total expenditure.

Show budget status using accessible labels as well as color.

### E. Cost anomaly detection

Implement a transparent, deterministic anomaly detection mechanism.

For example:

- Group expenses by service or category.
- Compare the current daily spend with a baseline derived from preceding days.
- Flag meaningful deviations when sufficient historical data exists.
- Require a configurable minimum baseline and percentage increase to avoid misleading alerts.
- Explain why an anomaly was detected.
- Show the current value, baseline value, percentage difference, and relevant date.

Handle insufficient historical data gracefully.

Avoid labeling every ordinary increase as an anomaly. Do not describe this feature as AI-powered or machine learning unless that functionality is actually implemented.

### F. CSV billing import

Implement a working CSV import workflow:

1. Upload a CSV file.
2. Validate its file type and size.
3. Parse and preview the rows.
4. Validate required columns and values.
5. Show row-level validation errors.
6. Let the user confirm the import.
7. Persist valid records in MongoDB.
8. Report imported, rejected, and duplicate rows.
9. Prevent accidental duplicate imports using a documented deduplication strategy.
10. Provide an example CSV file in the repository.

Use a reliable CSV parsing library. Do not trust file extensions alone.

Protect against excessively large files and malformed input. Use a clear CSV schema and explain it in the UI and README.

If partial imports are allowed, make their behavior explicit. Never claim a transaction or all-or-nothing import if it is not implemented.

### G. Cost insights and recommendations

Create a page that identifies useful findings, such as:

- Highest-spending category.
- Highest-spending provider.
- Largest month-over-month increase.
- Budgets approaching their limits.
- Detected spending anomalies.
- Development or staging expenses that warrant review.

Recommendations must be derived from real persisted data and clearly explain the basis of each recommendation.

Do not claim that a resource is unused, idle, or safe to delete without the necessary utilization data.

### H. Settings

Provide a functional settings page for:

- Display name.
- Account email display.
- Default currency.
- Preferred dashboard period, where supported.

If a setting cannot be persisted or a feature is outside scope, do not present it as functional.

---

## 7. Database Models

Create clean Mongoose models with appropriate validation, timestamps, and indexes.

### User
- name
- email, normalized and unique
- passwordHash
- defaultCurrency
- createdAt
- updatedAt

### Expense
- userId
- provider
- serviceName
- category
- amountMinor
- currency
- billingDate
- environment
- projectName
- resourceId
- description
- createdAt
- updatedAt

### Budget
- userId
- period, represented consistently
- scope or category
- amountMinor
- currency
- warningThresholds
- createdAt
- updatedAt

### ImportJob
- userId
- filename
- import status
- total rows
- successful rows
- rejected rows
- duplicate rows
- relevant error summary
- timestamps

Keep the design appropriately small. Add separate models only when they provide genuine value.

Use indexes for common query patterns, including user-scoped date queries and unique budget constraints.

Ensure that index definitions and database startup behavior are compatible with the chosen MongoDB deployment.

If anomaly records are persisted, include ownership and the relevant source data needed to explain the finding.

---

## 8. Backend Architecture

Organize the Express application into separate modules:

server/
  src/
    config/
    controllers/
    middleware/
    models/
    routes/
    services/
    validators/
    utils/
    app.js
    server.js
  tests/

Use clear responsibilities:

- Routes define endpoints.
- Controllers handle HTTP request and response flow.
- Services implement business logic.
- Models define persistence and schema constraints.
- Validators validate request payloads and query parameters.
- Middleware handles authentication, error handling, logging, and rate limiting.

Implement a centralized error handler and consistent JSON response conventions.

Use correct HTTP status codes, including:

- 200 for successful reads or updates.
- 201 for resource creation.
- 204 where an empty successful response is appropriate.
- 400 for invalid input.
- 401 for missing or invalid authentication.
- 403 for insufficient permissions.
- 404 for unavailable resources.
- 409 for conflicts.
- 413 for oversized uploads.
- 429 for rate limiting.
- 500 for unexpected server errors.

Do not expose stack traces, database internals, secrets, or sensitive implementation details in production responses.

Validate pagination limits, sorting fields, filter values, and date ranges.

Avoid unsafe dynamic MongoDB queries and unvalidated query operators.

Use graceful database connection handling and clean shutdown behavior.

---

## 9. API Design

Implement and document REST endpoints similar to the following.

### Authentication
- POST /api/auth/register
- POST /api/auth/login
- POST /api/auth/logout
- GET /api/auth/me

### Expenses
- GET /api/expenses
- POST /api/expenses
- GET /api/expenses/:id
- PATCH /api/expenses/:id
- DELETE /api/expenses/:id

### Dashboard
- GET /api/dashboard/summary
- GET /api/dashboard/trends
- GET /api/dashboard/breakdown

### Budgets
- GET /api/budgets
- POST /api/budgets
- PATCH /api/budgets/:id
- DELETE /api/budgets/:id

### Insights
- GET /api/insights
- GET /api/insights/anomalies

### Imports
- POST /api/imports/preview
- POST /api/imports/confirm
- GET /api/imports
- GET /api/imports/:id

### Settings
- GET /api/settings
- PATCH /api/settings

You may adjust the endpoints to support a cleaner design, but document the final API.

For CSV imports, make sure preview and confirmation cannot be manipulated to import arbitrary files or records belonging to another user. Use a secure temporary storage or staged-import mechanism with ownership checks, expiration, validation, and limits.

Use MongoDB transactions only if supported by the deployment configuration and required by the selected workflow. Otherwise, implement explicit partial-failure handling.

---

## 10. Frontend Architecture

Use a clean structure such as:

client/
  src/
    app/
    components/
      ui/
      layout/
      dashboard/
      expenses/
      budgets/
      insights/
      imports/
    pages/
    hooks/
    services/
    schemas/
    utils/
    context/
    App.jsx
    main.jsx

Implement reusable components for:

- Buttons.
- Form fields.
- Select menus.
- Dialogs.
- Tables.
- Status badges.
- Metric cards.
- Date and period selectors.
- Charts.
- Loading skeletons.
- Empty states.
- Error states.
- Toast messages.

Keep API requests in a dedicated service layer.

Use consistent error handling for API failures, expired sessions, validation errors, and network errors.

Do not place all application logic inside one large React component.

Use clear component names and avoid unnecessary abstractions.

---

## 11. Validation and Security

At minimum:

- Hash passwords securely.
- Enforce authentication and per-user authorization.
- Validate frontend and backend inputs.
- Protect against mass assignment.
- Prevent cross-user access to expenses, budgets, and imports.
- Restrict upload size and type.
- Validate CSV contents before persistence.
- Handle duplicate records safely.
- Avoid leaking secrets through logs or error responses.
- Configure CORS explicitly.
- Use security headers.
- Apply rate limits to sensitive endpoints.
- Use environment variables for configuration.
- Commit a safe `.env.example`, never a real `.env`.
- Configure `.gitignore` correctly.
- Avoid rendering user-provided HTML unsafely.
- Avoid unsafe dynamic MongoDB filters.
- Validate any return URLs or redirect targets if redirects are supported.

Document security limitations that remain.

---

## 12. Testing Requirements

Do not stop after the application compiles.

### Backend tests
Test at least:

1. Successful registration.
2. Duplicate registration rejection.
3. Successful login.
4. Invalid login rejection.
5. Protected route behavior without authentication.
6. Expense creation.
7. Invalid expense rejection.
8. Expense update and deletion.
9. Cross-user access prevention.
10. Dashboard aggregation accuracy.
11. Budget creation and duplicate-budget rejection.
12. Budget threshold calculations.
13. CSV validation and duplicate handling.
14. Anomaly detection with sufficient and insufficient historical data.
15. Invalid query parameters and malformed request bodies.

### Frontend tests
Test at least:

- Login form validation.
- Expense form validation.
- Dashboard loading and error states.
- Empty expense list.
- Expense creation or update interaction.
- Budget warning display.
- CSV import validation feedback.

### Integration and manual verification
Verify:

- React can communicate with Express.
- Express can read and write to MongoDB.
- Dashboard figures agree with the underlying expense records.
- Changing the selected month updates relevant metrics.
- Authentication protects private data.
- The UI behaves sensibly on mobile.
- Invalid input produces useful errors.
- Major workflows work end to end.

Use an isolated test database. Tests must not modify production or personal data.

Fix test failures and genuine bugs before claiming completion.

If MongoDB or another external service is unavailable, clearly identify which tests could not run. Do not report unexecuted tests as passing.

---

## 13. Code Quality and Engineering Standards

- Use readable, consistent JavaScript.
- Use meaningful variable and function names.
- Keep controllers thin.
- Separate business logic from HTTP handling.
- Prefer reusable functions where they reduce duplication.
- Avoid giant files and deeply nested conditionals.
- Avoid duplicated validation logic.
- Use consistent formatting and linting.
- Use ESLint or a compatible linting setup.
- Keep frontend and backend scripts separate and well documented.
- Use npm scripts for development, testing, linting, and production startup.
- Avoid unused dependencies and dead code.
- Do not disable lint rules globally just to obtain a passing result.
- Do not hide TypeScript or JavaScript errors by weakening checks.
- Add comments where they explain non-obvious decisions, not where the code is self-explanatory.

Use a root-level development command to run both applications concurrently if this can be implemented cleanly.

Provide a health-check endpoint, such as GET /api/health, that reports service status without exposing secrets.

---

## 14. Development Workflow

Follow this sequence.

### Phase 1: Inspect and plan
- Inspect the current workspace.
- Identify existing code, dependencies, and configuration.
- Determine whether a client or server project already exists.
- Avoid accidentally moving, overwriting, or deleting existing source folders.
- Define the application structure and core workflows.
- Identify implementation risks before coding.

### Phase 2: Foundation
- Establish the frontend and backend structure.
- Configure environment variables.
- Configure MongoDB connectivity.
- Add logging, centralized error handling, and validation.
- Implement authentication.

### Phase 3: Core functionality
- Implement expense management.
- Implement dashboard aggregations.
- Implement budget management.
- Implement cost insights.
- Implement CSV import.
- Implement settings.

### Phase 4: UI polish
- Implement the minimalist design system.
- Connect every page to real APIs.
- Add loading, empty, success, and error states.
- Verify responsive behavior and accessibility.

### Phase 5: Verification
- Run linting and automated tests.
- Run the frontend and backend.
- Test major workflows against MongoDB.
- Fix identified defects.
- Verify that dashboard numbers are calculated correctly.
- Review security and authorization boundaries.
- Check for broken routes and nonfunctional controls.

### Phase 6: Documentation and delivery
- Write README.md.
- Provide `.env.example`.
- Provide a sample CSV.
- Document API endpoints.
- Document test commands and results.
- Add screenshots or instructions for capturing them.
- Document Code0 usage.
- Prepare the repository for a public GitHub release.

At the end of each phase, summarize the files changed, implementation decisions, tests executed, and remaining issues.

Do not stop after generating the initial project skeleton. Continue through implementation, testing, and documentation, subject to the available tools and environment.

---

## 15. Mandatory Code0 Usage Documentation

The assessment explicitly requires 3–5 development activities where Code0 was used.

Create a README section titled "AI-Assisted Development: Code0".

Include a table with:

- Development activity.
- Problem being solved.
- How Code0 was used.
- What the developer independently reviewed or tested.
- Final outcome.
- Relevant files or tests.

Suitable activities include:

1. Designing the application architecture and reviewing module boundaries.
2. Implementing and validating expense-management API endpoints.
3. Reviewing MongoDB aggregation logic for dashboard metrics.
4. Debugging authentication or authorization issues.
5. Improving CSV import validation and adding regression tests.

These are examples only. Record actual activities and outcomes, not hypothetical claims.

Do not fabricate Code0 prompts, usage logs, generated code, or independent verification. Leave clearly marked placeholders where the developer must supply genuine evidence.

The developer must be able to explain all code, particularly authentication, database queries, financial calculations, anomaly detection, and CSV processing.

---

## 16. README Requirements

Create a comprehensive but readable README.md containing:

1. Project name and description.
2. Problem statement and intended users.
3. Key features.
4. Screenshots or demonstration link.
5. Technologies used.
6. Architecture diagram using Mermaid.
7. Project folder structure.
8. Prerequisites.
9. Installation instructions.
10. Environment variable configuration.
11. MongoDB setup.
12. Development startup instructions.
13. Production build and startup instructions.
14. Test and lint commands.
15. API endpoint documentation.
16. Sample CSV format.
17. Financial calculation assumptions.
18. Security considerations.
19. Known limitations.
20. Code0 usage documentation covering 3–5 real activities.
21. Future improvements.

The README must be accurate and match the actual implementation.

Do not invent a public repository URL, live deployment URL, screenshots, or demo links.

---

## 17. Environment Configuration

Create `.env.example` with documented placeholders for the configuration actually used, such as:

- PORT
- MONGODB_URI
- JWT_SECRET
- CLIENT_URL
- NODE_ENV

Include other variables only when necessary.

Validate required environment variables at startup and fail with a clear, non-sensitive error message if configuration is missing.

Never commit actual credentials.

---

## 18. GitHub Readiness

Prepare the repository for public release:

- Add a suitable `.gitignore`.
- Include all required source files.
- Exclude `.env`, `node_modules`, build output, and temporary uploads.
- Include a sample CSV without personal or sensitive data.
- Include useful commit-ready documentation.
- Ensure installation works from a clean checkout.
- Check that no credentials or secrets are present.
- Include clear instructions for a reviewer to explore the application.

Do not create a GitHub repository, publish code, push commits, or deploy the app without the developer's explicit authorization and available credentials.

Explain the exact steps needed to create a public repository and push the code if those actions cannot be performed directly.

---

## 19. Acceptance Criteria

The project is complete only when:

- [ ] The React frontend runs.
- [ ] The Express backend runs.
- [ ] MongoDB integration works.
- [ ] Users can register, log in, and access only their own data.
- [ ] Expenses can be created, viewed, updated, and deleted.
- [ ] Dashboard metrics are calculated from actual records.
- [ ] Budgets and thresholds work.
- [ ] Cost insights and anomaly detection work with appropriate data.
- [ ] CSV import validates and persists records safely.
- [ ] Settings are persisted where implemented.
- [ ] API and frontend validation work.
- [ ] Meaningful automated tests are present and executed.
- [ ] Major bugs found during testing are fixed.
- [ ] Linting and production build have been checked.
- [ ] The UI is minimalist, responsive, and consistent.
- [ ] README and setup documentation are complete.
- [ ] Code0 documentation accurately reflects actual usage.
- [ ] Known limitations and unverified checks are disclosed.

If any item cannot be completed, report it explicitly rather than pretending it is finished.

---

## 20. Final Response Required From You

When implementation work is complete, provide a concise engineering handoff containing:

1. Implemented features.
2. Final architecture and key design decisions.
3. Important files created or changed.
4. Commands to install and run the project.
5. Required environment configuration.
6. Automated tests executed and their actual results.
7. Known bugs and remaining limitations.
8. Manual verification steps for the developer.
9. Code0 activities that were genuinely performed and any documentation still requiring evidence.
10. Steps required to publish the repository and deploy the application.

Start by inspecting the current workspace, then proceed with implementation. Make reasonable decisions without repeatedly asking for approval on ordinary engineering details. Ask for clarification only when an essential decision or external credential blocks progress.

**Priority order:** correctness and security → working full-stack features → maintainable architecture → testing → minimalist UI polish → documentation and submission readiness.