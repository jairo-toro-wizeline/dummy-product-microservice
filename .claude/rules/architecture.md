# Architecture Guidelines

## Clean Architecture Principles

This project follows Clean Architecture (also known as Hexagonal Architecture or Ports & Adapters) to ensure:
- Independence from frameworks
- Testability
- Independence from UI
- Independence from database
- Separation of concerns

## The Dependency Rule

**Dependencies must point inward** - from outer layers to inner layers, never the reverse.

```
┌─────────────────────────────────────────┐
│         Presentation Layer              │  ← Express, Routes, Controllers
│  (Frameworks & Drivers)                 │
├─────────────────────────────────────────┤
│      Infrastructure Layer               │  ← Prisma, Repositories
│  (Interface Adapters)                   │
├─────────────────────────────────────────┤
│         Domain Layer                    │  ← Entities, Business Rules
│  (Entities & Use Cases)                 │  ← NO external dependencies
└─────────────────────────────────────────┘
```

## Layer Responsibilities

### Domain Layer (`src/domain/`)

**Purpose**: Contains business logic and rules independent of any framework or technology.

**Contents**:
- **Entities** (`entities/`): Core business models
- **Repository Interfaces** (`repositories/`): Contracts for data access
- **Value Objects**: Immutable objects representing domain concepts
- **Domain Services**: Business logic that doesn't belong to entities

**Rules**:
- ZERO dependencies on outer layers
- No imports from infrastructure or presentation
- No framework dependencies
- Pure TypeScript/JavaScript
- Framework-agnostic

**Example**:
```typescript
// src/domain/entities/Product.ts
export interface Product {
  id: string;
  name: string;
  description: string;
  sku: string;
  price: number;
  stock: number;
  minStock: number;
  createdAt: Date;
  updatedAt: Date;
}

// Domain validation logic
export class ProductValidator {
  static validate(product: Partial<Product>): string[] {
    const errors: string[] = [];

    if (!product.name || product.name.trim().length === 0) {
      errors.push('Name is required');
    }

    if (product.price !== undefined && product.price < 0) {
      errors.push('Price must be positive');
    }

    if (product.stock !== undefined && product.stock < 0) {
      errors.push('Stock cannot be negative');
    }

    return errors;
  }
}
```

```typescript
// src/domain/repositories/IProductRepository.ts
import { Product } from '../entities/Product';

export interface IProductRepository {
  findAll(): Promise<Product[]>;
  findById(id: string): Promise<Product | null>;
  findBySku(sku: string): Promise<Product | null>;
  create(product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>): Promise<Product>;
  update(id: string, product: Partial<Product>): Promise<Product>;
  delete(id: string): Promise<void>;
}
```

### Infrastructure Layer (`src/infrastructure/`)

**Purpose**: Implements interfaces defined in the domain layer using specific technologies.

**Contents**:
- **Database** (`database/`): Database configuration (Prisma)
- **Repositories** (`repositories/`): Concrete repository implementations
- **External Services**: Third-party API clients
- **Adapters**: Convert between domain models and external formats

**Rules**:
- Depends on domain layer (implements interfaces)
- Contains all framework-specific code
- Handles technical concerns (database, external APIs)
- Never referenced directly by presentation layer (use interfaces)

**Example**:
```typescript
// src/infrastructure/database/prisma.ts
import { PrismaClient } from '@prisma/client';

export const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error']
});

// Graceful shutdown
process.on('beforeExit', async () => {
  await prisma.$disconnect();
});
```

```typescript
// src/infrastructure/repositories/ProductRepository.ts
import { IProductRepository } from '@/domain/repositories/IProductRepository';
import { Product } from '@/domain/entities/Product';
import { prisma } from '../database/prisma';

export class ProductRepository implements IProductRepository {
  async findAll(): Promise<Product[]> {
    return prisma.product.findMany({
      orderBy: { createdAt: 'desc' }
    });
  }

  async findById(id: string): Promise<Product | null> {
    return prisma.product.findUnique({
      where: { id }
    });
  }

  async findBySku(sku: string): Promise<Product | null> {
    return prisma.product.findUnique({
      where: { sku }
    });
  }

  async create(productData: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>): Promise<Product> {
    return prisma.product.create({
      data: productData
    });
  }

  async update(id: string, productData: Partial<Product>): Promise<Product> {
    return prisma.product.update({
      where: { id },
      data: productData
    });
  }

  async delete(id: string): Promise<void> {
    await prisma.product.delete({
      where: { id }
    });
  }
}
```

### Presentation Layer (`src/presentation/`)

**Purpose**: Handles HTTP requests and responses, routing, and user interaction.

**Contents**:
- **Controllers** (`controllers/`): Handle HTTP requests/responses
- **Routes** (`routes/`): Define API endpoints
- **Middlewares** (`middlewares/`): Express middlewares
- **DTOs** (`dtos/`): Data Transfer Objects for API contracts
- **Validators** (`validators/`): Request validation

**Rules**:
- Depends on domain layer (uses interfaces)
- Thin controllers - delegate to services/repositories
- Handle HTTP concerns only
- Transform between HTTP and domain models
- No business logic in controllers

**Example**:
```typescript
// src/presentation/controllers/ProductController.ts
import { Request, Response } from 'express';
import { IProductRepository } from '@/domain/repositories/IProductRepository';

export class ProductController {
  constructor(private readonly productRepository: IProductRepository) {}

  getAllProducts = async (req: Request, res: Response): Promise<void> => {
    try {
      const products = await this.productRepository.findAll();

      res.json({
        success: true,
        data: products
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to retrieve products'
      });
    }
  };

  getProductById = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const product = await this.productRepository.findById(id);

      if (!product) {
        res.status(404).json({
          success: false,
          error: 'Product not found'
        });
        return;
      }

      res.json({
        success: true,
        data: product
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to retrieve product'
      });
    }
  };

  createProduct = async (req: Request, res: Response): Promise<void> => {
    try {
      const productData = req.body;

      // Validation would happen here or in middleware
      const product = await this.productRepository.create(productData);

      res.status(201).json({
        success: true,
        data: product
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to create product'
      });
    }
  };
}
```

```typescript
// src/presentation/routes/productRoutes.ts
import { Router } from 'express';
import { ProductController } from '../controllers/ProductController';
import { authMiddleware } from '../middlewares/authMiddleware';

export function createProductRoutes(controller: ProductController): Router {
  const router = Router();

  // All routes require authentication
  router.use(authMiddleware);

  router.get('/products', controller.getAllProducts);
  router.get('/products/:id', controller.getProductById);
  router.post('/products', controller.createProduct);
  router.put('/products/:id/stock', controller.updateProductStock);
  router.delete('/products/:id', controller.deleteProduct);

  return router;
}
```

## Dependency Injection

Use constructor-based dependency injection for loose coupling and testability.

### Application Setup

```typescript
// src/app.ts
import express from 'express';
import { ProductRepository } from './infrastructure/repositories/ProductRepository';
import { ProductController } from './presentation/controllers/ProductController';
import { createProductRoutes } from './presentation/routes/productRoutes';
import { errorMiddleware } from './presentation/middlewares/errorMiddleware';

export function createApp() {
  const app = express();

  // Middleware
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Dependency injection
  const productRepository = new ProductRepository();
  const productController = new ProductController(productRepository);

  // Routes
  app.use('/api', createProductRoutes(productController));

  // Error handling
  app.use(errorMiddleware);

  return app;
}
```

### Benefits of DI
- Easy to test (inject mocks)
- Loose coupling
- Clear dependencies
- Single Responsibility Principle
- Open/Closed Principle

## Adding New Features

Follow this workflow when adding new features:

### 1. Domain Layer First
```typescript
// 1. Define entity
// src/domain/entities/Category.ts
export interface Category {
  id: string;
  name: string;
  description?: string;
}

// 2. Define repository interface
// src/domain/repositories/ICategoryRepository.ts
export interface ICategoryRepository {
  findAll(): Promise<Category[]>;
  findById(id: string): Promise<Category | null>;
  create(category: Omit<Category, 'id'>): Promise<Category>;
  // ... other methods
}
```

### 2. Infrastructure Layer
```typescript
// 3. Implement repository
// src/infrastructure/repositories/CategoryRepository.ts
import { ICategoryRepository } from '@/domain/repositories/ICategoryRepository';

export class CategoryRepository implements ICategoryRepository {
  async findAll(): Promise<Category[]> {
    return prisma.category.findMany();
  }
  // ... implement all interface methods
}
```

### 3. Presentation Layer
```typescript
// 4. Create controller
// src/presentation/controllers/CategoryController.ts
export class CategoryController {
  constructor(private readonly repository: ICategoryRepository) {}

  getAllCategories = async (req: Request, res: Response) => {
    // implementation
  };
}

// 5. Create routes
// src/presentation/routes/categoryRoutes.ts
export function createCategoryRoutes(controller: CategoryController) {
  // define routes
}
```

### 4. Wire Everything
```typescript
// 6. Update app.ts
const categoryRepository = new CategoryRepository();
const categoryController = new CategoryController(categoryRepository);
app.use('/api', createCategoryRoutes(categoryController));
```

## Services vs Repositories

### Repositories
- Single responsibility: data access
- CRUD operations only
- One repository per aggregate root
- Implements domain repository interface

### Services (when needed)
- Complex business logic
- Coordination between multiple repositories
- Transactions across multiple entities
- Domain rules that don't fit in entities

```typescript
// src/domain/services/ProductService.ts
export class ProductService {
  constructor(
    private readonly productRepository: IProductRepository,
    private readonly inventoryRepository: IInventoryRepository
  ) {}

  async adjustStock(productId: string, quantity: number): Promise<void> {
    // Complex business logic
    const product = await this.productRepository.findById(productId);

    if (!product) {
      throw new Error('Product not found');
    }

    if (product.stock + quantity < 0) {
      throw new Error('Insufficient stock');
    }

    // Update product and create inventory transaction
    await this.productRepository.update(productId, {
      stock: product.stock + quantity
    });

    await this.inventoryRepository.createTransaction({
      productId,
      quantity,
      type: quantity > 0 ? 'IN' : 'OUT',
      timestamp: new Date()
    });
  }
}
```

## Database Schema Design

### Prisma Schema Best Practices

```prisma
// prisma/schema.prisma
model Product {
  id          String   @id @default(uuid())
  name        String
  description String?
  sku         String   @unique
  price       Decimal  @db.Decimal(10, 2)
  stock       Int      @default(0)
  minStock    Int      @default(0)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([sku])
  @@index([createdAt])
  @@map("products")
}
```

**Guidelines**:
- Use UUID for primary keys
- Add indexes on frequently queried fields
- Use `@map` for table names (snake_case)
- Define constraints (unique, foreign keys)
- Use appropriate column types
- Add timestamps (createdAt, updatedAt)
- Use Decimal for money/precise numbers

## Error Handling Architecture

### Domain Errors
```typescript
// src/domain/errors/DomainError.ts
export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DomainError';
  }
}

export class ProductNotFoundError extends DomainError {
  constructor(id: string) {
    super(`Product with id ${id} not found`);
    this.name = 'ProductNotFoundError';
  }
}

export class InvalidProductDataError extends DomainError {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidProductDataError';
  }
}
```

### Error Middleware
```typescript
// src/presentation/middlewares/errorMiddleware.ts
import { Request, Response, NextFunction } from 'express';
import { DomainError } from '@/domain/errors/DomainError';

export function errorMiddleware(
  error: Error,
  req: Request,
  res: Response,
  next: NextFunction
) {
  // Log error
  console.error(error);

  // Domain errors (400-level)
  if (error instanceof DomainError) {
    res.status(400).json({
      success: false,
      error: error.message
    });
    return;
  }

  // Database errors
  if (error.name === 'PrismaClientKnownRequestError') {
    res.status(400).json({
      success: false,
      error: 'Database operation failed'
    });
    return;
  }

  // Default to 500
  res.status(500).json({
    success: false,
    error: 'Internal server error'
  });
}
```

## Scalability Considerations

### Horizontal Scaling
- Stateless application design
- No in-memory session storage
- Use Redis for shared state if needed
- Database connection pooling

### Vertical Scaling
- Efficient database queries
- Proper indexing
- Query optimization
- Connection limits

### Caching Strategy
```typescript
// When needed, add caching layer
export class CachedProductRepository implements IProductRepository {
  constructor(
    private readonly repository: IProductRepository,
    private readonly cache: ICache
  ) {}

  async findById(id: string): Promise<Product | null> {
    const cached = await this.cache.get(`product:${id}`);
    if (cached) return JSON.parse(cached);

    const product = await this.repository.findById(id);
    if (product) {
      await this.cache.set(`product:${id}`, JSON.stringify(product), 3600);
    }

    return product;
  }
}
```

## Module Organization

```
src/
├── domain/
│   ├── entities/          # Core business models
│   ├── repositories/      # Repository interfaces
│   ├── services/          # Domain services (if needed)
│   ├── errors/            # Domain-specific errors
│   └── value-objects/     # Value objects
├── infrastructure/
│   ├── database/          # Database config
│   ├── repositories/      # Repository implementations
│   └── adapters/          # External service adapters
├── presentation/
│   ├── controllers/       # Request handlers
│   ├── routes/            # Route definitions
│   ├── middlewares/       # Express middlewares
│   ├── dtos/              # Data Transfer Objects
│   └── validators/        # Input validation
├── app.ts                 # Application setup
└── server.ts              # Server initialization
```

## Testing Architecture

- **Unit Tests**: Domain layer (pure business logic)
- **Integration Tests**: Infrastructure layer (repository with real DB)
- **E2E Tests**: Presentation layer (full HTTP requests)

See `testing.md` for detailed testing guidelines.

## Documentation

- Document complex business rules in domain layer
- Document API contracts in presentation layer
- Use JSDoc for public APIs
- Keep README up to date
- Document architectural decisions (ADR)

## Performance Considerations

- Use database indexes wisely
- Implement pagination for large datasets
- Use connection pooling
- Avoid N+1 queries
- Use database transactions appropriately
- Consider caching for frequently accessed data
- Monitor query performance
- Use `select` to fetch only needed fields

```typescript
// Good - Only fetch needed fields
const products = await prisma.product.findMany({
  select: {
    id: true,
    name: true,
    sku: true,
    price: true
  }
});

// Avoid - Fetching all fields when not needed
const products = await prisma.product.findMany();
```
