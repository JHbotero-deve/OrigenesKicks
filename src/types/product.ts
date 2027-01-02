export interface Product {
  id: string;
  name: string;
  description?: string | null;
  basePrice: number;
  discountPrice?: number | null;
  isSpecial: boolean;
  salesCount: number;
  category?: string | null;
  active: boolean;
  imageUrl?: string | null;
  cardBackgroundUrl?: string | null;
  galleryUrls?: string[];
  model3dUrl?: string | null;
  sku?: string | null;
  variants?: Variant[];
}

export interface ProductStore {
  id: string;
  name: string;
  phone?: string | null;
}

export interface Variant {
  id: string;
  productId: string;
  storeId?: string;
  size: string;
  color: string;
  stock: number;
  sku?: string | null;
  store?: ProductStore | null;
}
