# Quick Start Guide

## 1. Start the Database

```bash
docker-compose up -d
```

## 2. Set up Prisma

```bash
bun install
bun run db:generate
bun run db:push
```

## 3. Start the Server

```bash
bun run dev
```

The server will start on http://localhost:3000

## 4. Test the API

### Health Check (No auth required)
```bash
curl http://localhost:3000/health
```

### Create a Product
```bash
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
```

### Get All Products
```bash
curl -H "Authorization: Bearer your-secret-bearer-token-change-this-in-production" \
  http://localhost:3000/api/products
```

### Get Product by ID
```bash
curl -H "Authorization: Bearer your-secret-bearer-token-change-this-in-production" \
  http://localhost:3000/api/products/<product-id>
```

### Update Product Stock
```bash
curl -X PUT http://localhost:3000/api/products/<product-id>/stock \
  -H "Authorization: Bearer your-secret-bearer-token-change-this-in-production" \
  -H "Content-Type: application/json" \
  -d '{"stock": 45}'
```

### Delete Product
```bash
curl -X DELETE http://localhost:3000/api/products/<product-id> \
  -H "Authorization: Bearer your-secret-bearer-token-change-this-in-production"
```

## 5. Manage Database with Prisma Studio

```bash
bun run db:studio
```

This will open a visual database manager at http://localhost:5555

## Authentication

All API endpoints (except `/health`) require a Bearer token in the Authorization header:

```
Authorization: Bearer your-secret-bearer-token-change-this-in-production
```

Change the token in the `.env` file:
```env
BEARER_TOKEN=your-custom-token-here
```

## Architecture

The project follows Clean Architecture with three layers:

- **Domain Layer** (`src/domain/`): Business entities and repository interfaces
- **Infrastructure Layer** (`src/infrastructure/`): Database and repository implementations
- **Presentation Layer** (`src/presentation/`): Controllers, routes, and middlewares

## Useful Commands

- `bun run dev` - Start development server
- `bun run db:generate` - Generate Prisma client
- `bun run db:push` - Sync schema with database
- `bun run db:migrate` - Create and run migrations
- `bun run db:studio` - Open Prisma Studio
- `docker-compose up -d` - Start PostgreSQL
- `docker-compose down` - Stop PostgreSQL
- `docker-compose down -v` - Stop and remove database volume
