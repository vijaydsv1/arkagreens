import { useEffect, useState, type FormEvent } from "react";
import { Package } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { PageHero } from "@/components/ui/PageHero";
import { useAuth } from "@/context/AuthContext";
import { changeMyPassword, fetchMyOrders, ApiError, type OrderDetail } from "@/lib/api";

function formatINR(value: number) {
  return `₹${value.toLocaleString("en-IN")}`;
}

const statusLabels: Record<string, string> = {
  new: "Received",
  contacted: "Contacted",
  fulfilled: "Fulfilled",
  cancelled: "Cancelled",
};

const inputClass =
  "w-full rounded-lg border border-forest-900/15 bg-white px-4 py-2.5 text-forest-950 placeholder-ink-300 outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20";

function ProfileSection() {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name ?? "");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess(false);
    setSubmitting(true);
    try {
      await updateProfile(name);
      setSuccess(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-2xl border border-forest-900/10 bg-white p-8">
      <h2 className="font-display text-lg font-semibold text-forest-950">Profile</h2>
      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label className="mb-2 block text-sm font-medium text-forest-950">Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className={inputClass}
          />
        </div>
        <div>
          <label className="mb-2 block text-sm font-medium text-forest-950">Email</label>
          <input type="email" value={user?.email ?? ""} disabled className={`${inputClass} opacity-60`} />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        {success && <p className="text-sm text-forest-700">Profile updated.</p>}
        <button
          type="submit"
          disabled={submitting}
          className="rounded-full bg-forest-900 px-6 py-2.5 text-sm font-medium text-cream transition-colors hover:bg-forest-800 disabled:opacity-60"
        >
          {submitting ? "Saving..." : "Save Changes"}
        </button>
      </form>
    </div>
  );
}

function PasswordSection() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess(false);

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New password and confirmation don't match.");
      return;
    }

    setSubmitting(true);
    try {
      await changeMyPassword({ current_password: currentPassword, new_password: newPassword });
      setSuccess(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mt-6 rounded-2xl border border-forest-900/10 bg-white p-8">
      <h2 className="font-display text-lg font-semibold text-forest-950">Change Password</h2>
      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label className="mb-2 block text-sm font-medium text-forest-950">Current Password</label>
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
            className={inputClass}
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-forest-950">New Password</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 8 characters"
              required
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-forest-950">Confirm Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              className={inputClass}
            />
          </div>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        {success && <p className="text-sm text-forest-700">Password updated successfully.</p>}
        <button
          type="submit"
          disabled={submitting}
          className="rounded-full bg-forest-900 px-6 py-2.5 text-sm font-medium text-cream transition-colors hover:bg-forest-800 disabled:opacity-60"
        >
          {submitting ? "Updating..." : "Update Password"}
        </button>
      </form>
    </div>
  );
}

export function Account() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<OrderDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [ordersError, setOrdersError] = useState(false);

  useEffect(() => {
    fetchMyOrders()
      .then(setOrders)
      .catch(() => setOrdersError(true))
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
            <ProfileSection />
            <PasswordSection />

            <h2 className="mt-12 font-display text-xl font-semibold text-forest-950">Order History</h2>

            {loading && <p className="mt-6 text-ink-500">Loading your orders...</p>}

            {ordersError && (
              <p className="mt-6 text-sm text-red-600">
                Couldn&rsquo;t load your orders. Please refresh the page.
              </p>
            )}

            {!loading && !ordersError && orders.length === 0 && (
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
