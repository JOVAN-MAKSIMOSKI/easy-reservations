# Easy-Reservation

Easy-Reservation is a reservation platform for service-based businesses. The current product scope covers restaurants and barbers, with a TypeScript/Express backend, MongoDB persistence, and a React frontend used to exercise the authentication and reservation flow.

## What It Does

- lets users register, log in, and maintain an authenticated session
- exposes reservation APIs for restaurant and barber workflows
- stores users, availability, and reservations in MongoDB
- includes a minimal frontend for testing the auth flow and protected routes

## Tech Stack

- Frontend: React, TypeScript, Vite, React Router
- Backend: Node.js, Express, TypeScript
- Database: MongoDB with Mongoose
- Authentication: JWT, cookies, Argon2
- Security middleware: Helmet, CORS, rate limiting, Mongo sanitize, XSS clean

## Architecture

```mermaid
flowchart LR
    U[User] --> FE[React Frontend]
    FE --> API[Express API]
    API --> AUTH[JWT + Cookie Auth]
    API --> DB[(MongoDB)]
    API --> RES[Restaurant and Barber Modules]
```

## Project Structure

```text
easy-reservation/
|-- app.ts
|-- server.ts
|-- controllers/
|-- models/
|-- routes/
|-- utils/
|-- scripts/
|-- frontend/
|   |-- src/
|   |-- package.json
|   |-- README.md
|-- package.json
|-- tsconfig.json
```

## Quick Start

### 1. Install dependencies

From the repository root:

```bash
npm install
```

From the frontend folder:

```bash
cd frontend
npm install
```

### 2. Configure environment variables

The backend loads environment variables from `config.env`.

Expected values include:

- `DATABASE`
- `PORT`
- `NODE_ENV`
- `JWT_SIGNTOKEN_SECRET`
- `JWT_SIGNTOKEN_EXPIRESIN`
- `JWT_REFRESHTOKEN_SECRET`
- `JWT_REFRESHTOKEN_EXPIRESIN`
- `JWT_SIGNCOOKIE_EXPIRESIN`
- `JWT_REFRESH_COOKIE_EXPIRESIN`
- `ETH_USERNAME`
- `ETH_PASSWORD`

### 3. Run the backend

From the repository root:

```bash
npm run serve
```

This runs TypeScript in watch mode and starts the compiled backend with Nodemon.

### 4. Run the frontend

From the frontend folder:

```bash
npm run dev
```

The current backend CORS configuration allows the frontend dev server at `http://localhost:5173`.

## Available Scripts

### Root scripts

- `npm run build` compiles the backend TypeScript into `dist/`
- `npm run serve` starts the backend in watch mode for development
- `npm run serve:prod` runs the production-mode backend watcher
- `npm run start:prod` builds and starts `dist/server.js`
- `npm run start` starts `dist/app.js`
- `npm run debug` launches the backend with `ndb`

### Frontend scripts

- `npm run dev` starts the Vite dev server
- `npm run build` creates a production frontend build
- `npm run preview` previews the built frontend locally

## API Overview

Base API path:

```text
/api/v1/easy-reservation
```

Current route groups:

- `/users`
- `/restaurants`
- `/barbers`

## Security and Backend Notes

- Helmet is enabled for HTTP security headers
- Rate limiting is applied under `/api`
- Request bodies are sanitized against NoSQL injection and XSS payloads
- Cookie parsing is enabled before route handling
- Global error handling is centralized through the custom `AppError` flow

## Documentation

- [frontend/README.md](frontend/README.md)

## Current Focus

- authentication and session flow
- restaurant and barber reservation flows
- connecting frontend and backend into a smoother full-stack experience
- improving UX/UI while keeping the codebase maintainable and secure

## Notes

- The frontend and backend are currently run as separate dev servers.
- The long-term project direction is to keep frontend and backend served from the same site in production to avoid cookie `SameSite=Lax` issues.
