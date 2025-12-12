# Product Stock Management API

A RESTful microservice for managing product stock inventory built with Bun, Express, Prisma ORM, and PostgreSQL. The application follows Clean Architecture principles with Bearer Token authentication.

## Architecture

This project follows Clean Architecture with three main layers:

### Domain Layer
- **Entities**: Core business models (Product)
- **Repository Interfaces**: Contracts for data access

### Infrastructure Layer
- **Database**: Prisma client configuration
- **Repositories**: Concrete implementations of repository interfaces

### Presentation Layer
- **Controllers**: Handle HTTP requests and responses
- **Routes**: Define API endpoints
- **Middlewares**: Authentication, error handling, etc.

## Tech Stack

- **Runtime**: Bun
- **Framework**: Express
- **Database**: PostgreSQL
- **ORM**: Prisma
- **Language**: TypeScript
- **Containerization**: Docker Compose

## Prerequisites

- [Bun](https://bun.sh) installed (v1.0+)
- [Docker](https://www.docker.com/) and Docker Compose
- Git

## Getting Started

### 1. Clone the repository

```bash
git clone <repository-url>
cd express-server
```

### 2. Install dependencies

```bash
bun install
```

### 3. Set up environment variables

The `.env` file is already created with default values:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/product_stock?schema=public"
PORT=3000
BEARER_TOKEN=your-secret-bearer-token-change-this-in-production
```

**Important**: Change the `BEARER_TOKEN` value in production!

### 4. Start PostgreSQL database

```bash
docker-compose up -d
```

This will start a PostgreSQL container on port 5432.

### 5. Generate Prisma client and run migrations

```bash
bun run db:generate
bun run db:push
```

### 6. Start the development server

```bash
bun run dev
```

The server will start on `http://localhost:3000`

## API Endpoints

All endpoints (except `/health`) require Bearer Token authentication.

### Authentication

Include the Bearer token in the Authorization header:

```
Authorization: Bearer your-secret-bearer-token-change-this-in-production
```

### Health Check

```http
GET /health
```

No authentication required.

### Products

#### Get all products

```http
GET /api/products
Authorization: Bearer <token>
```

#### Get product by ID

```http
GET /api/products/:id
Authorization: Bearer <token>
```

#### Create product

```http
POST /api/products
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Product Name",
  "description": "Product description",
  "sku": "SKU-001",
  "price": 99.99,
  "stock": 100,
  "minStock": 10
}
```

#### Update product stock

```http
PUT /api/products/:id/stock
Authorization: Bearer <token>
Content-Type: application/json

{
  "stock": 50
}
```

#### Delete product

```http
DELETE /api/products/:id
Authorization: Bearer <token>
```

## Example Requests

### Using cURL

```bash
# Health check
curl http://localhost:3000/health

# Get all products
curl -H "Authorization: Bearer your-secret-bearer-token-change-this-in-production" \
  http://localhost:3000/api/products

# Create a product
curl -X POST http://localhost:3000/api/products \
  -H "Authorization: Bearer your-secret-bearer-token-change-this-in-production" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Laptop",
    "description": "Gaming laptop",
    "sku": "LAP-001",
    "price": 1299.99,
    "stock": 50,
    "minStock": 5
  }'

# Update stock
curl -X PUT http://localhost:3000/api/products/<product-id>/stock \
  -H "Authorization: Bearer your-secret-bearer-token-change-this-in-production" \
  -H "Content-Type: application/json" \
  -d '{"stock": 45}'
```

## Available Scripts

- `bun run dev` - Start development server
- `bun run start` - Start production server
- `bun run db:generate` - Generate Prisma client
- `bun run db:migrate` - Run database migrations
- `bun run db:push` - Push schema changes to database
- `bun run db:studio` - Open Prisma Studio (database GUI)

## Database Management

### Prisma Studio

To visually manage your database:

```bash
bun run db:studio
```

This opens a web interface at `http://localhost:5555`

### Migrations

To create a new migration after changing the schema:

```bash
bun run db:migrate
```

## Project Structure

```
express-server/
├── src/
│   ├── domain/
│   │   ├── entities/
│   │   │   └── Product.ts
│   │   └── repositories/
│   │       └── IProductRepository.ts
│   ├── infrastructure/
│   │   ├── database/
│   │   │   └── prisma.ts
│   │   └── repositories/
│   │       └── ProductRepository.ts
│   ├── presentation/
│   │   ├── controllers/
│   │   │   └── ProductController.ts
│   │   ├── middlewares/
│   │   │   ├── authMiddleware.ts
│   │   │   └── errorMiddleware.ts
│   │   └── routes/
│   │       └── productRoutes.ts
│   ├── app.ts
│   └── server.ts
├── prisma/
│   └── schema.prisma
├── docker-compose.yml
├── .env
└── package.json
```

## Error Handling

The API returns consistent error responses:

```json
{
  "success": false,
  "error": "Error message"
}
```

### HTTP Status Codes

- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `409` - Conflict
- `500` - Internal Server Error

## Security

- Bearer Token authentication on all product endpoints
- CORS enabled
- SQL injection protection via Prisma ORM
- Input validation on all endpoints

## Development

### Adding New Features

Following Clean Architecture:

1. Add entities/DTOs in `src/domain/entities/`
2. Define repository interfaces in `src/domain/repositories/`
3. Implement repositories in `src/infrastructure/repositories/`
4. Create controllers in `src/presentation/controllers/`
5. Define routes in `src/presentation/routes/`
6. Wire everything in `src/app.ts`

## Troubleshooting

### Database connection issues

```bash
# Check if PostgreSQL is running
docker-compose ps

# View logs
docker-compose logs postgres

# Restart database
docker-compose restart postgres
```

### Prisma issues

```bash
# Regenerate Prisma client
bun run db:generate

# Reset database
docker-compose down -v
docker-compose up -d
bun run db:push
```

## License

MIT
