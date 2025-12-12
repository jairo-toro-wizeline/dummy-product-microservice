import express, { Application } from 'express';
import { ProductRepository } from './infrastructure/repositories/ProductRepository';
import { ProductController } from './presentation/controllers/ProductController';
import { createProductRoutes } from './presentation/routes/productRoutes';
import { errorMiddleware, notFoundMiddleware } from './presentation/middlewares/errorMiddleware';

export const createApp = (): Application => {
  const app = express();

  // Middleware
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // CORS middleware
  app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');

    if (req.method === 'OPTIONS') {
      res.sendStatus(200);
      return;
    }
    next();
  });

  // Logging middleware
  app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
    next();
  });

  // Dependency Injection
  const productRepository = new ProductRepository();
  const productController = new ProductController(productRepository);

  // Health check
  app.get('/health', (req, res) => {
    res.status(200).json({
      success: true,
      message: 'Product Stock API is running',
      timestamp: new Date().toISOString(),
    });
  });

  // API Routes
  app.use('/api/products', createProductRoutes(productController));

  // 404 handler
  app.use(notFoundMiddleware);

  // Error handler
  app.use(errorMiddleware);

  return app;
};
