# Best Practices

## General Development Principles

### SOLID Principles

#### Single Responsibility Principle (SRP)
Each class/function should have one reason to change.

```typescript
// Bad - Multiple responsibilities
class ProductManager {
  createProduct(data) { }
  sendEmail(product) { }
  generateReport() { }
  logActivity() { }
}

// Good - Single responsibility
class ProductRepository {
  create(data) { }
  findById(id) { }
}

class EmailService {
  sendProductNotification(product) { }
}

class ReportGenerator {
  generateProductReport() { }
}
```

#### Open/Closed Principle
Open for extension, closed for modification.

```typescript
// Good - Use interfaces for extensibility
interface IPriceCalculator {
  calculate(product: Product): number;
}

class StandardPriceCalculator implements IPriceCalculator {
  calculate(product: Product): number {
    return product.price;
  }
}

class DiscountPriceCalculator implements IPriceCalculator {
  constructor(private discountRate: number) {}

  calculate(product: Product): number {
    return product.price * (1 - this.discountRate);
  }
}
```

#### Liskov Substitution Principle
Derived classes must be substitutable for their base classes.

```typescript
interface IRepository<T> {
  findById(id: string): Promise<T | null>;
  create(data: Omit<T, 'id'>): Promise<T>;
}

// Both implementations can be used interchangeably
class ProductRepository implements IRepository<Product> { }
class CategoryRepository implements IRepository<Category> { }
```

#### Interface Segregation Principle
Don't force clients to depend on interfaces they don't use.

```typescript
// Bad - Fat interface
interface IProductRepository {
  findAll(): Promise<Product[]>;
  findById(id: string): Promise<Product | null>;
  generateReport(): Promise<string>;
  sendEmail(): Promise<void>;
}

// Good - Segregated interfaces
interface IProductReader {
  findAll(): Promise<Product[]>;
  findById(id: string): Promise<Product | null>;
}

interface IProductWriter {
  create(product: Product): Promise<Product>;
  update(id: string, product: Product): Promise<Product>;
}
```

#### Dependency Inversion Principle
Depend on abstractions, not concretions.

```typescript
// Good - Depend on interface, not implementation
class ProductController {
  constructor(private readonly repository: IProductRepository) {}
}

// Bad - Depend on concrete class
class ProductController {
  constructor(private readonly repository: ProductRepository) {}
}
```

### DRY (Don't Repeat Yourself)

```typescript
// Bad - Repeated validation logic
function createProduct(data) {
  if (!data.name) throw new Error('Name required');
  if (!data.sku) throw new Error('SKU required');
  if (data.price < 0) throw new Error('Invalid price');
  // create logic
}

function updateProduct(id, data) {
  if (!data.name) throw new Error('Name required');
  if (!data.sku) throw new Error('SKU required');
  if (data.price < 0) throw new Error('Invalid price');
  // update logic
}

// Good - Reusable validation
function validateProductData(data: ProductData): void {
  if (!data.name) throw new Error('Name required');
  if (!data.sku) throw new Error('SKU required');
  if (data.price < 0) throw new Error('Invalid price');
}

function createProduct(data) {
  validateProductData(data);
  // create logic
}

function updateProduct(id, data) {
  validateProductData(data);
  // update logic
}
```

### KISS (Keep It Simple, Stupid)

```typescript
// Bad - Overcomplicated
function isLowStock(product: Product): boolean {
  return product.stock < product.minStock ? true : false;
}

// Good - Simple
function isLowStock(product: Product): boolean {
  return product.stock < product.minStock;
}
```

### YAGNI (You Aren't Gonna Need It)

Don't add functionality until it's needed. Avoid:
- Adding features "just in case"
- Over-engineering solutions
- Creating abstractions before needed
- Building for hypothetical future requirements

## Error Handling

### Always Handle Errors

```typescript
// Bad - Unhandled errors
async function getProduct(id: string) {
  const product = await productRepository.findById(id);
  return product;
}

// Good - Proper error handling
async function getProduct(id: string): Promise<Product> {
  try {
    const product = await productRepository.findById(id);

    if (!product) {
      throw new ProductNotFoundError(id);
    }

    return product;
  } catch (error) {
    if (error instanceof ProductNotFoundError) {
      throw error;
    }
    logger.error('Error fetching product', { id, error });
    throw new DatabaseError('Failed to retrieve product');
  }
}
```

### Use Custom Error Classes

```typescript
// Good - Specific error types
class ProductNotFoundError extends Error {
  constructor(id: string) {
    super(`Product ${id} not found`);
    this.name = 'ProductNotFoundError';
  }
}

class InvalidProductDataError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidProductDataError';
  }
}

// Usage
try {
  const product = await getProduct(id);
} catch (error) {
  if (error instanceof ProductNotFoundError) {
    return res.status(404).json({ error: error.message });
  }
  throw error;
}
```

### Never Swallow Errors

```typescript
// Bad - Silent failure
try {
  await dangerousOperation();
} catch (error) {
  // Ignoring error
}

// Good - Log and/or re-throw
try {
  await dangerousOperation();
} catch (error) {
  logger.error('Operation failed', error);
  throw new OperationError('Failed to complete operation', { cause: error });
}
```

## Async/Await Best Practices

### Always Use Try/Catch with Async

```typescript
// Bad
async function fetchData() {
  const data = await fetch('/api/data');
  return data;
}

// Good
async function fetchData() {
  try {
    const data = await fetch('/api/data');
    return data;
  } catch (error) {
    logger.error('Fetch failed', error);
    throw new FetchError('Failed to fetch data');
  }
}
```

### Parallel Execution When Possible

```typescript
// Bad - Sequential (slower)
const product = await getProduct(id);
const category = await getCategory(categoryId);
const stock = await getStock(id);

// Good - Parallel (faster)
const [product, category, stock] = await Promise.all([
  getProduct(id),
  getCategory(categoryId),
  getStock(id)
]);
```

### Handle Promise Rejections

```typescript
// Bad - Unhandled rejection
Promise.reject(new Error('Something failed'));

// Good - Handled
Promise.reject(new Error('Something failed'))
  .catch(error => {
    logger.error('Promise rejected', error);
  });

// Better - Use async/await
try {
  await someAsyncOperation();
} catch (error) {
  logger.error('Operation failed', error);
}
```

## Database Best Practices

### Use Transactions for Multiple Operations

```typescript
// Good - Transactional consistency
async function transferStock(fromProductId: string, toProductId: string, quantity: number) {
  return await prisma.$transaction(async (tx) => {
    const fromProduct = await tx.product.update({
      where: { id: fromProductId },
      data: { stock: { decrement: quantity } }
    });

    const toProduct = await tx.product.update({
      where: { id: toProductId },
      data: { stock: { increment: quantity } }
    });

    return { fromProduct, toProduct };
  });
}
```

### Avoid N+1 Queries

```typescript
// Bad - N+1 query problem
const products = await prisma.product.findMany();
for (const product of products) {
  const category = await prisma.category.findUnique({
    where: { id: product.categoryId }
  });
  console.log(category.name);
}

// Good - Use includes/joins
const products = await prisma.product.findMany({
  include: {
    category: true
  }
});
products.forEach(product => {
  console.log(product.category.name);
});
```

### Use Pagination for Large Datasets

```typescript
// Good - Paginated results
async function getProducts(page: number = 1, limit: number = 20) {
  const skip = (page - 1) * limit;

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' }
    }),
    prisma.product.count()
  ]);

  return {
    data: products,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
}
```

### Select Only Required Fields

```typescript
// Bad - Fetching unnecessary data
const products = await prisma.product.findMany();

// Good - Select specific fields
const products = await prisma.product.findMany({
  select: {
    id: true,
    name: true,
    price: true,
    stock: true
  }
});
```

## Input Validation

### Validate at Boundaries

```typescript
// Good - Validate incoming data
import { z } from 'zod';

const CreateProductSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().optional(),
  sku: z.string().regex(/^[A-Z0-9-]+$/),
  price: z.number().positive(),
  stock: z.number().int().min(0),
  minStock: z.number().int().min(0)
});

async function createProduct(req: Request, res: Response) {
  try {
    const validatedData = CreateProductSchema.parse(req.body);
    const product = await productRepository.create(validatedData);
    res.status(201).json({ success: true, data: product });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({
        success: false,
        errors: error.errors
      });
      return;
    }
    throw error;
  }
}
```

### Sanitize User Input

```typescript
// Good - Sanitize before use
function sanitizeSearchQuery(query: string): string {
  return query
    .trim()
    .replace(/[<>]/g, '') // Remove HTML tags
    .slice(0, 100); // Limit length
}

async function searchProducts(req: Request, res: Response) {
  const query = sanitizeSearchQuery(req.query.q as string);
  const products = await productRepository.search(query);
  res.json({ success: true, data: products });
}
```

## Logging

### Use Structured Logging

```typescript
// Bad
console.log('Product created');
console.log('Product:', product);

// Good - Structured logging
logger.info('Product created', {
  productId: product.id,
  sku: product.sku,
  userId: req.user.id,
  timestamp: new Date().toISOString()
});
```

### Log Levels

```typescript
// Use appropriate log levels
logger.debug('Detailed debugging info'); // Development only
logger.info('Important business events'); // Informational
logger.warn('Warning but recoverable'); // Warnings
logger.error('Error occurred', { error }); // Errors
logger.fatal('System is unusable'); // Critical
```

### Don't Log Sensitive Data

```typescript
// Bad - Logging sensitive data
logger.info('User login', {
  username: user.username,
  password: user.password, // NEVER!
  token: user.token // NEVER!
});

// Good - Log only safe data
logger.info('User login', {
  userId: user.id,
  username: user.username,
  timestamp: new Date().toISOString()
});
```

## Environment Configuration

### Use Environment Variables

```typescript
// Good - Environment-based config
const config = {
  port: parseInt(process.env.PORT || '3000'),
  database: {
    url: process.env.DATABASE_URL,
    poolSize: parseInt(process.env.DB_POOL_SIZE || '10')
  },
  auth: {
    bearerToken: process.env.BEARER_TOKEN
  },
  environment: process.env.NODE_ENV || 'development'
};

// Validate required variables on startup
function validateConfig() {
  const required = ['DATABASE_URL', 'BEARER_TOKEN'];

  for (const key of required) {
    if (!process.env[key]) {
      throw new Error(`Missing required environment variable: ${key}`);
    }
  }
}

validateConfig();
```

### Never Commit Secrets

```typescript
// Bad - Hardcoded secrets
const API_KEY = 'sk_live_abc123'; // NEVER!

// Good - Use environment variables
const API_KEY = process.env.API_KEY;

// Ensure .env is in .gitignore
// Create .env.example with dummy values
```

## Code Organization

### Group Related Functions

```typescript
// Good - Related functions grouped
export class ProductService {
  // CRUD operations
  async create(data: ProductData) { }
  async findById(id: string) { }
  async update(id: string, data: ProductData) { }
  async delete(id: string) { }

  // Business operations
  async checkLowStock() { }
  async reorderProducts() { }

  // Private helpers
  private validate(data: ProductData) { }
  private calculateReorderQuantity(product: Product) { }
}
```

### Extract Magic Numbers

```typescript
// Bad - Magic numbers
if (product.stock < 10) {
  notifyLowStock();
}
if (order.total > 1000) {
  applyDiscount();
}

// Good - Named constants
const LOW_STOCK_THRESHOLD = 10;
const BULK_ORDER_THRESHOLD = 1000;

if (product.stock < LOW_STOCK_THRESHOLD) {
  notifyLowStock();
}
if (order.total > BULK_ORDER_THRESHOLD) {
  applyDiscount();
}
```

## Performance

### Use Efficient Data Structures

```typescript
// Bad - Array lookup O(n)
const products = [...];
const product = products.find(p => p.id === id);

// Good - Map lookup O(1)
const productsMap = new Map(products.map(p => [p.id, p]));
const product = productsMap.get(id);
```

### Avoid Premature Optimization

```typescript
// Don't optimize until you have proof it's needed
// First: Make it work
// Second: Make it right
// Third: Make it fast (if needed)

// Profile and measure before optimizing
console.time('operation');
await expensiveOperation();
console.timeEnd('operation');
```

### Cache Expensive Operations

```typescript
// Good - Cache frequently accessed data
class ProductCache {
  private cache = new Map<string, Product>();
  private readonly TTL = 5 * 60 * 1000; // 5 minutes

  async get(id: string): Promise<Product | null> {
    const cached = this.cache.get(id);
    if (cached) return cached;

    const product = await productRepository.findById(id);
    if (product) {
      this.cache.set(id, product);
      setTimeout(() => this.cache.delete(id), this.TTL);
    }

    return product;
  }
}
```

## Testing Best Practices

### Write Testable Code

```typescript
// Bad - Hard to test
function processOrder() {
  const db = new Database();
  const email = new EmailService();
  const payment = new PaymentService();
  // ... implementation
}

// Good - Easy to test with DI
function processOrder(
  db: IDatabase,
  email: IEmailService,
  payment: IPaymentService
) {
  // ... implementation
}
```

### Use Test Factories

```typescript
// Good - Reusable test data factory
export function createTestProduct(overrides = {}) {
  return {
    id: 'test-id',
    name: 'Test Product',
    sku: 'TEST-001',
    price: 99.99,
    stock: 100,
    minStock: 10,
    ...overrides
  };
}

// Usage
it('should update product', () => {
  const product = createTestProduct({ stock: 5 });
  // test logic
});
```

## Git Best Practices

### Commit Messages

```
# Good commit messages
feat: add product stock update endpoint
fix: resolve duplicate SKU validation error
refactor: extract validation logic to separate module
docs: update API documentation for product endpoints
test: add integration tests for product repository

# Bad commit messages
"update stuff"
"fix bug"
"changes"
```

### Branch Naming

```
# Good branch names
feature/add-product-categories
fix/stock-validation-error
refactor/repository-pattern
hotfix/security-vulnerability

# Bad branch names
"my-branch"
"test"
"updates"
```

### Keep Commits Atomic

- One logical change per commit
- Should be possible to revert independently
- Should not break the build

## Documentation

### Self-Documenting Code

```typescript
// Bad - Needs comments to understand
function calc(p: Product, q: number): number {
  return p.price * q * 0.9; // What's 0.9?
}

// Good - Self-explanatory
const BULK_DISCOUNT_RATE = 0.9;

function calculateBulkOrderPrice(product: Product, quantity: number): number {
  return product.price * quantity * BULK_DISCOUNT_RATE;
}
```

### JSDoc for Public APIs

```typescript
/**
 * Retrieves a product by its unique identifier
 * @param id - The unique product identifier
 * @returns The product if found, null otherwise
 * @throws {DatabaseError} If database connection fails
 */
async function findProductById(id: string): Promise<Product | null> {
  // implementation
}
```

## Code Review Checklist

- [ ] Code follows style guide
- [ ] Tests are included and passing
- [ ] No hardcoded values or secrets
- [ ] Error handling is comprehensive
- [ ] Input validation is present
- [ ] No obvious security vulnerabilities
- [ ] Performance is acceptable
- [ ] Code is readable and maintainable
- [ ] Dependencies are necessary
- [ ] Documentation is updated

## Common Anti-Patterns to Avoid

### God Object
```typescript
// Bad - Does everything
class ApplicationManager {
  handleProducts() { }
  handleUsers() { }
  handleOrders() { }
  handlePayments() { }
  handleNotifications() { }
}

// Good - Separate responsibilities
class ProductManager { }
class UserManager { }
class OrderManager { }
```

### Callback Hell
```typescript
// Bad - Nested callbacks
getData(function(a) {
  getMoreData(a, function(b) {
    getEvenMoreData(b, function(c) {
      // ...
    });
  });
});

// Good - Async/await
const a = await getData();
const b = await getMoreData(a);
const c = await getEvenMoreData(b);
```

### Tight Coupling
```typescript
// Bad - Tightly coupled
class OrderService {
  process() {
    const emailService = new EmailService();
    emailService.send();
  }
}

// Good - Loose coupling via DI
class OrderService {
  constructor(private emailService: IEmailService) {}

  process() {
    this.emailService.send();
  }
}
```
