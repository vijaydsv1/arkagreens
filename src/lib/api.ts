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
