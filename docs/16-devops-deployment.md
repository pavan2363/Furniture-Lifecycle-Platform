# Phase 16 — DevOps, Production Deployment & Observability Specification

**Project**: Furniture LifeCycle Platform  
**Target Environments**: Staging & Production  
**Hosting Providers**: Vercel (React Frontend), Render / Railway (Node.js/Express/Socket.IO Backend), MongoDB Atlas (Managed Database)  
**Author**: Antigravity AI Engineering  
**Date**: July 28, 2026  

---

## 1. Production Architecture Overview

```
                      ┌─────────────────────────┐
                      │   Vercel Edge Network   │
                      │  React + Vite Frontend  │
                      └────────────┬────────────┘
                                   │
                    HTTPS REST & WSS WebSockets
                                   │
                                   ▼
                      ┌─────────────────────────┐
                      │ Render / Railway Web    │
                      │ Node.js + Express API   │
                      │   Socket.IO Server      │
                      └────┬──────────────┬─────┘
                           │              │
        Winston JSON Logs  │              │  Mongoose TLS/SSL
        & Sentry Traces    ▼              ▼
                    ┌──────────┐  ┌──────────────┐
                    │ Logtail/ │  │MongoDB Atlas │
                    │ Datadog  │  │ Cluster (AWS)│
                    └──────────┘  └──────────────┘
```

---

## 2. Production Environment Variable Reference Matrix

### Backend Environment Variables (`/server/.env`)

| Variable Name | Required | Example / Description |
| :--- | :--- | :--- |
| `NODE_ENV` | Yes | `production` |
| `PORT` | Yes | `5000` |
| `CLIENT_ORIGIN` | Yes | `https://furniturelifecycle.vercel.app` |
| `MONGO_URI` | Yes | `mongodb+srv://user:pass@cluster.mongodb.net/furniture_lifecycle?retryWrites=true&w=majority` |
| `JWT_SECRET` | Yes | High-entropy 256-bit secret key |
| `RAZORPAY_KEY_ID` | Yes | `rzp_live_xxxxxxxxxxxx` |
| `RAZORPAY_KEY_SECRET` | Yes | Production Razorpay webhook secret |
| `SENTRY_DSN` | Optional | `https://sentry.io/dsn/123456` |
| `LOG_LEVEL` | Optional | `info` (or `debug` in staging) |

### Frontend Environment Variables (`/client/.env`)

| Variable Name | Required | Example / Description |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | Yes | `https://furniture-lifecycle-api.onrender.com/api/v1` |
| `VITE_SOCKET_URL` | Yes | `https://furniture-lifecycle-api.onrender.com` |
| `VITE_RAZORPAY_KEY_ID` | Yes | `rzp_live_xxxxxxxxxxxx` |

---

## 3. MongoDB Atlas Production Security Rules

1. **IP Access Control**:
   - In MongoDB Atlas → Network Access → Add IP Access Entry.
   - For Render/Vercel dynamic egress IPs, allow inbound connections from Render static outbound IPs or secure VPC peering (`0.0.0.0/0` with database authentication enforced).
2. **Database User Permissions**:
   - Least-privilege role: `readWrite` on `furniture_lifecycle` database only.
3. **TLS/SSL Encryption**:
   - Enforce TLS 1.3 encryption in transit (`retryWrites=true&w=majority&ssl=true`).

---

## 4. Render Backend Deployment Configuration (`render.yaml`)

```yaml
services:
  - type: web
    name: furniture-lifecycle-api
    env: node
    region: singapore
    plan: starter
    buildCommand: cd server && npm install
    startCommand: cd server && npm start
    envVars:
      - key: NODE_ENV
        value: production
      - key: PORT
        value: 10000
      - key: CLIENT_ORIGIN
        value: https://furniturelifecycle.vercel.app
```

---

## 5. Vercel Frontend Configuration (`vercel.json`)

```json
{
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

---

## 6. Observability & Health Monitoring

- **Structured Winston Logger**: Emits JSON log streams containing timestamps, log level, process ID, and HTTP route parameters.
- **Sentry Integration**: Captures unhandled 500 exceptions and stack trace telemetry.
- **Health Check Endpoint**: `GET /api/health` returns status, DB state (`connected`), system uptime, memory usage, and release version.
