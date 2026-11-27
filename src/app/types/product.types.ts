
export interface Specification {
  _id?: string;
  key: string;
  value: string;
}

export interface Slug {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  status?: boolean;
}

export interface SubSlug {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  parentSlug: string;
  status?: boolean;
}

export interface ProductVariant {
  _id?: string;
  innerSlug?: string;
  innerSubSlug?: string;
  color: string;
  size: string;
  baseprice: number;
  discount?: number;
  finalprice: number;
  stock?: number;
  description?: string;
  variantDescription?: string;
  specification?: Specification[];
  sku?: string;
  price?: number;
  images?: string[];
  weight?: number;
}

export interface DeliveryCharge {
  division: string;
  district: string;
  charge: number;
}

export interface User {
  _id: string;
  name: string;
  email: string;
}

export interface Product {
  _id: string;
  name: string;
  description: string;
  longDescription?: string;
  price: number;
  discountPrice?: number;
  discountPercentage?: number;
  finalPrice?: number;
  stockQuantity: number;
  category: string;
  brand?: string;
  materials?: string;
  specifications?: Specification[];
  
  hsnCode?: string;
  gstRate?: number;

  sku?: string;
  lowStockThreshold?: number;
  trackInventory?: boolean;
  viewCount?: number;
  wishlistCount?: number;
  relatedProducts?: Product[];
  freeShipping?: boolean;
  returnPolicy?: string;

  slug?: Slug;
  subSlug?: SubSlug;
  urlSlug?: string;

  type: 'own' | 'affiliate';
  affiliateLink?: string;

  tags?: string[];

  variants?: ProductVariant[];

  productImages: string[];
  videoUrl?: string;

  deliveryCharges?: DeliveryCharge[];
  defaultDeliveryCharge?: number;
  packingStandard?: string;

  reviews?: string[];
  rating?: number;
  totalReviews?: number;
  averageRating?: number;

  status?: 'active' | 'inactive' | 'draft';
  isFeatured?: boolean;
  isNewArrival?: boolean;

  sellerId?: string;
  sellerName?: string;
  sellerEmail?: string;
  sellerNumber?: number;

  features?: string[];
  notes?: string;

  weight?: number;
  dimensions?: string;
  warranty?: string;

  deletedBy?: 'admin' | 'seller' | null;
  isDeleted?: boolean;
  createdAt?: string;
  updatedAt?: string;
  __v?: number;
}

export interface ProductResponse {
  success: boolean;
  message: string;
  data: Product;
}

export interface ProductsResponse {
  success: boolean;
  message: string;
  data: Product[];
}

export type ProductFormData = Omit<Product, '_id' | 'createdAt' | 'updatedAt'>;

export interface VariantFormData extends Omit<ProductVariant, 'specifications'> {
  specifications?: { key: string; value: string }[];
}

export interface ProductFilters {
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  brand?: string;
  inStock?: boolean;
  featured?: boolean;
  newArrival?: boolean;
  freeShipping?: boolean;
}

export interface ProductSearchSuggestion {
  _id: string;
  name: string;
  sku?: string;
  slug?: Slug;
  productImages: string[];
  price: number;
  discountPrice?: number;
  category: string;
  metaTitle?: string;
}

export interface SearchResponse {
  success: boolean;
  data: ProductSearchSuggestion[];
}
