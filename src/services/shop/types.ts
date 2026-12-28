// Shapes returned by the BHUMAATHA store backend (Medusa + marketplace routes).

export interface ShopVariant {
  id: string;
  title: string;
  sku: string | null;
  price: number | null;
  mrp: number | null;
  in_stock: boolean;
  available_quantity: number | null;
}

export interface ShopFarmRef {
  id: string;
  handle: string | null;
  name: string;
  location: string | null;
  logo_url: string | null;
  certification_status: string;
}

export interface ShopProduct {
  id: string;
  title: string;
  subtitle: string | null;
  handle: string;
  description: string | null;
  thumbnail: string | null;
  images: string[];
  categories: { id: string; name: string; handle: string }[];
  details: Record<string, string> | null;
  variants: ShopVariant[];
  price_from: number | null;
  mrp_from: number | null;
  discount_percent: number;
  in_stock: boolean;
  farm: ShopFarmRef | null;
  rating: { average: number; count: number };
  created_at: string | null;
  status?: 'published' | 'draft' | 'proposed' | 'rejected';
}

export interface ShopCategory {
  id: string;
  name: string;
  handle: string;
  description: string | null;
  image: string | null;
  emoji: string | null;
  product_count: number;
}

export interface ShopFarm {
  id: string;
  handle: string;
  farm_name: string;
  tagline: string | null;
  description: string | null;
  location: string | null;
  state: string | null;
  logo_url: string | null;
  cover_url: string | null;
  certification_status: string;
  practices: string[] | null;
  supabase_farm_id: string | null;
  product_count?: number;
  rating?: { average: number; count: number };
}

export type SortKey = 'newest' | 'price_asc' | 'price_desc' | 'rating' | 'discount';

export interface PincodeInfo {
  pincode: string;
  valid: boolean;
  serviceable: boolean;
  city?: string | null;
  state?: string | null;
  area?: string | null;
  eta_min_days?: number;
  eta_max_days?: number;
  deliver_by?: string;
  message: string;
}

export interface Review {
  id: string;
  rating: number;
  title: string | null;
  comment: string | null;
  customer_name: string | null;
  verified_purchase: boolean;
  created_at: string;
}

export interface ReviewSummary {
  average: number;
  count: number;
  breakdown: { stars: number; count: number }[];
}

// ── Cart / checkout (Medusa store API) ───────────────────────────────────

export interface Address {
  id?: string;
  first_name: string;
  last_name?: string | null;
  address_1: string;
  address_2?: string | null;
  city: string;
  province?: string | null;
  postal_code: string;
  country_code: string;
  phone?: string | null;
  is_default_shipping?: boolean;
}

export interface CartLineItem {
  id: string;
  title: string;
  subtitle: string | null;
  thumbnail: string | null;
  product_id: string;
  product_handle?: string | null;
  product_title?: string | null;
  variant_id: string;
  variant_title: string | null;
  quantity: number;
  unit_price: number;
  subtotal: number;
  total: number;
  metadata: { farm_id?: string; farm_name?: string; mrp?: number | null } | null;
}

export interface PaymentSession {
  id: string;
  provider_id: string;
  status: string;
  amount: number;
  data: {
    razorpay_order_id?: string;
    key_id?: string;
    merchant_name?: string;
    amount_in_minor?: number;
    currency_code?: string;
    session_id?: string;
  };
}

export interface Cart {
  id: string;
  email: string | null;
  region_id: string;
  customer_id: string | null;
  currency_code: string;
  items: CartLineItem[];
  item_total: number;
  item_subtotal: number;
  subtotal: number;
  shipping_total: number;
  discount_total: number;
  tax_total: number;
  total: number;
  shipping_address: Address | null;
  shipping_methods: { id: string; name: string; amount: number; shipping_option_id: string }[];
  promotions: { id: string; code: string | null; application_method?: { value: number; type: string } }[];
  payment_collection: { id: string; payment_sessions: PaymentSession[] } | null;
}

export interface ShippingOption {
  id: string;
  name: string;
  amount: number;
  calculated_price?: { calculated_amount: number };
  type?: { label: string; description: string; code: string };
}

export interface OrderItem {
  id: string;
  title: string;
  subtitle: string | null;
  thumbnail: string | null;
  product_id: string;
  product_handle?: string | null;
  variant_id?: string | null;
  variant_title: string | null;
  quantity: number;
  unit_price: number;
  total: number;
}

export interface Order {
  id: string;
  display_id: number;
  status: 'pending' | 'completed' | 'canceled' | 'archived' | 'requires_action' | 'draft';
  fulfillment_status: string;
  payment_status: string;
  email: string;
  currency_code: string;
  created_at: string;
  items: OrderItem[];
  item_total: number;
  item_subtotal?: number;
  shipping_total: number;
  discount_total: number;
  total: number;
  /** Money actually taken and given back; refunds show up here (they also lower `total`). */
  summary?: { paid_total: number; refunded_total: number };
  shipping_address: Address | null;
}

export type ShipmentStatus = 'pending' | 'accepted' | 'packed' | 'shipped' | 'delivered' | 'cancelled';

export interface Shipment {
  id: string;
  status: ShipmentStatus;
  farm: { id: string; name: string; handle: string | null; location: string | null; logo_url: string | null };
  items: SellerOrderItem[];
  courier: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  accepted_at: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  cancelled_at: string | null;
  cancel_reason: string | null;
  created_at: string;
}

// ── Seller ───────────────────────────────────────────────────────────────

export type SellerStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export interface SellerFarm extends ShopFarm {
  status: SellerStatus;
  rejection_reason: string | null;
  commission_rate: number;
  pickup_address: string | null;
  pickup_pincode: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  payout_upi: string | null;
  payout_account_name: string | null;
  payout_account_number: string | null;
  payout_ifsc: string | null;
}

export interface SellerSummary {
  new_orders: number;
  to_ship: number;
  in_transit: number;
  delivered: number;
  total_sales: number;
  earned: number;
  paid_out: number;
  pending_payout: number;
}

export interface SellerOrderItem {
  line_item_id: string;
  product_id: string;
  variant_id: string;
  title: string;
  variant_title: string | null;
  thumbnail: string | null;
  quantity: number;
  unit_price: number;
  total: number;
}

export interface SellerOrder {
  id: string;
  order_id: string;
  order_display_id: number | null;
  status: ShipmentStatus;
  item_subtotal: number;
  commission_amount: number;
  commission_rate: number;
  payout_amount: number;
  payout_status: 'unpaid' | 'processing' | 'paid' | 'void';
  items: SellerOrderItem[];
  customer_name: string | null;
  shipping_city: string | null;
  shipping_pincode: string | null;
  courier: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  cancel_reason: string | null;
  created_at: string;
  shipped_at: string | null;
  delivered_at: string | null;
}

export interface EarningEntry {
  id: string;
  order_display_id: number | null;
  status: ShipmentStatus;
  item_subtotal: number;
  commission_amount: number;
  payout_amount: number;
  payout_status: SellerOrder['payout_status'];
  payout_reference: string | null;
  paid_out_at: string | null;
  created_at: string;
}

export interface SellerProductInput {
  title: string;
  subtitle?: string | null;
  description?: string | null;
  category_ids?: string[];
  images?: string[];
  status?: 'published' | 'draft';
  details?: Record<string, string> | null;
  variants: { title: string; price: number; mrp?: number | null; stock: number }[];
}

// ── After the order: problem reports, offers ────────────────────────────

export type IssueReason = 'damaged' | 'missing' | 'wrong_item' | 'quality' | 'expired' | 'other';

export interface OrderIssue {
  id: string;
  order_id: string;
  seller_order_id: string;
  farm_name: string | null;
  reason: IssueReason;
  description: string | null;
  photos: string[] | null;
  items: { line_item_id: string; title: string; variant_title: string | null; quantity: number; amount: number }[];
  requested_amount: number;
  status: 'open' | 'refunded' | 'rejected';
  refund_amount: number | null;
  resolution_note: string | null;
  resolved_at: string | null;
  created_at: string;
}

export interface Offer {
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  title: string;
  description: string | null;
  ends_at: string | null;
}
