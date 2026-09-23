const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8001";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const detail = await res.json().catch(() => null);
    throw new ApiError(
      typeof detail?.detail === "string" ? detail.detail : "Something went wrong. Please try again.",
      res.status,
    );
  }

  return res.json() as Promise<T>;
}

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
