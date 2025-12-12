# Testing Guidelines

## Testing Philosophy

- Tests are first-class code - apply the same standards as production code
- Write tests that give confidence in your code
- Test behavior, not implementation details
- Tests should be readable and maintainable
- Failing tests should clearly indicate what went wrong

## Testing Pyramid

Follow the testing pyramid approach:
1. **Unit Tests** (70%) - Fast, isolated, focused
2. **Integration Tests** (20%) - Test component interactions
3. **E2E Tests** (10%) - Test complete user flows

## Test Structure

### Naming Convention

```typescript
// File naming: [name].test.ts or [name].spec.ts
// ProductRepository.test.ts
// ProductController.spec.ts

// Test naming: describe/it pattern
describe('ProductRepository', () => {
  describe('findAll', () => {
    it('should return all products', async () => {
      // test implementation
    });

    it('should return empty array when no products exist', async () => {
      // test implementation
    });

    it('should throw error when database is unavailable', async () => {
      // test implementation
    });
  });
});
```

### Arrange-Act-Assert Pattern

```typescript
it('should create a new product', async () => {
  // Arrange - Set up test data and dependencies
  const productData = {
    name: 'Test Product',
    sku: 'TEST-001',
    price: 99.99,
    stock: 100,
    minStock: 10
  };
  const repository = new ProductRepository(mockPrisma);

  // Act - Execute the function being tested
  const result = await repository.create(productData);

  // Assert - Verify the outcome
  expect(result).toBeDefined();
  expect(result.name).toBe(productData.name);
  expect(result.sku).toBe(productData.sku);
});
```

## Unit Tests

### What to Test
- Business logic in domain entities
- Repository methods
- Service methods
- Utility functions
- Validation logic

### Mocking Dependencies

```typescript
// Mock external dependencies
const mockPrisma = {
  product: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  }
};

describe('ProductRepository', () => {
  let repository: ProductRepository;

  beforeEach(() => {
    repository = new ProductRepository(mockPrisma as any);
    jest.clearAllMocks();
  });

  it('should find product by id', async () => {
    const mockProduct = {
      id: '1',
      name: 'Test Product',
      sku: 'TEST-001',
      price: 99.99,
      stock: 100,
      minStock: 10
    };

    mockPrisma.product.findUnique.mockResolvedValue(mockProduct);

    const result = await repository.findById('1');

    expect(mockPrisma.product.findUnique).toHaveBeenCalledWith({
      where: { id: '1' }
    });
    expect(result).toEqual(mockProduct);
  });
});
```

### Testing Error Conditions

```typescript
it('should throw error when product not found', async () => {
  mockPrisma.product.findUnique.mockResolvedValue(null);

  await expect(repository.findById('invalid-id'))
    .rejects
    .toThrow('Product not found');
});

it('should handle database errors gracefully', async () => {
  mockPrisma.product.findMany.mockRejectedValue(
    new Error('Database connection failed')
  );

  await expect(repository.findAll())
    .rejects
    .toThrow('Database connection failed');
});
```

### Testing Async Code

```typescript
// Always use async/await in tests
it('should create product asynchronously', async () => {
  const productData = { name: 'Test', sku: 'TEST-001' };

  mockPrisma.product.create.mockResolvedValue(productData);

  const result = await repository.create(productData);

  expect(result).toEqual(productData);
});

// Test promise rejections
it('should reject with error', async () => {
  mockPrisma.product.create.mockRejectedValue(
    new Error('Validation failed')
  );

  await expect(repository.create({}))
    .rejects
    .toThrow('Validation failed');
});
```

## Integration Tests

### Database Integration Tests

```typescript
// Use test database for integration tests
describe('ProductRepository Integration', () => {
  let prisma: PrismaClient;
  let repository: ProductRepository;

  beforeAll(async () => {
    // Set up test database
    prisma = new PrismaClient({
      datasources: {
        db: {
          url: process.env.TEST_DATABASE_URL
        }
      }
    });
    repository = new ProductRepository(prisma);
  });

  beforeEach(async () => {
    // Clean database before each test
    await prisma.product.deleteMany();
  });

  afterAll(async () => {
    // Disconnect after all tests
    await prisma.$disconnect();
  });

  it('should create and retrieve product from database', async () => {
    const productData = {
      name: 'Integration Test Product',
      description: 'Test description',
      sku: 'INT-TEST-001',
      price: 99.99,
      stock: 100,
      minStock: 10
    };

    // Create product
    const created = await repository.create(productData);
    expect(created.id).toBeDefined();

    // Retrieve product
    const retrieved = await repository.findById(created.id);
    expect(retrieved).toBeDefined();
    expect(retrieved?.name).toBe(productData.name);
  });
});
```

### API Integration Tests

```typescript
import request from 'supertest';
import { createApp } from '../app';

describe('Product API Integration', () => {
  let app: Express;
  let authToken: string;

  beforeAll(() => {
    app = createApp();
    authToken = process.env.BEARER_TOKEN || 'test-token';
  });

  beforeEach(async () => {
    // Clean database
    await prisma.product.deleteMany();
  });

  describe('POST /api/products', () => {
    it('should create a new product', async () => {
      const productData = {
        name: 'API Test Product',
        description: 'Test description',
        sku: 'API-TEST-001',
        price: 99.99,
        stock: 100,
        minStock: 10
      };

      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${authToken}`)
        .send(productData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toMatchObject({
        name: productData.name,
        sku: productData.sku
      });
    });

    it('should return 401 without authentication', async () => {
      const productData = {
        name: 'Test',
        sku: 'TEST-001',
        price: 99.99
      };

      await request(app)
        .post('/api/products')
        .send(productData)
        .expect(401);
    });

    it('should return 400 for invalid data', async () => {
      const invalidData = {
        name: '', // Invalid: empty name
        sku: 'TEST-001'
      };

      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidData)
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });
});
```

## E2E Tests

### Complete User Flow Tests

```typescript
describe('Product Management E2E', () => {
  it('should complete full product lifecycle', async () => {
    const authHeader = `Bearer ${process.env.BEARER_TOKEN}`;

    // 1. Create product
    const createResponse = await request(app)
      .post('/api/products')
      .set('Authorization', authHeader)
      .send({
        name: 'E2E Test Product',
        description: 'Full lifecycle test',
        sku: 'E2E-TEST-001',
        price: 149.99,
        stock: 50,
        minStock: 10
      })
      .expect(201);

    const productId = createResponse.body.data.id;

    // 2. Get product by ID
    const getResponse = await request(app)
      .get(`/api/products/${productId}`)
      .set('Authorization', authHeader)
      .expect(200);

    expect(getResponse.body.data.name).toBe('E2E Test Product');

    // 3. Update product stock
    await request(app)
      .put(`/api/products/${productId}/stock`)
      .set('Authorization', authHeader)
      .send({ stock: 25 })
      .expect(200);

    // 4. Verify update
    const updatedResponse = await request(app)
      .get(`/api/products/${productId}`)
      .set('Authorization', authHeader)
      .expect(200);

    expect(updatedResponse.body.data.stock).toBe(25);

    // 5. Delete product
    await request(app)
      .delete(`/api/products/${productId}`)
      .set('Authorization', authHeader)
      .expect(200);

    // 6. Verify deletion
    await request(app)
      .get(`/api/products/${productId}`)
      .set('Authorization', authHeader)
      .expect(404);
  });
});
```

## Test Coverage

### Coverage Goals
- **Overall**: Aim for 80%+ code coverage
- **Domain Layer**: 90%+ coverage (critical business logic)
- **Infrastructure Layer**: 70%+ coverage
- **Presentation Layer**: 80%+ coverage

### What NOT to Test
- External libraries (e.g., Prisma, Express)
- Type definitions
- Configuration files
- Trivial getters/setters
- Third-party API responses (mock them instead)

## Testing Best Practices

### Do's
- Write tests before or alongside code (TDD/BDD)
- Test one thing per test
- Use descriptive test names
- Keep tests independent and isolated
- Use factory functions for test data
- Clean up after tests (database, files, etc.)
- Test edge cases and error conditions
- Use appropriate assertions
- Mock external dependencies
- Run tests frequently during development

### Don'ts
- Don't test implementation details
- Don't rely on test execution order
- Don't use hardcoded dates/times (use test utilities)
- Don't share state between tests
- Don't make network calls in unit tests
- Don't skip tests without good reason
- Don't write flaky tests
- Don't duplicate setup code (use beforeEach)

## Test Data Management

### Factory Functions

```typescript
// tests/factories/product.factory.ts
export const createProductData = (overrides = {}) => ({
  name: 'Test Product',
  description: 'Test description',
  sku: `TEST-${Date.now()}`,
  price: 99.99,
  stock: 100,
  minStock: 10,
  ...overrides
});

// Usage
const productData = createProductData({ name: 'Custom Product' });
```

### Test Fixtures

```typescript
// tests/fixtures/products.ts
export const testProducts = [
  {
    id: '1',
    name: 'Product 1',
    sku: 'PROD-001',
    price: 99.99,
    stock: 100,
    minStock: 10
  },
  {
    id: '2',
    name: 'Product 2',
    sku: 'PROD-002',
    price: 149.99,
    stock: 5,
    minStock: 10
  }
];
```

## Mocking Strategies

### When to Mock
- External APIs
- Database connections (in unit tests)
- File system operations
- Time-dependent functionality
- Random number generation

### Creating Mocks

```typescript
// Simple mock
const mockRepository = {
  findAll: jest.fn().mockResolvedValue([]),
  findById: jest.fn().mockResolvedValue(null)
};

// Spy on real methods
const repository = new ProductRepository(prisma);
const findAllSpy = jest.spyOn(repository, 'findAll');

// Partial mock
jest.mock('../database/prisma', () => ({
  prisma: {
    product: {
      findMany: jest.fn()
    }
  }
}));
```

## Test Environment

### Environment Variables
```typescript
// tests/setup.ts
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test_db';
process.env.BEARER_TOKEN = 'test-token-123';
```

### Database Setup
- Use separate test database
- Run migrations before tests
- Clean database between tests
- Use transactions for isolation if possible

## Continuous Integration

### CI Pipeline
1. Install dependencies
2. Run linter
3. Run type checking
4. Run unit tests
5. Run integration tests
6. Generate coverage report
7. Fail if coverage below threshold

### Test Scripts
```json
{
  "scripts": {
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage",
    "test:unit": "jest --testPathPattern=unit",
    "test:integration": "jest --testPathPattern=integration",
    "test:e2e": "jest --testPathPattern=e2e"
  }
}
```

## Debugging Tests

```typescript
// Use describe.only to run specific test suite
describe.only('ProductRepository', () => {
  // only this suite will run
});

// Use it.only to run specific test
it.only('should create product', async () => {
  // only this test will run
});

// Skip tests temporarily
it.skip('should handle complex scenario', async () => {
  // this test will be skipped
});

// Add debug output
it('should create product', async () => {
  const result = await repository.create(data);
  console.log('Result:', JSON.stringify(result, null, 2));
  expect(result).toBeDefined();
});
```

## Example Test Suite

```typescript
import { ProductRepository } from '../ProductRepository';
import { PrismaClient } from '@prisma/client';
import { createProductData } from '../../tests/factories/product.factory';

describe('ProductRepository', () => {
  let repository: ProductRepository;
  let mockPrisma: jest.Mocked<PrismaClient>;

  beforeEach(() => {
    mockPrisma = {
      product: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      }
    } as any;

    repository = new ProductRepository(mockPrisma);
  });

  describe('create', () => {
    it('should create a new product', async () => {
      const productData = createProductData();
      const expectedProduct = { id: '1', ...productData };

      mockPrisma.product.create.mockResolvedValue(expectedProduct);

      const result = await repository.create(productData);

      expect(mockPrisma.product.create).toHaveBeenCalledWith({
        data: productData
      });
      expect(result).toEqual(expectedProduct);
    });

    it('should throw error on duplicate SKU', async () => {
      const productData = createProductData({ sku: 'DUPLICATE' });

      mockPrisma.product.create.mockRejectedValue(
        new Error('Unique constraint violation')
      );

      await expect(repository.create(productData))
        .rejects
        .toThrow('Unique constraint violation');
    });
  });

  describe('findAll', () => {
    it('should return all products', async () => {
      const products = [
        { id: '1', ...createProductData() },
        { id: '2', ...createProductData() }
      ];

      mockPrisma.product.findMany.mockResolvedValue(products);

      const result = await repository.findAll();

      expect(mockPrisma.product.findMany).toHaveBeenCalled();
      expect(result).toEqual(products);
      expect(result).toHaveLength(2);
    });

    it('should return empty array when no products', async () => {
      mockPrisma.product.findMany.mockResolvedValue([]);

      const result = await repository.findAll();

      expect(result).toEqual([]);
      expect(result).toHaveLength(0);
    });
  });
});
```
