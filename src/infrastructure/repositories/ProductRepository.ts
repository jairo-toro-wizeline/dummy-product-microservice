import { IProductRepository } from '../../domain/repositories/IProductRepository';
import { Product, CreateProductDTO, UpdateProductStockDTO } from '../../domain/entities/Product';
import prisma from '../database/prisma';

export class ProductRepository implements IProductRepository {
  async findAll(): Promise<Product[]> {
    const products = await prisma.product.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    });
    return products;
  }

  async findById(id: string): Promise<Product | null> {
    const product = await prisma.product.findUnique({
      where: { id },
    });
    return product;
  }

  async findBySku(sku: string): Promise<Product | null> {
    const product = await prisma.product.findUnique({
      where: { sku },
    });
    return product;
  }

  async create(data: CreateProductDTO): Promise<Product> {
    const product = await prisma.product.create({
      data: {
        name: data.name,
        description: data.description,
        sku: data.sku,
        price: data.price,
        stock: data.stock,
        minStock: data.minStock ?? 10,
      },
    });
    return product;
  }

  async updateStock(id: string, data: UpdateProductStockDTO): Promise<Product | null> {
    try {
      const product = await prisma.product.update({
        where: { id },
        data: {
          stock: data.stock,
        },
      });
      return product;
    } catch (error) {
      return null;
    }
  }

  async delete(id: string): Promise<boolean> {
    try {
      await prisma.product.delete({
        where: { id },
      });
      return true;
    } catch (error) {
      return false;
    }
  }
}
