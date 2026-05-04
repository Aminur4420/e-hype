export interface SubCategory {
  id: string;
  name: string;
  slug: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  subCategories?: SubCategory[];
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  description?: string;
}

export interface ProductSize {
  size: string;
  stock: number;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  originalPrice?: number;
  category: string;
  subcategory?: string;
  brand?: string;
  images: string[];
  stock: number;
  sizes?: ProductSize[];
  rating: number;
  numReviews: number;
  featured?: boolean;
  bestSeller?: boolean;
  createdAt: any;
}

export interface District {
  id: string;
  name: string;
  deliveryCharge: number;
}

export interface OrderItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
  size?: string;
}

export interface Order {
  id: string;
  userId: string;
  customerEmail?: string;
  items: OrderItem[];
  totalAmount: number;
  subtotal?: number;
  discount?: number;
  shipping?: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  paymentStatus: 'pending' | 'paid' | 'failed';
  shippingAddress: ShippingAddress;
  paymentMethod: string;
  transactionId?: string;
  createdAt: any;
}

export interface PaymentRecord {
  id: string;
  paymentReference: string;
  orderId: string;
  customerEmail?: string | null;
  items: OrderItem[];
  amount: number;
  currencyCode: string;
  paymentMethod: string;
  paymentStatus: 'pending' | 'paid' | 'failed';
  gatewayStatus?: string | null;
  transactionId?: string | null;
  shippingAddress?: ShippingAddress;
  createdAt: any;
}

export interface CartItem extends Product {
  cartItemId?: string;
  quantity: number;
  selectedSize?: string;
}

export interface ShippingAddress {
  fullName: string;
  phone?: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  phone?: string;
  role: 'user' | 'admin';
  isBlocked?: boolean;
  customAutoMessage?: string;
  wishlist: string[];
  shippingAddress?: ShippingAddress;
  createdAt: any;
}

export interface Banner {
  id: string;
  imageUrl: string;
  title: string;
  subtitle: string;
  link?: string;
  buttonText?: string;
  buttonLink?: string;
  isActive: boolean;
  order?: number;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: any;
}

export enum DiscountType {
  PRODUCT_SPECIFIC = 'Product-specific discount',
  CATEGORY = 'Category discount',
  PERCENTAGE = 'Percentage discount',
  FIXED_AMOUNT = 'Fixed amount discount',
  COUPON = 'Coupon / promo code',
  CART_BASED = 'Cart-based discount',
  BUNDLE = 'Bundle discount',
  BOGO = 'Buy 1 Get 1 (BOGO)',
  FREE_SHIPPING = 'Free shipping offer',
  FLASH_SALE = 'Flash sale (time-limited)',
  USER_BASED = 'User-based discount',
}

export interface Discount {
  id: string;
  type: DiscountType;
  value: number; // percentage or fixed amount
  description: string;
  code?: string;
  isActive: boolean;
  rules: {
    minPurchase?: number;
    maxDiscount?: number;
    expiryDate?: any;
  };
  target: {
    type: 'all' | 'category' | 'product' | 'user';
    ids?: string[];
  };
  createdAt?: any;
  updatedAt?: any;
}

export interface AppliedDiscount {
  type: DiscountType;
  amount: number;
  description: string;
}

export interface CartTotals {
  subtotal: number;
  discounts: AppliedDiscount[];
  totalDiscount: number;
  shipping: number;
  total: number;
}