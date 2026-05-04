# Crypto App Backend

This repository contains the standalone backend API for the Crypto App demo project.

## What's included

- `server.js` — Express server entry point
- `controllers/` — auth, crypto, and user controllers
- `routes/` — API route definitions
- `models/` — Mongoose models for users and crypto data
- `middleware/` — authentication middleware
- `seed.js` — optional seed script
- `.env.example` — example environment variables

## Getting started

1. Install dependencies:

```bash
npm install
```

2. Create a `.env` file at the repo root with the values below:

```env
PORT=5001
MONGO_URI=your_mongodb_connection_string_here
JWT_SECRET=replace-with-a-long-random-secret-string
FRONTEND_URL=http://localhost:5173
NODE_ENV=development
```

3. Start the server locally:

```bash
npm start
```

4. For local development with automatic reload:

```bash
npm run dev
```

## API endpoints

- `POST /api/auth/login`
- `POST /api/auth/register`
- `POST /api/auth/logout`
- `GET /api/users/profile`
- `GET /api/crypto/all`
- `GET /api/crypto/gainers`
- `GET /api/crypto/new`

## Deployment

This backend can be deployed on services like Railway, Render, or any Node.js host.

### Required production env vars

- `MONGO_URI` — MongoDB connection string
- `JWT_SECRET` — strong random secret
- `FRONTEND_URL` — deployed frontend origin
- `PORT` — optional, default is `5001`
- `NODE_ENV=production`

### Notes

- Do not commit `.env` to version control.
- `FRONTEND_URL` must match the deployed frontend URL for CORS.
- In production, the app uses secure auth cookie settings.

## License

This repo is provided for educational/demo use only.
