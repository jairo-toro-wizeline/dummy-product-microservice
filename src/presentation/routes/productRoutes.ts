import { Router } from 'express';
import { ProductController } from '../controllers/ProductController';
import { authMiddleware } from '../middlewares/authMiddleware';

export const createProductRoutes = (productController: ProductController): Router => {
  const router = Router();

  // Apply authentication middleware to all routes
  router.use(authMiddleware);

  // CRUD routes
  router.get('/', productController.getAllProducts);
  router.get('/:id', productController.getProductById);
  router.post('/', productController.createProduct);
  router.put('/:id/stock', productController.updateProductStock);
  router.delete('/:id', productController.deleteProduct);

  return router;
};
