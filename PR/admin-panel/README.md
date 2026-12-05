# Admin CRUD

A full-stack user management application with role-based access, JWT authentication, Redis-backed refresh sessions, and an admin dashboard for creating, viewing, updating, and deleting users.

## Features

- Admin and regular-user login flows
- Access and refresh token authentication
- Create, read, update, and delete users
- Activate or deactivate accounts
- Search, status filtering, sorting, pagination, and notifications
- Editable user profiles and in-app avatar support
- PostgreSQL persistence with Prisma
- Redis-backed refresh-token rotation
- Docker Compose services for PostgreSQL, MongoDB, and Redis

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS
- **Backend:** Node.js, Express 5
- **Database:** PostgreSQL, Prisma
- **Session storage:** Redis
- **Authentication:** JWT, bcrypt

## Project Structure

```text
admin-crud/
├── Backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   ├── schema.prisma
│   │   └── seed.js
│   └── src/
│       ├── config/
│       ├── middleware/
│       └── modules/
└── frontend/
    ├── src/
    │   ├── api/
    │   └── components/
    └── vite.config.js
```

## Prerequisites

- Node.js 20 or newer
- npm
- Docker and Docker Compose

## Setup

### 1. Start the infrastructure services

From the repository root:

```bash
docker compose up -d
```

PostgreSQL is exposed on port `5433`, Redis on `6379`, and MongoDB on `27017`.

### 2. Configure the backend

Create `Backend/.env`:

```dotenv
PORT=5000
NODE_ENV=development

DATABASE_URL=postgresql://admin_crud:local_postgres_password@localhost:5433/admin_crud

JWT_SECRET=replace-with-a-long-random-secret

REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=local_redis_password

ADMIN_NAME=Administrator
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=change-this-password
```

### 3. Install dependencies and prepare the database

```bash
cd Backend
npm install
npx prisma migrate deploy
node prisma/seed.js
```

The seed command creates or updates the configured administrator account.

### 4. Configure the frontend

Create `frontend/.env`:

```dotenv
VITE_API_URL=http://localhost:5000
```

### 5. Start the application

Run the backend:

```bash
cd Backend
npm run dev
```

In a second terminal, run the frontend:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` and sign in with the administrator credentials from `Backend/.env`.

## Scripts

### Backend

```bash
npm run dev    # Start with nodemon
npm start      # Start normally
```

### Frontend

```bash
npm run dev      # Start the Vite development server
npm run build    # Create a production build
npm run preview  # Preview the production build
```

## API Overview

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/login` | Public | Sign in and create a session |
| `POST` | `/api/auth/refresh` | Public | Rotate the refresh token |
| `POST` | `/api/auth/logout` | Public | Revoke the refresh token |
| `GET` | `/api/auth/me` | Authenticated | Get the current user |
| `PATCH` | `/api/auth/profile` | Authenticated | Update name or avatar |
| `GET` | `/api/users` | Admin | List users |
| `POST` | `/api/users` | Admin | Create a user |
| `GET` | `/api/users/:id` | Admin | Get a user |
| `PUT` | `/api/users/:id` | Admin | Replace a user |
| `PATCH` | `/api/users/:id` | Admin | Partially update a user |
| `DELETE` | `/api/users/:id` | Admin | Delete a user |

## Docker Services

```bash
docker compose ps
docker compose logs -f
docker compose down
```

Add `-v` to `docker compose down` when you also want to remove the PostgreSQL, MongoDB, and Redis data volumes.
