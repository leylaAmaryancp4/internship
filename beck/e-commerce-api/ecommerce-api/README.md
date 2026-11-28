# E-commerce API

REST API built with Node.js, Express, PostgreSQL, Prisma, and session-based authentication.

## Requirements

- Node.js 18 or later
- PostgreSQL
- npm

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env` in the project root:

   ```env
   DATABASE_URL="postgresql://user:password@localhost:5432/ecommerce"
   SESSION_SECRET="replace-with-a-long-random-secret"
   PORT=5000
   ```

3. Apply database migrations:

   ```bash
   npx prisma migrate dev
   ```

4. Populate sample data:

   ```bash
   npm run seed
   ```

   The seed clears old demo/test catalog data, then creates real product categories, a 10-item catalog with images, and this admin account:

   ```text
   Email: admin@example.com
   Password: Admin123!
   ```

   Optional env overrides: `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `FRONTEND_ORIGIN`, `NODE_ENV`.

5. Start the API:

   ```bash
   npm run dev
   ```

Use `npm start` for a normal server start. The default base URL is `http://localhost:5000`.

Authentication uses an HTTP-only session cookie. API clients must preserve cookies between login and authenticated requests. New users receive the `customer` role. Admin-only routes require an authenticated user whose role is `admin`.

## Endpoints

### Authentication

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Register. Body: `{ "email", "password" }` |
| POST | `/api/auth/login` | Public | Login. Body: `{ "email", "password" }` |
| GET | `/api/auth/me` | Auth | Get the current user |
| PATCH | `/api/auth/users/:id/role` | Admin | Update role. Body: `{ "role": "customer" }` |

### Products and categories

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/api/products` | Public | List products; optional `?category=Electronics`, `?search=laptop`, `?page=1`, and `?pageSize=10` |
| GET | `/api/products/:id` | Public | Get a product with categories, reviews, `averageRating`, and `reviewCount` |
| POST | `/api/products` | Admin | Create a product |
| PUT | `/api/products/:id` | Admin | Update a product |
| DELETE | `/api/products/:id` | Admin | Delete a product |
| GET | `/api/categories` | Public | List categories |
| GET | `/api/categories/:id` | Public | Get a category |
| POST | `/api/categories` | Admin | Create a category |
| PUT | `/api/categories/:id` | Admin | Update a category |
| DELETE | `/api/categories/:id` | Admin | Delete a category |

### Cart

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/api/cart` | Auth | Get the current user's cart |
| POST | `/api/cart/items` | Auth | Add item. Body includes `productId` and `quantity` |
| PUT | `/api/cart/items/:productId` | Auth | Update item quantity |
| DELETE | `/api/cart/items/:productId` | Auth | Remove an item |

### Orders

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/api/orders/checkout` | Auth | Create an order from the cart with shipping and payment details |
| GET | `/api/orders` | Auth | Customers see their orders; admins see all |
| GET | `/api/orders/:id` | Auth | Get an authorized order |
| PATCH | `/api/orders/:id/status` | Admin | Update status: `pending`, `paid`, `shipped`, `delivered`, or `cancelled` |

Checkout body:

```json
{
  "shippingName": "Jane Doe",
  "shippingAddress": "Main Street 1",
  "shippingCity": "Stockholm",
  "shippingPostalCode": "11122",
  "shippingPhone": "+46701234567",
  "paymentMethod": "card",
  "cardHolderName": "Jane Doe",
  "cardNumber": "4242424242424242"
}
```

`paymentMethod` must be `card` or `cash_on_delivery`. For card payments, `cardHolderName` and `cardNumber` are required. Only the last 4 digits of the card are stored; the full number is never saved. Card checkouts are marked `paid`; cash on delivery stays `pending`.

### Reviews

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/api/products/:id/reviews` | Public | List product reviews |
| POST | `/api/products/:id/reviews` | Auth | Body: `{ "rating": 1-5, "comment": "..." }` |
| DELETE | `/api/reviews/:id` | Auth | Delete your own review or any review as an admin |

A user can review a product only after having a delivered order containing it. The database allows only one review per user and product.

### Bonus features

#### Product search and pagination

`GET /api/products` supports case-insensitive searches across product names and descriptions:

```text
GET /api/products?search=laptop&page=1&pageSize=10
```

The response includes the matching products and pagination metadata:

```json
{
   "items": [],
   "total": 0,
   "page": 1,
   "pageSize": 10
}
```

Each product response includes `averageRating` and `reviewCount`. These values are calculated with a database aggregation query.
GET http://localhost:5000/api/products/2

#### Best-seller report

Admins can request the top 10 products by quantity sold:
Login as admin and send:

```text
GET /api/admin/reports/best-sellers
```
The report is admin-only and uses a SQL `JOIN`, `GROUP BY`, `ORDER BY`, and `LIMIT 10` query.

#### Stock-protected checkout
Checkout protects product stock from concurrent purchases.
Suppose a product has:stock = 1
Two customers attempt to purchase the product at the same time.
Without concurrency protection, both transactions could potentially read:stck = 1
This would cause overselling.

Solution

The checkout transaction locks the relevant product rows using: SELECT ... FOR UPDATE before checking and decrementing stock.
User A → Checkout successful
User B → 409 Conflict
Only one checkout can succeed.
POST http://localhost:5000/api/orders/checkout


## HTTP status codes

| Status | Meaning |
| --- | --- |
| 200 | Successful request |
| 201 | Resource created |
| 400 | Invalid request, validation error, or malformed JSON |
| 401 | Authentication required or invalid credentials |
| 403 | Authenticated but not authorized |
| 404 | Resource or route not found |
| 409 | Conflict, such as duplicate email or review |
| 500 | Unexpected server error |

All API errors are JSON objects with an `error` field:

```json
{
  "error": "You have already reviewed this product"
}
```

## Security

- Database access uses Prisma ORM methods and parameterized raw SQL where row locking and reporting aggregates are required.
- I chose Prisma because it provides strong type-safe database access and catches many schema and query-related issues during development. - Compared with Sequelize, Prisma uses a generated, schema-driven client, which gives clearer validation and developer feedback before the application reaches production.”
- IDs and request values are validated before database operations.
- Authentication uses HTTP-only session cookies.
- Admin operations are protected by authorization middleware.
- `DATABASE_URL` and `SESSION_SECRET` are stored in environment variables.

## Commands

```bash

npm install
# Install dependencies
npm run dev       # Start development server with nodemon
npm start         # Start the server
npm run migrate   # Run Prisma migrations

npx prisma generate
# Generate Prisma Client
npm run seed      # Insert sample categories, products, and admin user
```