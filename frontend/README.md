# Frontend (Vite + React + TypeScript)

This is a minimal frontend scaffold for the Easy-Reservation project.

Quick start:

1. cd frontend
2. npm install
3. copy `.env.example` to `.env` and set `VITE_API_URL` to `http://127.0.0.1:3000/api/v1/easy-reservation` (adjust port if your backend is different)
4. npm run dev

Notes:
- The frontend uses fetch with `credentials: 'include'` to allow sending httpOnly cookies for refresh tokens.
- The login/register pages are minimal and intended for testing the backend auth flow.
