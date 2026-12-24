export type BottomTab = 'home' | 'cart' | 'account';

export type AccountSection = 'profile' | 'orders' | 'tracking';

export type ProductCategory = 'All' | 'Apparel' | 'Footwear' | 'Carry' | 'Watches' | 'Audio';

export interface BannerSlide {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  category: ProductCategory;
  image: string;
  theme: 'light' | 'dark';
}

export interface ProductGalleryItem {
  image: string;
  label: string;
  objectPosition?: string;
  scale?: number;
}

export interface Product {
  id: string;
  name: string;
  category: Exclude<ProductCategory, 'All'>;
  price: number;
  originalPrice: number;
  offerLabel: string;
  offerEndHours: number;
  stockCount: number;
  variant: string;
  description: string;
  specs: string[];
  image: string;
  gallery: ProductGalleryItem[];
  stockNote: string;
  objectPosition?: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
  selectedOption: string;
}

export type OrderStatus = 'Processing' | 'Packed' | 'In Transit' | 'Out for Delivery' | 'Delivered' | 'Canceled';

export interface OrderTimelineStep {
  label: string;
  location: string;
  timestamp: string;
  completed: boolean;
  current: boolean;
}

export interface OrderItemLine {
  productId: string;
  name: string;
  variant: string;
  image: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: string;
  trackingNumber: string;
  carrier: string;
  placedAt: string;
  estimatedDelivery: string;
  status: OrderStatus;
  shippingAddress: string;
  items: OrderItemLine[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  paymentMethod: string;
  timeline: OrderTimelineStep[];
}

export interface UserProfile {
  fullName: string;
  email: string;
  phone: string;
  addressLine: string;
  city: string;
  postalCode: string;
}

export interface StoreState {
  cart: CartItem[];
  orders: Order[];
  profile: UserProfile;
}
