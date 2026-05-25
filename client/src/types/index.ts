// ─── Product ─────────────────────────────────────────────────────────────────

export interface ProductVariant {
  id: string;
  colorName: string;
  colorHex: string;
  materialMapUrl?: string;
  priceDelta: number;
  stock: number;
}

export interface ProductImage {
  id: string;
  url: string;
  isPrimary: boolean;
  sortOrder: number;
}

export interface Product {
  id: string;
  sellerId: string;
  sellerName: string;
  categoryId: string;
  categoryName: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  salePrice?: number;
  style: string;
  material: string;
  widthCm: number;
  depthCm: number;
  heightCm: number;
  model3dUrl?: string;
  stock: number;
  status: 'draft' | 'active' | 'inactive';
  ratingAvg: number;
  reviewCount: number;
  soldCount: number;
  images: ProductImage[];
  variants: ProductVariant[];
  createdAt: string;
}

// ─── Catalog / Category ───────────────────────────────────────────────────────

export interface Category {
  id: string;
  name: string;
  roomType: string;
  slug: string;
}

export type RoomType = 'living' | 'bedroom' | 'kitchen' | 'office' | 'dining' | 'bathroom' | 'villa' | 'all';

export type FurnitureStyle =
  | 'Scandinavian'
  | 'Industrial'
  | 'Japandi'
  | 'Wabi-sabi'
  | 'Modern'
  | 'Classic'
  | 'Minimalist';

// ─── Cart ─────────────────────────────────────────────────────────────────────

export interface CartItem {
  product: Product;
  variantId?: string;
  quantity: number;
}

// ─── Room Design ──────────────────────────────────────────────────────────────

export interface WallPoint {
  x: number;
  y: number;
}

export interface Door {
  id: string;
  wallId: string;
  offset: number;   // 0.0 – 1.0
  width: number;    // metres
  height: number;   // metres — cửa ra vào: 2.1, cửa sổ: 1.2
  type: 'door' | 'window';
}

export interface Wall {
  id: string;
  x1: number; y1: number;
  x2: number; y2: number;
  realLength: number;
  doors: Door[];
  windows: Door[];
}

export interface FurniturePlacement {
  uid: string;
  productId: string;
  name: string;
  model3dUrl?: string;
  textureUrl?: string;
  x: number; y: number;    // canvas 2D px (floor position)
  yOffset: number;          // 3D world Y offset from floor (metres)
  rotation: number;
  realW: number;
  realD: number;
  realH: number;
  price: number;
}

export interface RoomDesign {
  id?: string;
  name: string;
  roomType: RoomType;
  walls: Wall[];
  furniture: FurniturePlacement[];
  wallHeight: number;
  isPublic: boolean;
  shareToken?: string;
  totalPrice: number;
  createdAt?: string;
  updatedAt?: string;
}

// ─── User ─────────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string;
  role: 'customer' | 'seller' | 'admin';
}

// ─── Review ───────────────────────────────────────────────────────────────────

export interface Review {
  id: string;
  userId: string;
  userFullName: string;
  userAvatarUrl?: string;
  rating: number;
  content: string;
  sellerReply?: string;
  helpfulCount: number;
  createdAt: string;
}

// ─── Address ──────────────────────────────────────────────────────────────────

export interface Address {
  id: string;
  userId: string;
  fullName: string;
  phone: string;
  addressLine: string;
  ward?: string;
  district: string;
  city: string;
  isDefault: boolean;
  createdAt: string;
}

// ─── Orders ───────────────────────────────────────────────────────────────────

export type OrderStatus = 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
export type PaymentStatus = 'unpaid' | 'paid' | 'refunded';
export type PaymentMethod = 'vnpay' | 'momo' | 'cod' | 'bank_transfer';

export interface OrderItem {
  id: string;
  productId: string;
  variantId?: string;
  sellerId: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  product: {
    name: string;
    slug: string;
    images: { url: string; isPrimary: boolean }[];
  };
  variant?: { colorName: string; colorHex: string } | null;
}

export interface Order {
  id: string;
  userId: string;
  addressId?: string;
  totalAmount: number;
  shippingAmount: number;
  discountAmount: number;
  couponCode?: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  shippingAddress: {
    fullName: string;
    phone: string;
    addressLine: string;
    ward?: string;
    district: string;
    city: string;
  };
  trackingCode?: string;
  note?: string;
  createdAt: string;
  items: OrderItem[];
}

// ─── API ──────────────────────────────────────────────────────────────────────

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  meta?: {
    page: number;
    limit: number;
    total: number;
  };
}

export interface ApiError {
  success: false;
  error: { code: string; message: string };
}

export interface ProductFilters {
  category?: string;
  style?: string;
  roomType?: string;
  minPrice?: number;
  maxPrice?: number;
  maxWidth?: number;
  sortBy?: 'newest' | 'price_asc' | 'price_desc' | 'rating' | 'sold';
  page?: number;
  limit?: number;
  q?: string;
}
