# Store App

## 📘 API Documentation (OpenAPI / Swagger)

This project includes a complete API specification using **OpenAPI**.

➡️ The documentation is available in the file:

```
openapi.yaml
```

You can use it with tools like **Swagger UI**, **Postman**, **Insomnia**, or **Redoc** to explore all endpoints, request/response schemas, and authentication flows.

---

## 🚀 Getting Started

These instructions will help you run the project locally on your machine.

### 🔧 Prerequisites

Make sure you have the following installed:

* **Node.js**
* **Docker** and **Docker Compose**
* **npm** or **yarn**

---

## 🧱 Project Setup

### 1️⃣ Clone the repository

```bash
git clone <repository-url>
cd <project-folder>
```

---

### 2️⃣ Environment Variables

Create a `.env` file in the root of the project.

Example:

```env
# Server
PORT=3000
NODE_ENV=development

# Database
DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:5000/auth_db?schema=public"
PORT=3000

# JWT
JWT_SECRET="super-secret-key"
JWT_EXPIRES_IN="1h"

```


---

### 3️⃣ Start Database with Docker

The project uses **PostgreSQL** via Docker.

```bash
docker compose up -d
```

This will start:

* PostgreSQL database

Verify the container is running:

```bash
docker ps
```

---

### 4️⃣ Install Dependencies

```bash
npm install
```

---

### 5️⃣ Prisma Setup

Run database migrations:

```bash
npx prisma migrate deploy
```

(Optional) Generate Prisma Client:

```bash
npx prisma generate
```


---

### Run the Server

Development mode:

```bash
npm run dev
```

Production build:

```bash
npm run build
npm start
```

The server will be available at:

```
http://localhost:3000
```

---

## 🔐 Authentication Overview

The API uses **JWT-based authentication** with:

* **Access Tokens** (short-lived)
* **Refresh Tokens** (long-lived, stored in database)

### Token Flow

1. User signs in → receives `accessToken` + `refreshToken`
2. Access token is sent in `Authorization: Bearer <token>`
3. When access token expires → client calls refresh endpoint
4. Refresh token is rotated and validated against DB

All authentication is **stateless**, except for refresh token persistence.

---

## Endpoints Overview


### Auth

* `POST /auth/signin`
* `POST /auth/refresh`
* `POST /auth/signout`
* `POST /auth/forgot-password`
* `POST /auth/reset-password`

### Protected Routes

* Require `Authorization: Bearer <accessToken>`
* Validated via authentication middleware

---

## 🚪 Sign Out & Session Management

* Sign out **revokes the refresh token** in the database
* Access tokens are not stored and expire naturally
* Password reset revokes **all active refresh tokens** for the user

This ensures:

* Multi-device session safety
* Immediate logout after password change

---

## 🛡️ Security Notes

* Passwords are hashed using **bcrypt**
* Refresh tokens are stored **hashed**
* Reset password tokens are time-limited and hashed
* No sensitive information is leaked in responses

---
