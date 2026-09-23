import { useEffect, useState } from "react";
import { Package } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { PageHero } from "@/components/ui/PageHero";
import { useAuth } from "@/context/AuthContext";
import { fetchMyOrders, type OrderDetail } from "@/lib/api";

function formatINR(value: number) {
  return `₹${value.toLocaleString("en-IN")}`;
}

const statusLabels: Record<string, string> = {
  new: "Received",
  contacted: "Contacted",
  fulfilled: "Fulfilled",
  cancelled: "Cancelled",
};

export function Account() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<OrderDetail[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMyOrders()
      .then(setOrders)
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <PageHero
        eyebrow="My Account"
        title={`Hi, ${user?.name.split(" ")[0] ?? "there"}`}
        description="Your order history and account details."
      />
      <section className="py-24 md:py-32">
        <Container>
          <div className="mx-auto max-w-3xl">
            <h2 className="font-display text-xl font-semibold text-forest-950">Order History</h2>

            {loading && <p className="mt-6 text-ink-500">Loading your orders...</p>}

            {!loading && orders.length === 0 && (
              <div className="mt-6 rounded-2xl border border-forest-900/10 bg-white p-10 text-center">
                <Package className="mx-auto h-8 w-8 text-forest-900/20" />
                <p className="mt-4 text-ink-500">You haven&rsquo;t placed any orders yet.</p>
              </div>
            )}

            <div className="mt-6 space-y-4">
              {orders.map((order) => (
                <div key={order.id} className="rounded-2xl border border-forest-900/10 bg-white p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-display text-base font-semibold text-forest-950">
                      Order #{order.id}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-forest-900/8 px-3 py-1 text-xs font-medium text-forest-900">
                        {statusLabels[order.fulfillment_status] ?? order.fulfillment_status}
                      </span>
                      {order.payment_method === "razorpay" && (
                        <span className="rounded-full bg-gold-500/15 px-3 py-1 text-xs font-medium text-gold-700">
                          {order.payment_status === "paid" ? "Paid" : order.payment_status}
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-ink-500">
                    {new Date(order.created_at).toLocaleDateString("en-IN", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </p>
                  <ul className="mt-4 space-y-2 border-t border-forest-900/8 pt-4">
                    {order.items.map((item, i) => (
                      <li key={i} className="flex justify-between text-sm">
                        <span className="text-ink-700">
                          {item.quantity} &times; {item.name}
                        </span>
                        <span className="font-medium text-forest-950">
                          {formatINR(item.unit_price * item.quantity)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 flex items-center justify-between border-t border-forest-900/8 pt-4">
                    <span className="text-sm font-medium text-forest-950">Total</span>
                    <span className="font-display text-lg font-semibold text-forest-950">
                      {formatINR(order.total)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
