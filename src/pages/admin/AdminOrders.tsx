import { useEffect, useState } from "react";
import { FileText } from "lucide-react";
import {
  fetchAdminOrders,
  updateOrderStatus,
  fetchBusinessProfile,
  type OrderDetail,
  type FulfillmentStatus,
  type BusinessProfile,
} from "@/lib/api";
import { buildInvoicePdf, formatDocNumber, computeDailySequence } from "@/lib/invoice";
import { PdfPreviewModal, type PdfPreview } from "@/components/admin/PdfPreviewModal";

function formatINR(value: number) {
  return `₹${value.toLocaleString("en-IN")}`;
}

const statusOptions: FulfillmentStatus[] = ["new", "contacted", "fulfilled", "cancelled"];

function paymentStatusLabel(order: OrderDetail) {
  if (order.payment_method !== "razorpay") return "Pay on Delivery (Inquiry)";
  return order.payment_status === "paid" ? "Paid" : order.payment_status;
}

export function AdminOrders() {
  const [orders, setOrders] = useState<OrderDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [business, setBusiness] = useState<BusinessProfile | null>(null);
  const [preview, setPreview] = useState<PdfPreview | null>(null);

  useEffect(() => {
    fetchAdminOrders()
      .then(setOrders)
      .finally(() => setLoading(false));
    fetchBusinessProfile().then(setBusiness);
  }, []);

  async function handleStatusChange(id: number, status: FulfillmentStatus) {
    setUpdatingId(id);
    try {
      const updated = await updateOrderStatus(id, status);
      setOrders((prev) => prev.map((o) => (o.id === id ? updated : o)));
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleInvoice(order: OrderDetail) {
    if (!business) return;
    const date = new Date(order.created_at);
    const sequence = computeDailySequence(orders, order.id);
    const doc = await buildInvoicePdf(business, {
      documentType: "INVOICE",
      documentNumber: formatDocNumber("INV", date, sequence),
      date,
      statusLabel: paymentStatusLabel(order),
      billTo: {
        name: order.customer_name,
        address: order.address,
        phone: order.phone,
        email: order.email,
      },
      items: order.items.map((item) => ({
        name: item.name,
        unit: item.unit,
        quantity: item.quantity,
        unitPrice: item.unit_price,
      })),
      taxRate: 0,
      notes: order.notes || undefined,
    });
    setPreview({ doc, filename: `Invoice-${order.id}.pdf` });
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold text-forest-950">Orders</h1>

      {loading && <p className="mt-6 text-ink-500">Loading orders...</p>}

      {!loading && orders.length === 0 && (
        <p className="mt-6 text-ink-500">No orders yet.</p>
      )}

      <div className="mt-6 space-y-4">
        {orders.map((order) => (
          <div key={order.id} className="rounded-2xl border border-forest-900/10 bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-display text-base font-semibold text-forest-950">
                  Order #{order.id} — {order.customer_name}
                </p>
                <p className="mt-1 text-xs text-ink-500">
                  {order.phone} · {order.email}
                </p>
                <p className="mt-1 text-xs text-ink-500">{order.address}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-forest-900/8 px-3 py-1 text-xs font-medium text-forest-900">
                  {paymentStatusLabel(order)}
                </span>
                <button
                  onClick={() => handleInvoice(order)}
                  disabled={!business}
                  title="Preview Invoice PDF"
                  className="flex items-center gap-1.5 rounded-lg border border-forest-900/15 px-3 py-1.5 text-xs font-medium text-forest-900 transition-colors hover:bg-forest-900/6 disabled:opacity-50"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Invoice
                </button>
                <select
                  value={order.fulfillment_status}
                  disabled={updatingId === order.id}
                  onChange={(e) => handleStatusChange(order.id, e.target.value as FulfillmentStatus)}
                  className="rounded-lg border border-forest-900/15 bg-white px-3 py-1.5 text-xs font-medium text-forest-950 outline-none focus:border-gold-500"
                >
                  {statusOptions.map((s) => (
                    <option key={s} value={s}>
                      {s.charAt(0).toUpperCase() + s.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <ul className="mt-4 space-y-1 border-t border-forest-900/8 pt-4">
              {order.items.map((item, i) => (
                <li key={i} className="flex justify-between text-sm">
                  <span className="text-ink-700">
                    {item.quantity} &times; {item.name}
                  </span>
                  <span className="text-forest-950">{formatINR(item.unit_price * item.quantity)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex items-center justify-between border-t border-forest-900/8 pt-3">
              <span className="text-xs text-ink-500">
                {new Date(order.created_at).toLocaleString("en-IN")}
              </span>
              <span className="font-display text-base font-semibold text-forest-950">
                {formatINR(order.total)}
              </span>
            </div>
            {order.notes && (
              <p className="mt-2 text-xs italic text-ink-500">Notes: {order.notes}</p>
            )}
          </div>
        ))}
      </div>

      <PdfPreviewModal preview={preview} onClose={() => setPreview(null)} />
    </div>
  );
}
