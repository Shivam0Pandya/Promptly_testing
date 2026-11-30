# Promptly E2E testing with Playwright

This suite exercises the real React frontend and Express/MongoDB backend in a browser. It uses ordinary Playwright tests (no AI agents or agentic testing frameworks).

## Coverage

| ID | Scenario | Technique |
|---|---|---|
| E2E-01 | Register a unique user and log in | Browser UI + real API + database |
| E2E-02 | Reject invalid login credentials | Negative authentication test |
| E2E-03 | Create a workspace after login | End-to-end authenticated workflow |
| E2E-04 | Remove the JWT from `localStorage`, reload, and verify login screen | Session-data-based client-side test |
| E2E-05 | Request protected workspaces without a token and expect HTTP 401 | Unauthorized-access test |
| E2E-06 | Simulate a failed login network request and verify recoverable UI feedback | Network-failure test |

## Prerequisites

- Node.js and npm
- MongoDB reachable using the `MONGO_URI` in `Backend/.env` (prefer a dedicated local test database)
- Backend and frontend dependencies installed

Do not commit or share `.env` files or credentials. Ensure `Backend/.env` has a test-safe `MONGO_URI`, a private `JWT_SECRET`, and `PORT=5000`. The frontend currently calls `http://localhost:5000/api` directly.

## Install

From the repository root:

```bash
npm install
npx playwright install chromium
```

Install app dependencies if they are not already present:

```bash
npm --prefix Backend install
npm --prefix Frontend install
```

## Run

From the repository root:

```bash
npm run test:e2e
```

Open the HTML report:

```bash
npm run test:e2e:report
```

Playwright starts the backend on port 5000 and Vite on port 5173. If either port is already occupied, stop the other process before running the suite. The backend reads `Backend/.env`; the suite does not use the existing Jest `.env.test` because that file is configured for the Jest tests and the application server reads `MONGO_URI`.

## Evidence

The Playwright HTML report includes pass/fail status, traces, screenshots and video for failures. Record the actual terminal summary and report screenshots after running the suite; do not report tests as passing until they have executed successfully.
