import { Request, Response } from 'express';
import { IProductRepository } from '../../domain/repositories/IProductRepository';
import { CreateProductDTO, UpdateProductStockDTO } from '../../domain/entities/Product';

export class ProductController {
  constructor(private productRepository: IProductRepository) {}

  getAllProducts = async (req: Request, res: Response): Promise<void> => {
    try {
      const products = await this.productRepository.findAll();
      res.status(200).json({
        success: true,
        data: products,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to fetch products',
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
          error: 'Product not found',
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: product,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to fetch product',
      });
    }
  };

  createProduct = async (req: Request, res: Response): Promise<void> => {
    try {
      const data: CreateProductDTO = req.body;

      // Validate required fields
      if (!data.name || !data.sku || data.price === undefined || data.stock === undefined) {
        res.status(400).json({
          success: false,
          error: 'Missing required fields: name, sku, price, stock',
        });
        return;
      }

      // Check if SKU already exists
      const existingProduct = await this.productRepository.findBySku(data.sku);
      if (existingProduct) {
        res.status(409).json({
          success: false,
          error: 'Product with this SKU already exists',
        });
        return;
      }

      const product = await this.productRepository.create(data);
      res.status(201).json({
        success: true,
        data: product,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to create product',
      });
    }
  };

  updateProductStock = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const data: UpdateProductStockDTO = req.body;

      if (data.stock === undefined || typeof data.stock !== 'number') {
        res.status(400).json({
          success: false,
          error: 'Invalid stock value',
        });
        return;
      }

      const product = await this.productRepository.updateStock(id, data);

      if (!product) {
        res.status(404).json({
          success: false,
          error: 'Product not found',
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: product,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to update product stock',
      });
    }
  };

  deleteProduct = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const deleted = await this.productRepository.delete(id);

      if (!deleted) {
        res.status(404).json({
          success: false,
          error: 'Product not found',
        });
        return;
      }

      res.status(200).json({
        success: true,
        message: 'Product deleted successfully',
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to delete product',
      });
    }
  };
}
