# Code Style Guide

## General Principles

- Write clean, readable, and maintainable code
- Follow the principle of least surprise
- Prefer clarity over cleverness
- Code should be self-documenting when possible

## TypeScript

### Strict Mode
- Always use TypeScript strict mode (enabled in `tsconfig.json`)
- No implicit `any` types
- Enable `noUncheckedIndexedAccess` for safer array/object access
- Use explicit return types for public functions

### Type Definitions

```typescript
// Good - Explicit types
interface CreateProductDto {
  name: string;
  description: string;
  sku: string;
  price: number;
  stock: number;
  minStock: number;
}

function createProduct(dto: CreateProductDto): Promise<Product> {
  // implementation
}

// Avoid - Implicit any
function createProduct(data) {
  // implementation
}
```

### Interfaces vs Types
- Use `interface` for object shapes that may be extended
- Use `type` for unions, intersections, or primitive aliases
- Be consistent within the same domain

### Null vs Undefined
- Use `undefined` for optional values
- Use `null` only when required by external APIs
- Prefer optional properties over nullable types

```typescript
// Good
interface Product {
  id: string;
  name: string;
  description?: string;  // Optional
}

// Avoid
interface Product {
  id: string;
  name: string;
  description: string | null;
}
```

## Naming Conventions

### Files and Folders
- Use PascalCase for class/component files: `ProductController.ts`
- Use camelCase for utility/function files: `authMiddleware.ts`
- Use kebab-case for multi-word utility files: `error-handler.ts`
- One class per file, file name matches class name

### Variables and Functions
- Use camelCase: `productRepository`, `getAllProducts`
- Use descriptive names: `getUserById` not `getUser`
- Boolean variables should be questions: `isActive`, `hasStock`, `canDelete`
- Avoid abbreviations unless universally known: `dto`, `id`, `url`

### Classes and Interfaces
- Use PascalCase: `ProductController`, `IProductRepository`
- Prefix interfaces with `I` only for repository interfaces
- Use descriptive names that reflect purpose
- DTOs should end with `Dto`: `CreateProductDto`

### Constants
- Use UPPER_SNAKE_CASE for true constants: `MAX_RETRY_ATTEMPTS`
- Use camelCase for configuration objects: `databaseConfig`

### Enums
```typescript
// Good - PascalCase for enum, UPPER_CASE for values
enum ProductStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  DISCONTINUED = 'DISCONTINUED'
}

// Or use const objects for better tree-shaking
const ProductStatus = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
  DISCONTINUED: 'DISCONTINUED'
} as const;
```

## Code Organization

### Import Order
1. External dependencies (node modules)
2. Internal absolute imports (from src/)
3. Relative imports (./...)
4. Types/interfaces imports

```typescript
// External
import express from 'express';
import { PrismaClient } from '@prisma/client';

// Internal
import { Product } from '@/domain/entities/Product';
import { IProductRepository } from '@/domain/repositories/IProductRepository';

// Relative
import { validateProduct } from './validators';

// Types
import type { Request, Response } from 'express';
```

### File Structure
```typescript
// 1. Imports
import { ... } from '...';

// 2. Constants
const MAX_PAGE_SIZE = 100;

// 3. Types/Interfaces
interface ProductQuery {
  page?: number;
  limit?: number;
}

// 4. Main class/function
export class ProductController {
  // implementation
}

// 5. Helper functions (if any)
function validatePagination(query: ProductQuery) {
  // implementation
}
```

## Functions

### Function Length
- Keep functions small and focused (< 30 lines ideally)
- One function should do one thing well
- Extract complex logic into helper functions

### Parameters
- Limit to 3 parameters when possible
- Use object parameters for more than 3 parameters
- Use destructuring for cleaner code

```typescript
// Good
interface CreateProductParams {
  name: string;
  description: string;
  sku: string;
  price: number;
  stock: number;
  minStock: number;
}

function createProduct(params: CreateProductParams) {
  const { name, description, sku, price, stock, minStock } = params;
  // implementation
}

// Avoid
function createProduct(name: string, description: string, sku: string,
                      price: number, stock: number, minStock: number) {
  // implementation
}
```

### Return Early
- Use early returns to reduce nesting
- Handle error cases first

```typescript
// Good
function getProduct(id: string): Product | undefined {
  if (!id) return undefined;
  if (!isValidId(id)) return undefined;

  const product = findProductById(id);
  return product;
}

// Avoid
function getProduct(id: string): Product | undefined {
  if (id) {
    if (isValidId(id)) {
      const product = findProductById(id);
      return product;
    }
  }
  return undefined;
}
```

### Async/Await
- Always use async/await over raw Promises
- Handle errors with try/catch
- Never use `.then()/.catch()` chains

```typescript
// Good
async function getProducts(): Promise<Product[]> {
  try {
    const products = await productRepository.findAll();
    return products;
  } catch (error) {
    logger.error('Failed to get products', error);
    throw new DatabaseError('Failed to retrieve products');
  }
}

// Avoid
function getProducts(): Promise<Product[]> {
  return productRepository.findAll()
    .then(products => products)
    .catch(error => {
      logger.error('Failed to get products', error);
      throw new DatabaseError('Failed to retrieve products');
    });
}
```

## Classes

### Single Responsibility
- Each class should have one clear responsibility
- Keep classes focused and cohesive

### Constructor
- Use constructor for dependency injection
- Initialize dependencies in constructor
- Keep constructor logic minimal

```typescript
export class ProductController {
  constructor(
    private readonly productRepository: IProductRepository,
    private readonly logger: ILogger
  ) {}

  async getAllProducts(req: Request, res: Response) {
    // implementation
  }
}
```

### Method Order
1. Constructor
2. Public methods
3. Private methods

## Comments

### When to Comment
- Complex business logic
- Non-obvious decisions
- Workarounds or hacks (with TODO/FIXME)
- Public API documentation

### When NOT to Comment
- Obvious code
- Redundant information
- Code that can be made self-documenting

```typescript
// Bad - Obvious comment
// Get product by ID
function getProductById(id: string) { ... }

// Good - Explains why, not what
// Using soft delete to maintain order history
function deleteProduct(id: string) {
  return updateProduct(id, { deletedAt: new Date() });
}
```

### Comment Markers
- `TODO`: Work to be done
- `FIXME`: Known bugs or issues
- `NOTE`: Important clarifications
- `HACK`: Temporary workarounds

## Formatting

### Indentation
- Use 2 spaces (configured in TypeScript)
- No tabs

### Line Length
- Maximum 80-100 characters per line
- Break long lines at logical points

### Spacing
- One blank line between methods
- Two blank lines between classes
- No multiple consecutive blank lines
- Space after comma, colon
- Space around operators

### Semicolons
- Always use semicolons (required by TypeScript config)

### Quotes
- Use single quotes for strings: `'hello'`
- Use backticks for template literals: `` `Hello ${name}` ``

### Trailing Commas
- Use trailing commas in multiline arrays/objects
- Helps with cleaner diffs in version control

```typescript
const config = {
  host: 'localhost',
  port: 3000,
  database: 'product_stock',  // Trailing comma
};
```

## Express-Specific

### Request Handlers
```typescript
// Good - Async handler with proper typing
async function getAllProducts(req: Request, res: Response): Promise<void> {
  const products = await productRepository.findAll();
  res.json({ success: true, data: products });
}

// Avoid using 'any' for req/res
function getAllProducts(req: any, res: any) {
  // ...
}
```

### Middleware
```typescript
// Good - Type-safe middleware
const authMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    res.status(401).json({ success: false, error: 'Unauthorized' });
    return;
  }

  next();
};
```

## Prisma-Specific

### Query Patterns
```typescript
// Good - Use Prisma's type-safe query builder
const products = await prisma.product.findMany({
  where: {
    stock: {
      lt: 10
    }
  },
  orderBy: {
    createdAt: 'desc'
  }
});

// Include proper error handling
try {
  const product = await prisma.product.create({
    data: productData
  });
} catch (error) {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    // Handle specific Prisma errors
  }
  throw error;
}
```

## Don'ts

- Don't use `var`, always use `const` or `let`
- Don't use `any` type unless absolutely necessary
- Don't ignore errors or use empty catch blocks
- Don't use magic numbers, define constants
- Don't nest more than 3 levels deep
- Don't mutate function parameters
- Don't use `console.log` in production code (use proper logger)
- Don't commit commented-out code
- Don't use `@ts-ignore` unless absolutely necessary (use `@ts-expect-error` with explanation)
