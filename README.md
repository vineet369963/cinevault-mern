# MERN Movie Streaming App

Full-stack MERN project with `backend` and `frontend` folders.

## Structure

- `backend/` — Node.js, Express, and Mongoose API server
- `frontend/` — Frontend application folder (ready for setup)

## Backend Setup

1. Navigate to `backend/` and copy `.env.example` to `.env`:
   ```bash
   cd backend
   cp .env.example .env
   ```
2. Fill in `PORT`, `MONGO_URI`, `JWT_SECRET`, and `TMDB_API_KEY` in `.env`.
3. Install dependencies and start the server:
   ```bash
   npm install
   npm run dev
   ```
