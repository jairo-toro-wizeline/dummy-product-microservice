export interface Product {
  id: string;
  name: string;
  description?: string | null;
  sku: string;
  price: number;
  stock: number;
  minStock: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateProductDTO {
  name: string;
  description?: string | null;
  sku: string;
  price: number;
  stock: number;
  minStock?: number;
}

export interface UpdateProductStockDTO {
  stock: number;
}
