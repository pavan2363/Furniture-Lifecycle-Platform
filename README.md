# Furniture LifeCycle Platform

A comprehensive platform designed for the full lifecycle of furniture — going beyond buying & selling to enable verified donations to NGOs, material recycling, and eco-friendly disposal with a single decision point: **"What do I do with this furniture?"**

---

## 🌟 Core Pillars

1. **Buy & Sell**: Connect buyers and sellers with transparent condition details and safe escrow/pickup options.
2. **Verified Donation**: Match usable furniture directly with verified NGOs, including tax-receipt generation and pickup scheduling.
3. **Recycling Channel**: Connect items suitable for raw material extraction (wood, metal, foam) with certified recycling partners.
4. **Responsible Disposal**: Provide certified eco-disposal services to eliminate landfill waste.

---

## 🛠 Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React, Vite, Tailwind CSS, Lucide Icons |
| **Backend** | Node.js, Express, Cors, dotenv, Nodemon |
| **Database** | MongoDB Atlas + Mongoose (configured for upcoming phases) |
| **AI Service** | Python, FastAPI placeholder (for future AI condition detection) |

---

## 📁 Repository Structure

```
Furniture LifeCycle/
├── .agents/
│   └── AGENTS.md        # AI Agent Rules and Engineering Standards
├── client/              # React + Vite + Tailwind CSS Frontend
├── server/              # Node.js + Express Backend API
├── ai-service/          # Python + FastAPI Service Placeholder
├── .env.example         # Shared monorepo environment template
├── package.json         # Unified monorepo script runner
└── README.md            # Platform overview & setup documentation
```

---

## 🚀 Quick Start

### Prerequisites

- **Node.js**: v18.x or higher
- **npm**: v9.x or higher

### Installation

Install dependencies across root, client, and server with a single command:

```bash
npm run install:all
```

Or manually:
```bash
npm install
cd client && npm install
cd ../server && npm install
```

### Running Locally

Start both client (`http://localhost:5173`) and server (`http://localhost:5000`) concurrently:

```bash
npm run dev
```

Individual service commands:
- **Client only**: `npm run dev:client`
- **Server only**: `npm run dev:server`

### Verification

- **Frontend UI**: [http://localhost:5173](http://localhost:5173)
- **API Health Check**: [http://localhost:5000/api/health](http://localhost:5000/api/health)
