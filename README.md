# Aethra — Personal Fitness OS (Monorepo)

## Overview
Aethra is a production-ready, full-stack fitness platform targeted at Indian users. This repository is a monorepo that contains three services: the backend (Node.js + Express + MongoDB), the mobile app (Expo React Native), and an AI microservice (Python + FastAPI + TensorFlow placeholder).

## Tech Stack
- Frontend (mobile): Expo React Native
- Backend: Node.js + Express
- Database: MongoDB (Mongoose)
- AI/ML: Python + FastAPI + TensorFlow (placeholder)
- Real-time: Socket.IO
- Auth: JWT (Access + Refresh tokens)
- Caching: Redis (optional)
- Storage: AWS S3 / Cloudinary (optional)

## Folder Structure
```
aethra/
├── backend/         # Node.js + Express + MongoDB (server code)
├── mobile/          # Expo React Native app
├── ai-service/      # Python FastAPI AI microservice (TensorFlow placeholders)
├── .gitignore
└── README.md
```

## How to run backend
1. Install Node.js (v18+ recommended).
2. Create a `.env` file in `backend/` with at least the following placeholders:

```env
MONGO_URI="your_mongodb_uri_here"
JWT_SECRET="your_jwt_secret_here"
PORT=4000
```

3. From the `backend/` folder, install dependencies and start the server:

```bash
cd aethra/backend
npm install
# start in development (assumes a dev script exists, e.g. nodemon)
npm run dev
```

Notes:
- The backend will expose APIs under `/api/v1/` once implemented.
- Use `npm run start` for production builds (configure as needed).

## How to run mobile (Expo)
1. Install Node.js and Expo CLI (optional globally):

```bash
npm install -g expo-cli
```

2. From the `mobile/` folder, install dependencies and start the Expo dev server:

```bash
cd aethra/mobile
npm install
npx expo start
```

Notes:
- Use `expo run:android` or `expo run:ios` for native builds when ready.
- Store sensitive values (API base URL, tokens) in secure storage on the device.

## How to run ai-service (FastAPI)
1. Install Python 3.9+ and create a virtual environment.

```bash
cd aethra/ai-service
python -m venv .venv
# Windows
.venv\Scripts\activate
# macOS / Linux
source .venv/bin/activate
pip install -r requirements.txt
```

2. Create a `.env` (if needed) with placeholders for any keys.

3. Run the FastAPI dev server (uvicorn):

```bash
uvicorn main:app --reload --port 8000
```

Notes:
- TensorFlow models and inference code should live under `ai-service/models` and `ai-service/services`.
- This service exposes `/ai/...` endpoints to be wired into the main backend or called directly by the mobile app.

## Next steps (recommended)
- Initialize each folder with a starter project (Express app, Expo app, FastAPI app).
- Add linting, formatting, and CI config (ESLint, Prettier, GitHub Actions).
- Add `docker-compose` to orchestrate MongoDB, Redis, and the three services for local development.

---

If you want, I can now initialize each service with starter files (Express scaffold, Expo app, FastAPI app). I will not create code until you confirm.