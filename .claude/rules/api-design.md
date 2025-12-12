# API Design Guidelines

## RESTful Principles

### Resource-Based URLs

```
# Good - Resource-oriented
GET    /api/products           # Get all products
GET    /api/products/:id       # Get specific product
POST   /api/products           # Create new product
PUT    /api/products/:id       # Update product (full)
PATCH  /api/products/:id       # Update product (partial)
DELETE /api/products/:id       # Delete product

# Bad - Action-oriented
GET    /api/getProducts
POST   /api/createProduct
POST   /api/deleteProduct/:id
```

### HTTP Methods

Use HTTP methods correctly:

- **GET**: Retrieve resources (safe, idempotent, cacheable)
- **POST**: Create new resources
- **PUT**: Replace entire resource (idempotent)
- **PATCH**: Partial update (idempotent)
- **DELETE**: Remove resource (idempotent)

```typescript
// Good - Proper method usage
router.get('/products', controller.getAllProducts);        // Read
router.get('/products/:id', controller.getProductById);    // Read
router.post('/products', controller.createProduct);        // Create
router.put('/products/:id', controller.updateProduct);     // Full update
router.patch('/products/:id', controller.patchProduct);    // Partial update
router.delete('/products/:id', controller.deleteProduct);  // Delete
```

### Nested Resources

```
# Good - Clear resource hierarchy
GET /api/products/:productId/reviews
GET /api/products/:productId/reviews/:reviewId
POST /api/products/:productId/reviews

# Avoid deep nesting (max 2 levels)
# Bad - Too deep
GET /api/categories/:catId/products/:prodId/reviews/:revId/comments
```

## URL Structure

### Naming Conventions

```
# Good - Plural nouns, lowercase, hyphens
/api/products
/api/product-categories
/api/stock-movements

# Bad
/api/product           # Not plural
/api/Product           # Not lowercase
/api/product_category  # Underscore instead of hyphen
```

### Versioning

```
# Good - Version in URL
/api/v1/products
/api/v2/products

# Or via header
Accept: application/vnd.myapi.v1+json
```

### Filtering, Sorting, Pagination

```
# Good - Query parameters for operations
GET /api/products?category=electronics&minPrice=100&maxPrice=500
GET /api/products?sort=price:asc
GET /api/products?page=2&limit=20

# Implementation
router.get('/products', (req: Request, res: Response) => {
  const {
    category,
    minPrice,
    maxPrice,
    sort,
    page = 1,
    limit = 20
  } = req.query;

  // Build query based on parameters
});
```

## Request/Response Format

### Request Body Structure

```typescript
// Good - POST /api/products
{
  "name": "Laptop",
  "description": "High-performance laptop",
  "sku": "LAP-001",
  "price": 1299.99,
  "stock": 50,
  "minStock": 10
}

// Good - PATCH /api/products/:id
{
  "stock": 45
}

// Good - Nested data
{
  "name": "Product Name",
  "category": {
    "id": "cat-123",
    "name": "Electronics"
  }
}
```

### Response Body Structure

```typescript
// Good - Consistent success response
{
  "success": true,
  "data": {
    "id": "prod-123",
    "name": "Laptop",
    "sku": "LAP-001",
    "price": 1299.99,
    "stock": 50,
    "minStock": 10,
    "createdAt": "2024-12-12T10:00:00Z",
    "updatedAt": "2024-12-12T10:00:00Z"
  }
}

// Good - Collection response with metadata
{
  "success": true,
  "data": [
    { "id": "1", "name": "Product 1" },
    { "id": "2", "name": "Product 2" }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 100,
    "totalPages": 5
  }
}

// Good - Error response
{
  "success": false,
  "error": "Product not found",
  "code": "PRODUCT_NOT_FOUND",
  "timestamp": "2024-12-12T10:00:00Z"
}
```

### Consistent Response Structure

```typescript
// Good - Unified response wrapper
interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  code?: string;
  timestamp?: string;
  pagination?: PaginationInfo;
}

interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// Helper functions
function successResponse<T>(data: T, pagination?: PaginationInfo): ApiResponse<T> {
  return {
    success: true,
    data,
    ...(pagination && { pagination })
  };
}

function errorResponse(error: string, code?: string): ApiResponse {
  return {
    success: false,
    error,
    code,
    timestamp: new Date().toISOString()
  };
}

// Usage
res.json(successResponse(product));
res.status(404).json(errorResponse('Product not found', 'PRODUCT_NOT_FOUND'));
```

## HTTP Status Codes

### Use Appropriate Status Codes

```typescript
// 2xx Success
200 OK              // Successful GET, PUT, PATCH, DELETE
201 Created         // Successful POST (resource created)
204 No Content      // Successful DELETE (no response body)

// 4xx Client Errors
400 Bad Request     // Invalid input/validation error
401 Unauthorized    // Missing or invalid authentication
403 Forbidden       // Authenticated but not authorized
404 Not Found       // Resource doesn't exist
409 Conflict        // Duplicate resource (e.g., unique constraint violation)
422 Unprocessable   // Valid syntax but semantically incorrect
429 Too Many Req    // Rate limit exceeded

// 5xx Server Errors
500 Internal Error  // Generic server error
503 Unavailable     // Service temporarily unavailable
```

### Implementation Examples

```typescript
// 200 OK - Successful retrieval
async getAllProducts(req: Request, res: Response) {
  const products = await productRepository.findAll();
  res.status(200).json(successResponse(products));
}

// 201 Created - Resource created
async createProduct(req: Request, res: Response) {
  const product = await productRepository.create(req.body);
  res.status(201).json(successResponse(product));
}

// 404 Not Found - Resource doesn't exist
async getProductById(req: Request, res: Response) {
  const product = await productRepository.findById(req.params.id);

  if (!product) {
    res.status(404).json(errorResponse('Product not found', 'PRODUCT_NOT_FOUND'));
    return;
  }

  res.status(200).json(successResponse(product));
}

// 400 Bad Request - Validation error
async createProduct(req: Request, res: Response) {
  try {
    const validatedData = CreateProductSchema.parse(req.body);
    const product = await productRepository.create(validatedData);
    res.status(201).json(successResponse(product));
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json(errorResponse('Validation failed', 'VALIDATION_ERROR'));
      return;
    }
    throw error;
  }
}

// 409 Conflict - Duplicate resource
async createProduct(req: Request, res: Response) {
  try {
    const product = await productRepository.create(req.body);
    res.status(201).json(successResponse(product));
  } catch (error) {
    if (error.code === 'P2002') { // Prisma unique constraint error
      res.status(409).json(errorResponse('Product with this SKU already exists', 'DUPLICATE_SKU'));
      return;
    }
    throw error;
  }
}
```

## Error Handling

### Error Response Format

```typescript
// Good - Detailed error response
interface ErrorResponse {
  success: false;
  error: string;           // Human-readable message
  code: string;           // Machine-readable code
  timestamp: string;      // ISO 8601 timestamp
  path?: string;          // Request path
  details?: any;          // Additional error details (validation errors)
}

// Example
{
  "success": false,
  "error": "Validation failed",
  "code": "VALIDATION_ERROR",
  "timestamp": "2024-12-12T10:00:00Z",
  "path": "/api/products",
  "details": [
    {
      "field": "price",
      "message": "Price must be positive"
    },
    {
      "field": "sku",
      "message": "SKU format is invalid"
    }
  ]
}
```

### Error Codes

```typescript
// Define consistent error codes
export const ErrorCodes = {
  // Validation errors (400)
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  INVALID_INPUT: 'INVALID_INPUT',

  // Authentication errors (401)
  UNAUTHORIZED: 'UNAUTHORIZED',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  INVALID_TOKEN: 'INVALID_TOKEN',

  // Authorization errors (403)
  FORBIDDEN: 'FORBIDDEN',
  INSUFFICIENT_PERMISSIONS: 'INSUFFICIENT_PERMISSIONS',

  // Not found errors (404)
  RESOURCE_NOT_FOUND: 'RESOURCE_NOT_FOUND',
  PRODUCT_NOT_FOUND: 'PRODUCT_NOT_FOUND',

  // Conflict errors (409)
  DUPLICATE_RESOURCE: 'DUPLICATE_RESOURCE',
  DUPLICATE_SKU: 'DUPLICATE_SKU',

  // Server errors (500)
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  DATABASE_ERROR: 'DATABASE_ERROR'
} as const;
```

## Pagination

### Cursor-Based Pagination (Recommended for large datasets)

```typescript
// Request
GET /api/products?cursor=prod-123&limit=20

// Response
{
  "success": true,
  "data": [...],
  "pagination": {
    "nextCursor": "prod-143",
    "prevCursor": "prod-103",
    "hasMore": true,
    "limit": 20
  }
}

// Implementation
async function getProducts(cursor?: string, limit: number = 20) {
  const products = await prisma.product.findMany({
    take: limit + 1, // Take one extra to check if more exist
    ...(cursor && {
      skip: 1,
      cursor: { id: cursor }
    }),
    orderBy: { createdAt: 'desc' }
  });

  const hasMore = products.length > limit;
  const data = hasMore ? products.slice(0, -1) : products;

  return {
    data,
    pagination: {
      nextCursor: hasMore ? data[data.length - 1]!.id : null,
      prevCursor: cursor || null,
      hasMore,
      limit
    }
  };
}
```

### Offset-Based Pagination (Simple, works for small datasets)

```typescript
// Request
GET /api/products?page=2&limit=20

// Response
{
  "success": true,
  "data": [...],
  "pagination": {
    "page": 2,
    "limit": 20,
    "total": 150,
    "totalPages": 8,
    "hasNext": true,
    "hasPrev": true
  }
}

// Implementation
async function getProducts(page: number = 1, limit: number = 20) {
  const skip = (page - 1) * limit;

  const [data, total] = await Promise.all([
    prisma.product.findMany({
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' }
    }),
    prisma.product.count()
  ]);

  const totalPages = Math.ceil(total / limit);

  return {
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1
    }
  };
}
```

## Filtering & Sorting

### Query Parameters

```typescript
// Filtering
GET /api/products?category=electronics&minPrice=100&maxPrice=500&inStock=true

// Sorting
GET /api/products?sort=price:asc
GET /api/products?sort=createdAt:desc

// Multiple sort fields
GET /api/products?sort=category:asc,price:desc

// Implementation
interface ProductQuery {
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  sort?: string;
}

async function getProducts(query: ProductQuery) {
  const where: any = {};

  if (query.category) {
    where.category = query.category;
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    where.price = {};
    if (query.minPrice !== undefined) where.price.gte = query.minPrice;
    if (query.maxPrice !== undefined) where.price.lte = query.maxPrice;
  }

  if (query.inStock) {
    where.stock = { gt: 0 };
  }

  const orderBy = parseSort(query.sort);

  return prisma.product.findMany({
    where,
    orderBy
  });
}

function parseSort(sortParam?: string) {
  if (!sortParam) return { createdAt: 'desc' };

  const sorts = sortParam.split(',');
  return sorts.map(sort => {
    const [field, order] = sort.split(':');
    return { [field]: order || 'asc' };
  });
}
```

## Searching

### Full-Text Search

```typescript
// Request
GET /api/products/search?q=laptop&limit=10

// Implementation
async function searchProducts(query: string, limit: number = 10) {
  const products = await prisma.product.findMany({
    where: {
      OR: [
        { name: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } },
        { sku: { contains: query, mode: 'insensitive' } }
      ]
    },
    take: limit,
    orderBy: {
      _relevance: {
        fields: ['name', 'description'],
        search: query,
        sort: 'desc'
      }
    }
  });

  return products;
}
```

## Bulk Operations

### Batch Requests

```typescript
// POST /api/products/batch
{
  "operations": [
    { "action": "create", "data": { "name": "Product 1", ... } },
    { "action": "update", "id": "prod-123", "data": { "stock": 50 } },
    { "action": "delete", "id": "prod-456" }
  ]
}

// Response
{
  "success": true,
  "results": [
    { "success": true, "data": { "id": "prod-789", ... } },
    { "success": true, "data": { "id": "prod-123", ... } },
    { "success": false, "error": "Product not found", "id": "prod-456" }
  ]
}
```

## Caching

### Cache Headers

```typescript
// Cache-Control headers
app.get('/api/products', (req, res) => {
  // Cache for 5 minutes
  res.set('Cache-Control', 'public, max-age=300');

  // Or no cache for dynamic data
  res.set('Cache-Control', 'no-cache, no-store, must-revalidate');

  // Send response
  res.json(products);
});

// ETags for conditional requests
app.get('/api/products/:id', async (req, res) => {
  const product = await getProduct(req.params.id);

  const etag = `"${product.updatedAt.getTime()}"`;
  res.set('ETag', etag);

  if (req.headers['if-none-match'] === etag) {
    res.status(304).end(); // Not Modified
    return;
  }

  res.json(product);
});
```

## Rate Limiting Headers

```typescript
// Include rate limit info in response headers
res.set({
  'X-RateLimit-Limit': '100',
  'X-RateLimit-Remaining': '95',
  'X-RateLimit-Reset': '1640000000'
});
```

## API Documentation

### OpenAPI/Swagger

```typescript
/**
 * @swagger
 * /api/products:
 *   get:
 *     summary: Get all products
 *     tags: [Products]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *         description: Items per page
 *     responses:
 *       200:
 *         description: List of products
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Product'
 */
```

## Health Check Endpoint

```typescript
// GET /health
app.get('/health', async (req, res) => {
  try {
    // Check database connection
    await prisma.$queryRaw`SELECT 1`;

    res.status(200).json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      service: 'product-stock-api',
      version: '1.0.0',
      uptime: process.uptime(),
      database: 'connected'
    });
  } catch (error) {
    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      service: 'product-stock-api',
      database: 'disconnected',
      error: 'Database connection failed'
    });
  }
});
```

## API Best Practices Summary

### Do's
- ✅ Use RESTful resource naming
- ✅ Use appropriate HTTP methods and status codes
- ✅ Provide consistent response structure
- ✅ Include proper error messages
- ✅ Implement pagination for collections
- ✅ Support filtering, sorting, searching
- ✅ Version your API
- ✅ Document your API
- ✅ Implement rate limiting
- ✅ Use proper authentication
- ✅ Return meaningful error codes
- ✅ Include timestamps in responses
- ✅ Use ISO 8601 for dates
- ✅ Support CORS properly
- ✅ Implement health check endpoint

### Don'ts
- ❌ Use verbs in URLs (use nouns)
- ❌ Return inconsistent response formats
- ❌ Expose internal error details
- ❌ Use GET for state-changing operations
- ❌ Return all data without pagination
- ❌ Use vague error messages
- ❌ Break backward compatibility without versioning
- ❌ Ignore HTTP standards
- ❌ Allow unlimited request sizes
- ❌ Return sensitive data unnecessarily
- ❌ Use nested resources too deeply
- ❌ Implement custom authentication (use standards)

## Example Controller with Best Practices

```typescript
import { Request, Response } from 'express';
import { IProductRepository } from '@/domain/repositories/IProductRepository';
import { z } from 'zod';

const CreateProductSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().optional(),
  sku: z.string().regex(/^[A-Z0-9-]+$/),
  price: z.number().positive(),
  stock: z.number().int().min(0),
  minStock: z.number().int().min(0)
});

export class ProductController {
  constructor(private readonly repository: IProductRepository) {}

  // GET /api/products
  getAllProducts = async (req: Request, res: Response): Promise<void> => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;

      const result = await this.repository.findAllPaginated(page, limit);

      res.status(200).json({
        success: true,
        data: result.data,
        pagination: result.pagination
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to retrieve products',
        code: 'INTERNAL_ERROR'
      });
    }
  };

  // GET /api/products/:id
  getProductById = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const product = await this.repository.findById(id);

      if (!product) {
        res.status(404).json({
          success: false,
          error: 'Product not found',
          code: 'PRODUCT_NOT_FOUND'
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: product
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to retrieve product',
        code: 'INTERNAL_ERROR'
      });
    }
  };

  // POST /api/products
  createProduct = async (req: Request, res: Response): Promise<void> => {
    try {
      const validatedData = CreateProductSchema.parse(req.body);
      const product = await this.repository.create(validatedData);

      res.status(201).json({
        success: true,
        data: product
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({
          success: false,
          error: 'Validation failed',
          code: 'VALIDATION_ERROR',
          details: error.errors
        });
        return;
      }

      res.status(500).json({
        success: false,
        error: 'Failed to create product',
        code: 'INTERNAL_ERROR'
      });
    }
  };

  // PATCH /api/products/:id/stock
  updateProductStock = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const { stock } = req.body;

      if (typeof stock !== 'number' || stock < 0) {
        res.status(400).json({
          success: false,
          error: 'Invalid stock value',
          code: 'VALIDATION_ERROR'
        });
        return;
      }

      const product = await this.repository.update(id, { stock });

      res.status(200).json({
        success: true,
        data: product
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to update product stock',
        code: 'INTERNAL_ERROR'
      });
    }
  };

  // DELETE /api/products/:id
  deleteProduct = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;

      await this.repository.delete(id);

      res.status(200).json({
        success: true,
        message: 'Product deleted successfully'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to delete product',
        code: 'INTERNAL_ERROR'
      });
    }
  };
}
```
