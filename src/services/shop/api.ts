import { storeAuth, storeGet, StoreError } from '../../lib/medusa';
import {
  Address, Cart, EarningEntry, IssueReason, Offer, Order, OrderIssue, PaymentSession, PincodeInfo, Review, ReviewSummary, SellerFarm, SellerOrder,
  SellerProductInput, SellerSummary, Shipment, ShipmentStatus, ShippingOption, ShopCategory, ShopFarm,
  ShopProduct, SortKey,
} from './types';

const qs = (params: Record<string, string | number | boolean | undefined | null>) => {
  const parts = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
  return parts.length ? `?${parts.join('&')}` : '';
};

// ── Catalog ──────────────────────────────────────────────────────────────

export type CatalogParams = {
  q?: string;
  category?: string;
  farm?: string;
  ids?: string[];
  sort?: SortKey;
  in_stock?: boolean;
  limit?: number;
  offset?: number;
};

export const fetchCatalog = (p: CatalogParams = {}) =>
  storeGet<{ products: ShopProduct[]; count: number; offset: number; limit: number }>(
    `/store/catalog/products${qs({ ...p, ids: p.ids?.join(','), limit: p.limit ?? 20, offset: p.offset ?? 0 })}`,
  );

/** Products in the given order (wishlist, recently viewed, buy again). Missing / unpublished ones are dropped. */
export const fetchProductsByIds = async (ids: string[]) => {
  if (!ids.length) return [];
  const { products } = await fetchCatalog({ ids: ids.slice(0, 100), limit: Math.min(ids.length, 100) });
  const byId = new Map(products.map(p => [p.id, p]));
  return ids.map(id => byId.get(id)).filter((p): p is ShopProduct => !!p);
};

export const fetchShopProduct = (handle: string) =>
  storeGet<{ product: ShopProduct; related: ShopProduct[] }>(`/store/catalog/products/${encodeURIComponent(handle)}`);

export const fetchCategories = async () => (await storeGet<{ categories: ShopCategory[] }>('/store/catalog/categories')).categories;

export const fetchShopFarms = async () => (await storeGet<{ farms: ShopFarm[] }>('/store/farms')).farms;

export const fetchFarmShop = (handle: string) =>
  storeGet<{ farm: ShopFarm; products: ShopProduct[] }>(`/store/farms/${encodeURIComponent(handle)}`);

export const checkPincode = (pincode: string) => storeGet<PincodeInfo>(`/store/pincode/${pincode}`);

export const fetchReviews = (productId: string, limit = 10) =>
  storeGet<{ reviews: Review[]; count: number; summary: ReviewSummary }>(`/store/products/${productId}/reviews${qs({ limit })}`);

export const submitReview = (input: { product_id: string; rating: number; title?: string; comment?: string }) =>
  storeAuth<{ review: Review }>('POST', '/store/reviews', input);

export const fetchMyReviews = async () =>
  (await storeAuth<{ reviews: (Review & { product_id: string })[] }>('GET', '/store/customers/me/reviews')).reviews;

// ── Region ───────────────────────────────────────────────────────────────

let regionId: string | null = null;
export async function getRegionId(): Promise<string> {
  if (regionId) return regionId;
  const { regions } = await storeGet<{ regions: { id: string; currency_code: string }[] }>('/store/regions');
  const india = regions.find(r => r.currency_code === 'inr') ?? regions[0];
  if (!india) throw new StoreError('The store is not open yet.', 500);
  regionId = india.id;
  return regionId;
}

// ── Cart ─────────────────────────────────────────────────────────────────

const CART_FIELDS =
  '*items,*items.variant,+items.metadata,*shipping_address,*shipping_methods,*promotions,*payment_collection,*payment_collection.payment_sessions';

export const fetchCart = async (id: string) =>
  (await storeAuth<{ cart: Cart }>('GET', `/store/carts/${id}?fields=${encodeURIComponent(CART_FIELDS)}`)).cart;

export const createCart = async () => {
  const { cart } = await storeAuth<{ cart: Cart }>('POST', '/store/carts', { region_id: await getRegionId() });
  return cart;
};

export const addLineItem = async (cartId: string, variantId: string, quantity: number, metadata: Record<string, unknown>) =>
  (await storeAuth<{ cart: Cart }>('POST', `/store/carts/${cartId}/line-items?fields=${encodeURIComponent(CART_FIELDS)}`, {
    variant_id: variantId, quantity, metadata,
  })).cart;

export const updateLineItem = async (cartId: string, lineId: string, quantity: number) =>
  (await storeAuth<{ cart: Cart }>('POST', `/store/carts/${cartId}/line-items/${lineId}?fields=${encodeURIComponent(CART_FIELDS)}`, { quantity })).cart;

export const removeLineItem = async (cartId: string, lineId: string) => {
  await storeAuth('DELETE', `/store/carts/${cartId}/line-items/${lineId}`);
  return fetchCart(cartId);
};

export const updateCart = async (cartId: string, data: { email?: string; shipping_address?: Address; billing_address?: Address; promo_codes?: string[] }) =>
  (await storeAuth<{ cart: Cart }>('POST', `/store/carts/${cartId}?fields=${encodeURIComponent(CART_FIELDS)}`, data)).cart;

export const applyPromo = async (cartId: string, code: string) =>
  (await storeAuth<{ cart: Cart }>('POST', `/store/carts/${cartId}/promotions?fields=${encodeURIComponent(CART_FIELDS)}`, { promo_codes: [code] })).cart;

export const removePromo = async (cartId: string, code: string) =>
  (await storeAuth<{ cart: Cart }>('DELETE', `/store/carts/${cartId}/promotions`, { promo_codes: [code] })).cart;

export const fetchShippingOptions = async (cartId: string) =>
  (await storeAuth<{ shipping_options: ShippingOption[] }>('GET', `/store/shipping-options?cart_id=${cartId}`)).shipping_options;

export const setShippingMethod = async (cartId: string, optionId: string) =>
  (await storeAuth<{ cart: Cart }>('POST', `/store/carts/${cartId}/shipping-methods?fields=${encodeURIComponent(CART_FIELDS)}`, { option_id: optionId })).cart;

export const fetchPaymentProviders = async () =>
  (await storeAuth<{ payment_providers: { id: string }[] }>('GET', `/store/payment-providers?region_id=${await getRegionId()}`)).payment_providers.map(p => p.id);

/** Creates (or reuses) the cart's payment collection and starts a session with the provider. */
export async function startPayment(cart: Cart, providerId: string) {
  let collectionId = cart.payment_collection?.id;
  if (!collectionId) {
    const { payment_collection } = await storeAuth<{ payment_collection: { id: string } }>('POST', '/store/payment-collections', { cart_id: cart.id });
    collectionId = payment_collection.id;
  }
  const { payment_collection } = await storeAuth<{ payment_collection: { payment_sessions: PaymentSession[] } }>(
    'POST', `/store/payment-collections/${collectionId}/payment-sessions`, { provider_id: providerId },
  );
  const session = payment_collection.payment_sessions.find(s => s.provider_id === providerId);
  if (!session) throw new StoreError('Could not start the payment. Please try again.', 500);
  return session;
}

export const completeCart = (cartId: string) =>
  storeAuth<{ type: 'order'; order: Order } | { type: 'cart'; cart: Cart; error: { message: string } }>('POST', `/store/carts/${cartId}/complete`);

// ── Customer ─────────────────────────────────────────────────────────────

export const fetchAddresses = async () =>
  (await storeAuth<{ addresses: Address[] }>('GET', '/store/customers/me/addresses?limit=20')).addresses;

export const saveAddress = async (address: Address) => {
  const { id, ...body } = address;
  const path = id ? `/store/customers/me/addresses/${id}` : '/store/customers/me/addresses';
  const { customer } = await storeAuth<{ customer: { addresses: Address[] } }>('POST', path, body);
  return customer.addresses;
};

export const deleteAddress = (id: string) => storeAuth('DELETE', `/store/customers/me/addresses/${id}`);

const ORDER_FIELDS = '*items,*shipping_address,+fulfillment_status,+payment_status,+item_total,+item_subtotal,+shipping_total,+discount_total,+total,+summary';

export const fetchOrders = async () =>
  (await storeAuth<{ orders: Order[] }>('GET', `/store/orders?limit=50&order=-created_at&fields=${encodeURIComponent(ORDER_FIELDS)}`)).orders;

export const fetchOrder = async (id: string) =>
  (await storeAuth<{ order: Order }>('GET', `/store/orders/${id}?fields=${encodeURIComponent(ORDER_FIELDS)}`)).order;

export const fetchShipments = async (orderId: string) =>
  (await storeAuth<{ shipments: Shipment[] }>('GET', `/store/customers/me/orders/${orderId}/shipments`)).shipments;

export const cancelOrder = (orderId: string, reason?: string) =>
  storeAuth<{ cancelled: boolean }>('POST', `/store/customers/me/orders/${orderId}/cancel`, { reason });

export const fetchOrderIssues = async (orderId: string) =>
  (await storeAuth<{ issues: OrderIssue[] }>('GET', `/store/customers/me/orders/${orderId}/issues`)).issues;

export const reportOrderIssue = (
  orderId: string,
  input: { seller_order_id: string; reason: IssueReason; description?: string; photos?: string[]; items: { line_item_id: string; quantity: number }[] },
) => storeAuth<{ issue: OrderIssue }>('POST', `/store/customers/me/orders/${orderId}/issues`, input);

// ── Offers & wishlist ────────────────────────────────────────────────────

export const fetchOffers = async () => (await storeGet<{ offers: Offer[] }>('/store/offers')).offers;

/** The wishlist lives on the customer (metadata.wishlist = product ids), so it follows the user across devices. */
export const fetchWishlistIds = async () => {
  const { customer } = await storeAuth<{ customer: { metadata: Record<string, unknown> | null } }>('GET', '/store/customers/me?fields=metadata');
  const ids = customer.metadata?.wishlist;
  return Array.isArray(ids) ? (ids as string[]) : [];
};

export const saveWishlistIds = (ids: string[]) => storeAuth('POST', '/store/customers/me', { metadata: { wishlist: ids } });

// ── Seller (a customer who owns a farm shop) ────────────────────────────

export const fetchMySeller = () => storeAuth<{ farm: SellerFarm | null; summary: SellerSummary | null }>('GET', '/store/seller/me');

export const applySeller = (input: Partial<SellerFarm> & { farm_name: string; pickup_pincode: string; contact_phone: string }) =>
  storeAuth<{ farm: SellerFarm }>('POST', '/store/seller/apply', input);

export const updateSeller = (input: Partial<SellerFarm>) => storeAuth<{ farm: SellerFarm }>('POST', '/store/seller/me', input);

export const fetchSellerProducts = async () =>
  (await storeAuth<{ products: ShopProduct[] }>('GET', '/store/seller/products')).products;

export const createSellerProduct = (input: SellerProductInput) =>
  storeAuth<{ product: { id: string; handle: string } }>('POST', '/store/seller/products', input);

export const updateSellerProduct = (
  id: string,
  input: Partial<Omit<SellerProductInput, 'variants'>> & { variants?: { id: string; price?: number; mrp?: number | null; stock?: number }[] },
) => storeAuth('POST', `/store/seller/products/${id}`, input);

export const fetchSellerOrders = async (status?: ShipmentStatus[]) =>
  (await storeAuth<{ orders: SellerOrder[] }>('GET', `/store/seller/orders${qs({ status: status?.join(',') })}`)).orders;

export const updateSellerOrder = (
  id: string,
  input: { status: Exclude<ShipmentStatus, 'pending'>; courier?: string; tracking_number?: string; tracking_url?: string; cancel_reason?: string },
) => storeAuth<{ order: SellerOrder }>('POST', `/store/seller/orders/${id}`, input);

export const fetchEarnings = () => storeAuth<{ commission_rate: number; entries: EarningEntry[] }>('GET', '/store/seller/earnings');

export const fetchMe = async () =>
  (await storeAuth<{ customer: { id: string; email: string; first_name: string | null; last_name: string | null; phone: string | null } }>('GET', '/store/customers/me')).customer;
