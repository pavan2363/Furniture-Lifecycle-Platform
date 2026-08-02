# Furniture LifeCycle Platform (ReHome Project)

A Java Full Stack (JFS) ready web application built for managing furniture life cycles across four distinct pathways: **Sell**, **Donate**, **Recycle**, and **Dispose**.

---

## 🐬 MySQL Database Architecture & Setup Guide

The platform uses a normalized **MySQL Relational Database** with explicit Primary Keys (`BIGINT UNSIGNED AUTO_INCREMENT` or `VARCHAR(36)`), Foreign Keys, B-Tree Indexes, Unique Constraints, Timestamps, and Soft Delete support.

### 1. Environment Configuration

Create a `.env` file inside the `server/` directory (or edit root `.env`):

```env
# Server Configuration
PORT=5000
NODE_ENV=development
CLIENT_ORIGIN=http://localhost:5173

# MySQL Connection Settings
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=your_mysql_password
MYSQL_DATABASE=rehome_db
MYSQL_CONNECTION_LIMIT=10

# Security Secrets
JWT_SECRET=furniture_lifecycle_jwt_secret_key_2026
JWT_REFRESH_SECRET=furniture_lifecycle_refresh_secret_key_2026
```

---

### 2. Required Environment Variables

| Variable | Description | Default |
| :--- | :--- | :--- |
| `MYSQL_HOST` | MySQL Server Hostname | `localhost` |
| `MYSQL_PORT` | MySQL Server Port | `3306` |
| `MYSQL_USER` | Database Username | `root` |
| `MYSQL_PASSWORD` | Database Password | `""` |
| `MYSQL_DATABASE` | Target Database Name | `rehome_db` |
| `MYSQL_CONNECTION_LIMIT` | Max Pool Connections | `10` |

---

### 3. Automated & Manual Database Initialization

#### Option A: Automated (Recommended)
The server automatically creates the database `rehome_db`, initializes table schemas from `server/src/db/schema.sql`, and seeds initial sample records from `server/src/db/seed.sql` on startup!

#### Option B: Manual Execution via MySQL CLI
```bash
# Login to MySQL
mysql -u root -p

# Execute Schema DDL
mysql -u root -p rehome_db < server/src/db/schema.sql

# Execute Seed DML
mysql -u root -p rehome_db < server/src/db/seed.sql
```

---

### 4. Starting the Server

```bash
# Navigate to server directory
cd server

# Install dependencies
npm install

# Start development server
npm run dev
```

Upon successful startup, the server console will display:

```text
✅ MySQL Connected Successfully
✓ MySQL Connected
✓ Database Ready
✓ Tables Verified
✓ Server Running
```

---

### 5. Verifying Database Connection

To verify that the database connection pool is active and operational:

#### Database Health Endpoint:
```bash
curl http://localhost:5000/api/health/database
```

#### Expected JSON Response:
```json
{
  "status": "connected",
  "database": "MySQL",
  "host": "localhost"
}
```

---

## 🗄️ Relational Database Tables Verified

1. `users`
2. `furniture`
3. `partners`
4. `purchase_requests`
5. `pickup_schedules`
6. `notifications`
7. `reviews`
8. `messages`
9. `conversations`
10. `conversation_participants`
