# Security Guidelines

## Security Principles

### Defense in Depth
Implement multiple layers of security controls throughout the application.

### Least Privilege
Grant minimum necessary permissions and access rights.

### Fail Securely
When errors occur, fail in a secure state that doesn't expose sensitive data.

### Security by Design
Consider security from the beginning, not as an afterthought.

## Authentication & Authorization

### Bearer Token Authentication

```typescript
// Good - Secure token validation
import { Request, Response, NextFunction } from 'express';

export function authMiddleware(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  // Check if Authorization header exists
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      success: false,
      error: 'Unauthorized: No token provided'
    });
    return;
  }

  const token = authHeader.split(' ')[1];

  // Validate token (constant-time comparison to prevent timing attacks)
  const expectedToken = process.env.BEARER_TOKEN;

  if (!expectedToken || !constantTimeCompare(token, expectedToken)) {
    res.status(401).json({
      success: false,
      error: 'Unauthorized: Invalid token'
    });
    return;
  }

  next();
}

// Constant-time string comparison
function constantTimeCompare(a: string, b: string): boolean {
  if (a.length !== b.length) return false;

  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }

  return result === 0;
}
```

### Token Security Best Practices

```typescript
// Good - Secure token generation
import crypto from 'crypto';

function generateSecureToken(length: number = 32): string {
  return crypto.randomBytes(length).toString('base64url');
}

// NEVER use weak token generation
// Bad examples:
// Math.random().toString(36) ❌
// Date.now().toString() ❌
// Simple string concatenation ❌
```

### Environment-Based Token Management

```env
# .env file (NEVER commit to git)
BEARER_TOKEN=your-secure-random-token-change-in-production

# Production: Use strong, randomly generated tokens
# Minimum 32 bytes of entropy
# Example: openssl rand -base64 32
```

## Input Validation & Sanitization

### Validate All Inputs

```typescript
import { z } from 'zod';

// Good - Comprehensive validation
const CreateProductSchema = z.object({
  name: z.string()
    .min(1, 'Name is required')
    .max(100, 'Name too long')
    .trim(),
  description: z.string()
    .max(1000, 'Description too long')
    .optional(),
  sku: z.string()
    .regex(/^[A-Z0-9-]{3,50}$/, 'Invalid SKU format'),
  price: z.number()
    .positive('Price must be positive')
    .max(999999.99, 'Price too high'),
  stock: z.number()
    .int('Stock must be integer')
    .min(0, 'Stock cannot be negative')
    .max(1000000, 'Stock value too high'),
  minStock: z.number()
    .int('Min stock must be integer')
    .min(0, 'Min stock cannot be negative')
});

// Use in middleware
export function validateCreateProduct(req: Request, res: Response, next: NextFunction) {
  try {
    req.body = CreateProductSchema.parse(req.body);
    next();
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: error.errors
      });
      return;
    }
    next(error);
  }
}
```

### Sanitize User Input

```typescript
// Good - Sanitize inputs
import DOMPurify from 'isomorphic-dompurify';

function sanitizeString(input: string): string {
  return DOMPurify.sanitize(input, {
    ALLOWED_TAGS: [], // No HTML allowed
    ALLOWED_ATTR: []
  }).trim();
}

function sanitizeProductData(data: any) {
  return {
    name: sanitizeString(data.name),
    description: data.description ? sanitizeString(data.description) : undefined,
    sku: sanitizeString(data.sku).toUpperCase(),
    // Numbers don't need sanitization, but validate them
    price: parseFloat(data.price),
    stock: parseInt(data.stock, 10),
    minStock: parseInt(data.minStock, 10)
  };
}
```

### Prevent SQL Injection

```typescript
// Good - Prisma automatically prevents SQL injection
const product = await prisma.product.findUnique({
  where: { sku: userInput } // Safe - parameterized
});

// Bad - Raw SQL with string concatenation (NEVER DO THIS)
await prisma.$queryRaw(`SELECT * FROM products WHERE sku = '${userInput}'`);

// Good - Raw SQL with parameterization (if needed)
await prisma.$queryRaw`SELECT * FROM products WHERE sku = ${userInput}`;
```

### Prevent NoSQL Injection

```typescript
// Good - Type validation prevents injection
function validateProductQuery(query: any): ProductQuery {
  return {
    id: typeof query.id === 'string' ? query.id : undefined,
    minPrice: typeof query.minPrice === 'number' ? query.minPrice : undefined,
    maxPrice: typeof query.maxPrice === 'number' ? query.maxPrice : undefined
  };
}

// Bad - Direct use of query params
const products = await prisma.product.findMany({
  where: req.query // Dangerous!
});
```

## CORS (Cross-Origin Resource Sharing)

### Secure CORS Configuration

```typescript
import cors from 'cors';

// Good - Restrictive CORS in production
const corsOptions = {
  origin: (origin: string | undefined, callback: Function) => {
    const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || [];

    // Allow requests with no origin (mobile apps, Postman, etc.)
    if (!origin) {
      callback(null, true);
      return;
    }

    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  optionsSuccessStatus: 200,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

app.use(cors(corsOptions));

// Bad - Permissive CORS in production
app.use(cors({
  origin: '*', // NEVER in production!
  credentials: true
}));

// Development-only permissive CORS
if (process.env.NODE_ENV === 'development') {
  app.use(cors({ origin: '*' }));
} else {
  app.use(cors(corsOptions));
}
```

## Rate Limiting

### Implement Rate Limiting

```typescript
import rateLimit from 'express-rate-limit';

// Good - Prevent abuse
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: {
    success: false,
    error: 'Too many requests, please try again later'
  },
  standardHeaders: true,
  legacyHeaders: false,
  // Store in Redis for distributed systems
  // store: new RedisStore({ client: redisClient })
});

// Apply to all routes
app.use('/api', limiter);

// Stricter limits for sensitive endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5, // Only 5 attempts per 15 minutes
  message: {
    success: false,
    error: 'Too many authentication attempts'
  }
});

app.use('/api/auth', authLimiter);
```

## Secrets Management

### Environment Variables

```typescript
// Good - Load environment variables securely
import dotenv from 'dotenv';

dotenv.config();

// Validate required secrets on startup
const requiredSecrets = [
  'DATABASE_URL',
  'BEARER_TOKEN'
];

for (const secret of requiredSecrets) {
  if (!process.env[secret]) {
    throw new Error(`Missing required secret: ${secret}`);
  }
}

// Access secrets only from environment
const config = {
  databaseUrl: process.env.DATABASE_URL!,
  bearerToken: process.env.BEARER_TOKEN!,
  port: parseInt(process.env.PORT || '3000')
};

// NEVER log secrets
logger.info('Server starting', {
  port: config.port,
  // DO NOT: token: config.bearerToken ❌
});
```

### .gitignore Configuration

```gitignore
# ALWAYS ignore these files
.env
.env.local
.env.*.local
*.key
*.pem
secrets/
config/secrets.json

# Include example file (without real values)
!.env.example
```

### Example Environment File

```env
# .env.example
DATABASE_URL="postgresql://user:password@localhost:5432/dbname"
PORT=3000
BEARER_TOKEN=change-this-in-production-use-openssl-rand-base64-32
NODE_ENV=development
```

## Logging Security

### Safe Logging Practices

```typescript
// Good - Log safely
logger.info('User authenticated', {
  userId: user.id,
  username: user.username,
  timestamp: new Date().toISOString()
  // NEVER log: password, token, API keys, credit cards
});

// Bad - Logging sensitive data
logger.info('User data', {
  password: user.password, // ❌
  token: user.token, // ❌
  creditCard: user.creditCard // ❌
});

// Good - Log errors without exposing internals
try {
  await sensitiveOperation();
} catch (error) {
  logger.error('Operation failed', {
    userId: user.id,
    errorType: error.constructor.name,
    // Don't log full error stack in production
    ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
  });

  res.status(500).json({
    success: false,
    error: 'Internal server error' // Generic message for users
  });
}
```

### Sanitize Error Messages

```typescript
// Good - Generic error messages to users
function handleError(error: Error, res: Response) {
  logger.error('Request failed', {
    error: error.message,
    stack: error.stack
  });

  // Don't expose internal errors to users
  const userMessage = error instanceof DomainError
    ? error.message
    : 'An unexpected error occurred';

  res.status(500).json({
    success: false,
    error: userMessage
    // NEVER: stack: error.stack ❌
    // NEVER: details: error ❌
  });
}
```

## Database Security

### Secure Database Connection

```typescript
// Good - Secure Prisma configuration
const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL // From environment
    }
  },
  log: process.env.NODE_ENV === 'development'
    ? ['query', 'error', 'warn']
    : ['error'], // Minimal logging in production
});

// Use connection pooling
const connectionString = new URL(process.env.DATABASE_URL!);
connectionString.searchParams.set('connection_limit', '10');
connectionString.searchParams.set('pool_timeout', '20');
```

### Prevent Mass Assignment

```typescript
// Good - Explicitly define allowed fields
interface CreateProductDto {
  name: string;
  description?: string;
  sku: string;
  price: number;
  stock: number;
  minStock: number;
}

async function createProduct(data: CreateProductDto) {
  // Only these fields can be set
  return prisma.product.create({
    data: {
      name: data.name,
      description: data.description,
      sku: data.sku,
      price: data.price,
      stock: data.stock,
      minStock: data.minStock
      // id, createdAt, updatedAt are NOT settable
    }
  });
}

// Bad - Accepting all fields from request
async function createProduct(req: Request, res: Response) {
  const product = await prisma.product.create({
    data: req.body // Dangerous! User could set id, createdAt, etc.
  });
}
```

### Use Database Constraints

```prisma
// Good - Database-level constraints
model Product {
  id          String   @id @default(uuid())
  name        String   @db.VarChar(100)
  description String?  @db.Text
  sku         String   @unique @db.VarChar(50)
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

## HTTP Security Headers

### Essential Security Headers

```typescript
import helmet from 'helmet';

// Good - Use helmet for security headers
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:']
    }
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  },
  frameguard: {
    action: 'deny'
  },
  noSniff: true,
  xssFilter: true
}));

// Additional headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
});
```

## Dependency Security

### Keep Dependencies Updated

```bash
# Check for vulnerabilities regularly
bun audit

# Update dependencies
bun update

# Check for outdated packages
bun outdated
```

### Review Dependencies

```typescript
// Good - Minimal, trusted dependencies
{
  "dependencies": {
    "express": "^5.2.1",
    "@prisma/client": "^7.1.0",
    "dotenv": "^17.2.3"
  }
}

// Avoid:
// - Unmaintained packages
// - Packages with known vulnerabilities
// - Unnecessary dependencies
// - Packages from untrusted sources
```

## Encryption

### Use HTTPS in Production

```typescript
// Good - Enforce HTTPS in production
if (process.env.NODE_ENV === 'production') {
  app.use((req, res, next) => {
    if (req.header('x-forwarded-proto') !== 'https') {
      res.redirect(`https://${req.header('host')}${req.url}`);
      return;
    }
    next();
  });
}
```

### Encrypt Sensitive Data

```typescript
import crypto from 'crypto';

// Good - Encrypt sensitive data at rest
const ENCRYPTION_KEY = Buffer.from(process.env.ENCRYPTION_KEY!, 'base64');
const ALGORITHM = 'aes-256-gcm';

function encrypt(text: string): string {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, ENCRYPTION_KEY, iv);

  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  const authTag = cipher.getAuthTag();

  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
}

function decrypt(encryptedData: string): string {
  const [ivHex, authTagHex, encrypted] = encryptedData.split(':');

  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');

  const decipher = crypto.createDecipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
}
```

## Security Checklist

### Pre-Deployment Security Review

- [ ] All secrets in environment variables
- [ ] .env files in .gitignore
- [ ] Strong authentication implemented
- [ ] Input validation on all endpoints
- [ ] SQL injection prevention verified
- [ ] CORS properly configured
- [ ] Rate limiting enabled
- [ ] Security headers configured (helmet)
- [ ] HTTPS enforced in production
- [ ] Error messages don't expose internals
- [ ] Logging doesn't include sensitive data
- [ ] Dependencies audited for vulnerabilities
- [ ] Database constraints implemented
- [ ] Least privilege principle applied
- [ ] No hardcoded credentials
- [ ] API versioning in place
- [ ] Request size limits configured

### Regular Security Maintenance

```typescript
// Regular tasks
// 1. Update dependencies monthly
// 2. Review access logs for anomalies
// 3. Rotate tokens/secrets quarterly
// 4. Run security audits
// 5. Review and update security policies
// 6. Monitor for security advisories
```

## Common Vulnerabilities to Avoid

### Cross-Site Scripting (XSS)
- Sanitize all user inputs
- Use Content Security Policy headers
- Escape output when rendering HTML

### Cross-Site Request Forgery (CSRF)
- Use CSRF tokens for state-changing operations
- Check Origin/Referer headers
- Require authentication for sensitive operations

### Injection Attacks
- Use parameterized queries (Prisma does this)
- Validate and sanitize all inputs
- Apply principle of least privilege to database users

### Broken Authentication
- Use strong, random tokens
- Implement rate limiting on auth endpoints
- Use constant-time comparisons
- Never log credentials

### Sensitive Data Exposure
- Encrypt data at rest and in transit
- Don't log sensitive information
- Use HTTPS everywhere
- Implement proper access controls

### Insufficient Logging & Monitoring
- Log all security-relevant events
- Monitor for suspicious patterns
- Set up alerts for anomalies
- Retain logs for compliance

## Resources

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Node.js Security Best Practices](https://nodejs.org/en/docs/guides/security/)
- [Express Security Best Practices](https://expressjs.com/en/advanced/best-practice-security.html)
- [Prisma Security Best Practices](https://www.prisma.io/docs/guides/security)
