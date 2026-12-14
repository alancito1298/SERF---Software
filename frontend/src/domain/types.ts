// Tipos de dominio de SERF alineados con serf_esquema.sql y migraciones 02-07.

export type MenuLanguage = 'es' | 'en' | 'gl' | 'it' | 'fr' | 'de';
export type PanelLanguage = 'es' | 'en' | 'it';

export type I18nText = Partial<Record<MenuLanguage, string>> & Record<string, string | undefined>;

export type AllergenKey =
  | 'gluten'
  | 'crustaceans'
  | 'eggs'
  | 'fish'
  | 'peanuts'
  | 'soy'
  | 'milk'
  | 'nuts'
  | 'celery'
  | 'mustard'
  | 'sesame'
  | 'sulphites'
  | 'lupin'
  | 'molluscs';

export type VenueFont = 'sans' | 'serif' | 'round';

export interface VenueTheme {
  primary?: string;
  background?: string;
  text?: string;
  font?: VenueFont;
  logo?: string | null;
  cover?: string | null;
}

export type CountryCode = 'ES' | 'IT' | 'MX' | 'CO' | 'PE' | 'US' | 'VE';

export interface Venue {
  id: string;
  slug: string;
  name: string;
  default_language: MenuLanguage;
  languages: MenuLanguage[];
  currency: string;
  theme: VenueTheme;
  accepts_cash: boolean;
  accepts_card: boolean;
  accepts_remote_orders: boolean;
  accepts_reservations: boolean;
  reservation_capacity?: number | null;
  active: boolean;
  country?: CountryCode | null;
  timezone: string;
  locale?: string | null;
  legal_name?: string | null;
  legal_tax_id?: string | null;
  legal_address?: string | null;
  legal_email?: string | null;
  stripe_account_id?: string | null;
  stripe_charges_enabled: boolean;
  created_at: string;
}

export type VenueRole = 'owner' | 'staff';

export interface VenueMember {
  venue_id: string;
  user_id: string;
  role: VenueRole;
  created_at: string;
}

export interface VenueTable {
  id: string;
  venue_id: string;
  label: string;
  code: string;
  active: boolean;
}

export interface Category {
  id: string;
  venue_id: string;
  name_i18n: I18nText;
  sort_order: number;
  active: boolean;
}

export interface Product {
  id: string;
  venue_id: string;
  category_id: string | null;
  name_i18n: I18nText;
  description_i18n: I18nText;
  price: number;
  image_url: string | null;
  allergens: AllergenKey[];
  traces: AllergenKey[];
  allergen_info: boolean;
  available: boolean;
  active: boolean;
  sort_order: number;
}

export interface InventoryItem {
  id: string;
  venue_id: string;
  name: string;
  unit: string;
  stock: number;
  min_stock: number;
}

export interface ProductIngredient {
  product_id: string;
  inventory_item_id: string;
  quantity: number;
}

export type OrderType = 'dine_in' | 'pickup' | 'delivery';
export type OrderStatus =
  | 'awaiting_payment'
  | 'new'
  | 'preparing'
  | 'ready'
  | 'served'
  | 'cancelled';
export type PaymentMethod = 'cash' | 'card';
export type PaymentStatus = 'pending' | 'paid' | 'refunded' | 'failed';

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  unit_price: number;
  quantity: number;
  notes?: string | null;
}

export interface Order {
  id: string;
  venue_id: string;
  table_id: string | null;
  table_label: string | null;
  order_type: OrderType;
  status: OrderStatus;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  payment_ref?: string | null;
  customer_name?: string | null;
  customer_phone?: string | null;
  notes?: string | null;
  language: MenuLanguage;
  total: number;
  stock_deducted?: boolean;
  created_at: string;
  items?: OrderItem[];
}

export type ReservationStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed';

export interface Reservation {
  id: string;
  venue_id: string;
  customer_name: string;
  customer_phone: string;
  party_size: number;
  reserved_at: string;
  status: ReservationStatus;
  notes?: string | null;
  created_at: string;
}

export interface MockUser {
  id: string;
  email: string;
  venue_id: string | null;
}

export interface MockDatabase {
  venues: Venue[];
  tables: VenueTable[];
  categories: Category[];
  products: Product[];
  inventory_items: InventoryItem[];
  product_ingredients: ProductIngredient[];
  orders: Order[];
  order_items: OrderItem[];
  reservations: Reservation[];
}
