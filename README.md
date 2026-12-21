# Schema Chime

Schema Chime is a full-stack API schema and JSON payload change monitoring platform with automated drift alerts. It intercepts silent contract mutations before breaking payloads reach production and notifies you instantly.

**Live Demo:** https://schema-chime.vercel.app

## Tech Stack

React · Tailwind CSS · Java · Spring Boot · PostgreSQL · Spring Security (JWT) · Docker

## Key Features

- **Schema diffing** — detects JSON schema drift in real time
- **User-scoped drift alerts** — alerts scoped per user and endpoint
- **Email notifications** — instant alerts straight to your inbox (live delivery uses Resend's sandbox sender `onboarding@resend.dev` until a custom domain is verified)
- **Rate limiting** — protects against polling abuse
- **Dark / light mode** — polished high-contrast diff studio

## Local Setup

### Backend (`backend/`)

```bash
cd backend
./mvnw spring-boot:run
```

### Frontend (`frontend/`)

```bash
cd frontend
npm install
npm run dev
```
