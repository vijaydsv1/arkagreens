const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8001";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const detail = await res.json().catch(() => null);
    throw new ApiError(
      typeof detail?.detail === "string" ? detail.detail : "Something went wrong. Please try again.",
      res.status,
    );
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, { credentials: "include" });
  return handleResponse<T>(res);
}

async function send<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return handleResponse<T>(res);
}

async function post<T>(path: string, body: unknown): Promise<T> {
  return send<T>("POST", path, body);
}

// ---------------------------------------------------------------------------
// Contact / newsletter
// ---------------------------------------------------------------------------

export interface ContactPayload {
  name: string;
  email: string;
  subject?: string;
  message: string;
}

export function submitContact(payload: ContactPayload) {
  return post<{ id: number }>("/api/contact", payload);
}

export function subscribeNewsletter(email: string) {
  return post<{ id: number }>("/api/newsletter", { email });
}

// ---------------------------------------------------------------------------
// Orders / payments
// ---------------------------------------------------------------------------

export interface OrderItemPayload {
  name: string;
  unit: string;
  unit_price: number;
  quantity: number;
}

export interface OrderPayload {
  customer_name: string;
  phone: string;
  email: string;
  address: string;
  notes?: string;
  items: OrderItemPayload[];
}

export function submitOrder(payload: OrderPayload) {
  return post<{ id: number; total: number }>("/api/orders", payload);
}

export type PaymentOrderPayload = OrderPayload;

export interface PaymentOrderResult {
  db_order_id: number;
  razorpay_order_id: string;
  amount: number;
  currency: string;
  key_id: string;
}

export function createPaymentOrder(payload: PaymentOrderPayload) {
  return post<PaymentOrderResult>("/api/payments/create-order", payload);
}

export interface PaymentVerifyPayload {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export function verifyPayment(payload: PaymentVerifyPayload) {
  return post<{ db_order_id: number; payment_status: string }>("/api/payments/verify", payload);
}

export interface OrderDetail {
  id: number;
  customer_name: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
  total: number;
  created_at: string;
  payment_method: string;
  payment_status: string;
  fulfillment_status: string;
  items: OrderItemPayload[];
}

export function fetchMyOrders() {
  return get<OrderDetail[]>("/api/customers/me/orders");
}

export function updateMyProfile(payload: { name: string }) {
  return send<AuthUser>("PATCH", "/api/customers/me", payload);
}

export function changeMyPassword(payload: { current_password: string; new_password: string }) {
  return send<void>("POST", "/api/customers/me/change-password", payload);
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: "customer" | "admin";
}

export function signup(payload: { name: string; email: string; password: string }) {
  return post<AuthUser>("/api/auth/signup", payload);
}

export function login(payload: { email: string; password: string }) {
  return post<AuthUser>("/api/auth/login", payload);
}

export function logout() {
  return send<void>("POST", "/api/auth/logout");
}

export function fetchMe() {
  return get<AuthUser>("/api/auth/me");
}

// ---------------------------------------------------------------------------
// Products
// ---------------------------------------------------------------------------

export type ProductCategory = "microgreen" | "sprout" | "flower" | "kit";

export interface HowToGrowStep {
  title: string;
  description: string;
}

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  benefits: string;
  price: number;
  unit: string;
  stock_quantity: number;
  is_active: boolean;
  is_featured: boolean;
  image_url: string | null;
  details: string[] | null;
  // Per-product growing-guide overrides -- null means "use the shared
  // category guide" (src/data/products.ts categoryGuides).
  guide_description: string | null;
  guide_harvest_window: string | null;
  guide_shelf_life: string | null;
  guide_how_to_grow: HowToGrowStep[] | null;
  guide_storage_seeds: string | null;
  guide_storage_harvested: string | null;
  guide_how_to_use: string[] | null;
  created_at: string;
  updated_at: string;
}

export function fetchProducts(category?: ProductCategory) {
  const query = category ? `?category=${category}` : "";
  return get<Product[]>(`/api/products${query}`);
}

export function fetchProduct(id: string) {
  return get<Product>(`/api/products/${id}`);
}

export interface ProductPayload {
  id: string;
  name: string;
  category: ProductCategory;
  benefits: string;
  price: number;
  unit: string;
  stock_quantity: number;
  is_active: boolean;
  is_featured: boolean;
  details?: string[] | null;
  guide_description?: string | null;
  guide_harvest_window?: string | null;
  guide_shelf_life?: string | null;
  guide_how_to_grow?: HowToGrowStep[] | null;
  guide_storage_seeds?: string | null;
  guide_storage_harvested?: string | null;
  guide_how_to_use?: string[] | null;
}

export function createProduct(payload: ProductPayload) {
  return post<Product>("/api/products", payload);
}

export function updateProduct(id: string, payload: Partial<Omit<ProductPayload, "id">>) {
  return send<Product>("PUT", `/api/products/${id}`, payload);
}

export function deleteProduct(id: string) {
  return send<void>("DELETE", `/api/products/${id}`);
}

export async function uploadProductImage(id: string, file: File) {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(`${API_URL}/api/products/${id}/image`, {
    method: "POST",
    credentials: "include",
    body: formData,
  });
  return handleResponse<Product>(res);
}

// ---------------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------------

export interface AdminStats {
  total_orders: number;
  new_orders: number;
  total_products: number;
  low_stock_products: number;
  unread_messages: number;
  subscribers: number;
  customers: number;
}

export function fetchAdminStats() {
  return get<AdminStats>("/api/admin/stats");
}

export function fetchAdminProducts() {
  return get<Product[]>("/api/admin/products");
}

export function fetchAdminOrders() {
  return get<OrderDetail[]>("/api/admin/orders");
}

export type FulfillmentStatus = "new" | "contacted" | "fulfilled" | "cancelled";

export function updateOrderStatus(id: number, fulfillment_status: FulfillmentStatus) {
  return send<OrderDetail>("PATCH", `/api/admin/orders/${id}`, { fulfillment_status });
}

export function adminChangePassword(payload: { current_password: string; new_password: string }) {
  return send<void>("POST", "/api/admin/change-password", payload);
}

// ---------------------------------------------------------------------------
// Workshops
// ---------------------------------------------------------------------------

export interface Workshop {
  id: string;
  level: string;
  name: string;
  duration: string;
  schedule: string;
  tagline: string;
  price: number | null;
  is_featured: boolean;
  is_active: boolean;
  sort_order: number;
  topics: string[];
  created_at: string;
  updated_at: string;
}

export function fetchWorkshops() {
  return get<Workshop[]>("/api/workshops");
}

export function fetchAdminWorkshops() {
  return get<Workshop[]>("/api/admin/workshops");
}

export interface WorkshopPayload {
  id: string;
  level: string;
  name: string;
  duration: string;
  schedule: string;
  tagline: string;
  price: number | null;
  is_featured: boolean;
  is_active: boolean;
  sort_order: number;
  topics: string[];
}

export function createWorkshop(payload: WorkshopPayload) {
  return post<Workshop>("/api/workshops", payload);
}

export function updateWorkshop(id: string, payload: Partial<Omit<WorkshopPayload, "id">>) {
  return send<Workshop>("PUT", `/api/workshops/${id}`, payload);
}

export function deleteWorkshop(id: string) {
  return send<void>("DELETE", `/api/workshops/${id}`);
}

// ---------------------------------------------------------------------------
// Business profile (invoice/quotation letterhead details)
// ---------------------------------------------------------------------------

export interface BusinessProfile {
  company_name: string;
  address: string;
  gstin: string;
  phone: string;
  email: string;
  bank_name: string;
  bank_account_number: string;
  bank_ifsc: string;
  terms: string;
  signature_url: string | null;
  updated_at: string;
}

export function fetchBusinessProfile() {
  return get<BusinessProfile>("/api/admin/business-profile");
}

export function updateBusinessProfile(
  payload: Omit<BusinessProfile, "updated_at" | "signature_url">,
) {
  return send<BusinessProfile>("PUT", "/api/admin/business-profile", payload);
}

export async function uploadBusinessSignature(file: File) {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(`${API_URL}/api/admin/business-profile/signature`, {
    method: "POST",
    credentials: "include",
    body: formData,
  });
  return handleResponse<BusinessProfile>(res);
}

export function removeBusinessSignature() {
  return send<BusinessProfile>("DELETE", "/api/admin/business-profile/signature");
}

// ---------------------------------------------------------------------------
// Quotations
// ---------------------------------------------------------------------------

export type QuotationStatus = "draft" | "sent" | "accepted" | "rejected";

export interface QuotationItem {
  name: string;
  description: string;
  unit: string;
  unit_price: number;
  quantity: number;
  taxable: boolean;
}

export interface Quotation {
  id: number;
  customer_name: string;
  company_name: string;
  phone: string;
  email: string;
  address: string;
  customer_gstin: string;
  activity_name: string;
  activity_participants: string;
  activity_date: string | null;
  activity_timing: string;
  valid_until: string;
  tax_rate: number;
  rounding_adjustment: number;
  notes: string;
  terms: string;
  inclusions_title: string;
  inclusions: string;
  prepared_by: string;
  prepared_by_title: string;
  status: QuotationStatus;
  subtotal: number;
  tax_amount: number;
  total: number;
  created_at: string;
  updated_at: string;
  items: QuotationItem[];
}

export interface QuotationPayload {
  customer_name: string;
  company_name?: string;
  phone?: string;
  email?: string;
  address?: string;
  customer_gstin?: string;
  activity_name?: string;
  activity_participants?: string;
  activity_date?: string | null;
  activity_timing?: string;
  valid_until: string;
  tax_rate: number;
  rounding_adjustment?: number;
  notes?: string;
  terms?: string;
  inclusions_title?: string;
  inclusions?: string;
  prepared_by?: string;
  prepared_by_title?: string;
  items: QuotationItem[];
}

export function fetchAdminQuotations() {
  return get<Quotation[]>("/api/admin/quotations");
}

export function createQuotation(payload: QuotationPayload) {
  return post<Quotation>("/api/admin/quotations", payload);
}

export function updateQuotation(id: number, payload: Partial<QuotationPayload> & { status?: QuotationStatus }) {
  return send<Quotation>("PUT", `/api/admin/quotations/${id}`, payload);
}

export function deleteQuotation(id: number) {
  return send<void>("DELETE", `/api/admin/quotations/${id}`);
}


// ---------------------------------------------------------------------------
// Admin: stock, inbox, subscribers, customers, site photos
// ---------------------------------------------------------------------------

export function mediaUrl(path: string) {
  return path.startsWith("http") ? path : `${API_URL}${path}`;
}

export function updateProductStock(id: string, stock_quantity: number) {
  return send<Product>("PATCH", `/api/admin/products/${id}/stock`, { stock_quantity });
}

export interface InboxMessage {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export function fetchMessages() {
  return get<InboxMessage[]>("/api/admin/messages");
}
export function setMessageRead(id: number, is_read: boolean) {
  return send<InboxMessage>("PATCH", `/api/admin/messages/${id}`, { is_read });
}
export function deleteMessage(id: number) {
  return send<void>("DELETE", `/api/admin/messages/${id}`);
}

export interface Subscriber {
  id: number;
  email: string;
  created_at: string;
}
export function fetchSubscribers() {
  return get<Subscriber[]>("/api/admin/subscribers");
}
export function deleteSubscriber(id: number) {
  return send<void>("DELETE", `/api/admin/subscribers/${id}`);
}

export interface Customer {
  id: number;
  name: string;
  email: string;
  created_at: string;
  order_count: number;
  total_spent: number;
}
export function fetchCustomers() {
  return get<Customer[]>("/api/admin/customers");
}

export interface SiteSlot {
  key: string;
  label: string;
  url: string | null;
}
export function fetchSiteImages() {
  return get<Record<string, string>>("/api/site-images");
}
export function fetchSiteSlots() {
  return get<SiteSlot[]>("/api/admin/site-slots");
}
export async function uploadSiteImage(key: string, file: File) {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(`${API_URL}/api/admin/site-images/${key}`, {
    method: "POST",
    credentials: "include",
    body: formData,
  });
  return handleResponse<{ key: string; url: string }>(res);
}
export function resetSiteImage(key: string) {
  return send<void>("DELETE", `/api/admin/site-images/${key}`);
}

// ---------------------------------------------------------------------------
// Invoices (admin-created sales invoices: workshops, bulk orders, services...)
// ---------------------------------------------------------------------------

export type InvoiceStatus = "draft" | "sent" | "partially_paid" | "paid" | "cancelled";
export type InvoiceCategory = "workshop" | "products" | "service" | "other";

export interface Invoice {
  id: number;
  invoice_number: string;
  category: InvoiceCategory;
  customer_name: string;
  company_name: string;
  phone: string;
  email: string;
  address: string;
  customer_gstin: string;
  activity_name: string;
  activity_participants: string;
  activity_date: string | null;
  activity_timing: string;
  invoice_date: string;
  due_date: string;
  tax_rate: number;
  rounding_adjustment: number;
  notes: string;
  terms: string;
  inclusions_title: string;
  inclusions: string;
  prepared_by: string;
  prepared_by_title: string;
  status: InvoiceStatus;
  amount_paid: number;
  payment_method: string;
  quotation_id: number | null;
  subtotal: number;
  tax_amount: number;
  total: number;
  created_at: string;
  updated_at: string;
  items: QuotationItem[];
}

export interface InvoicePayload {
  category: InvoiceCategory;
  customer_name: string;
  company_name?: string;
  phone?: string;
  email?: string;
  address?: string;
  customer_gstin?: string;
  activity_name?: string;
  activity_participants?: string;
  activity_date?: string | null;
  activity_timing?: string;
  invoice_date?: string;
  due_date: string;
  tax_rate: number;
  rounding_adjustment?: number;
  notes?: string;
  terms?: string;
  inclusions_title?: string;
  inclusions?: string;
  prepared_by?: string;
  prepared_by_title?: string;
  status?: InvoiceStatus;
  amount_paid?: number;
  payment_method?: string;
  items: QuotationItem[];
}

export function fetchAdminInvoices() {
  return get<Invoice[]>("/api/admin/invoices");
}

export function createInvoice(payload: InvoicePayload) {
  return post<Invoice>("/api/admin/invoices", payload);
}

export function updateInvoice(id: number, payload: Partial<InvoicePayload>) {
  return send<Invoice>("PUT", `/api/admin/invoices/${id}`, payload);
}

export function deleteInvoice(id: number) {
  return send<void>("DELETE", `/api/admin/invoices/${id}`);
}

export function invoiceFromQuotation(quotationId: number) {
  return post<Invoice>(`/api/admin/invoices/from-quotation/${quotationId}`, {});
}
