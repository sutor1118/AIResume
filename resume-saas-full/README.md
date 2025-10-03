# ResumeSaaS — Minimal Runnable Implementation

This is a simplified, runnable implementation of the ResumeSaaS project (frontend + backend).
It's intended for local development and to be easy to deploy to services like Vercel (frontend)
and Render/Heroku (backend). Some features (Stripe, OpenAI, S3, Puppeteer) are optional and
require environment variables / binaries to function.

## Quickstart (local)

### Backend
```bash
cd backend
npm install
# configure environment variables (see .env.example)
npm run dev
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

The frontend expects the backend API base URL in `VITE_API_URL` (.env.local or Vercel env).

## Notes
- This repo keeps files locally (no real S3). Downloads are served from backend static folder.
- OpenAI/Stripe workflow is implemented but requires keys to work.
- PDF conversion uses Puppeteer if available; otherwise a DOCX is still produced.
