# ShopWave

A full-stack e-commerce store built with React and Express. Browse products, manage a cart, check out, and track orders — with a full admin panel for product and order management.

## Tech Stack

- **Frontend:** React 19, Vite, React Router v7, Axios
- **Backend:** Node.js, Express 5, JWT authentication, bcryptjs
- **Database:** SQLite (via better-sqlite3)

## Features

- Public product catalog with category filters and product detail pages
- Cart with quantity controls, persisted in localStorage
- Checkout with shipping address and live stock validation
- Order history with status tracking
- Admin panel: full product CRUD (with stock levels) and order status management

## Demo Accounts (seeded on first run)

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@shopwave.com | admin123 |

Register a new account to try the customer shopping flow.

## Local Setup

```bash
cd server
npm install
echo "JWT_SECRET=your_secret_here" > .env
npm start
```

```bash
cd client
npm install
npm run dev
```

Backend runs on port 5007, frontend on Vite's default dev port.
