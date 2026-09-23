import { useEffect, useState } from "react";
import { fetchAdminOrders, updateOrderStatus, type OrderDetail, type FulfillmentStatus } from "@/lib/api";

function formatINR(value: number) {
  return `₹${value.toLocaleString("en-IN")}`;
}

const statusOptions: FulfillmentStatus[] = ["new", "contacted", "fulfilled", "cancelled"];

export function AdminOrders() {
  const [orders, setOrders] = useState<OrderDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  useEffect(() => {
    fetchAdminOrders()
      .then(setOrders)
      .finally(() => setLoading(false));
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
                  {order.payment_method === "razorpay" ? order.payment_status : "Pay later"}
                </span>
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
    </div>
  );
}
