import { Product, CreateProductDTO, UpdateProductStockDTO } from '../entities/Product';

export interface IProductRepository {
  findAll(): Promise<Product[]>;
  findById(id: string): Promise<Product | null>;
  findBySku(sku: string): Promise<Product | null>;
  create(data: CreateProductDTO): Promise<Product>;
  updateStock(id: string, data: UpdateProductStockDTO): Promise<Product | null>;
  delete(id: string): Promise<boolean>;
}
