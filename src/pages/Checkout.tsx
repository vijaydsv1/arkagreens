import { useState, useEffect, type ChangeEvent, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, ShoppingBag, CreditCard } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { PageHero } from "@/components/ui/PageHero";
import { Button } from "@/components/ui/Button";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { submitOrder, createPaymentOrder, verifyPayment, ApiError } from "@/lib/api";
import { openRazorpayCheckout } from "@/lib/razorpay";

function formatINR(value: number) {
  return `₹${value.toLocaleString("en-IN")}`;
}

type FormState = { name: string; phone: string; email: string; address: string; notes: string };
const emptyForm: FormState = { name: "", phone: "", email: "", address: "", notes: "" };

export function Checkout() {
  const { lines, subtotal, clear } = useCart();
  const { user } = useAuth();
  const [form, setForm] = useState<FormState>(emptyForm);

  // Logged-in customers get name/email prefilled -- the order is linked to
  // their account server-side automatically via the session cookie either way.
  useEffect(() => {
    if (user) {
      setForm((f) => ({ ...f, name: f.name || user.name, email: f.email || user.email }));
    }
  }, [user]);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [paying, setPaying] = useState(false);
  const [orderId, setOrderId] = useState<number | null>(null);
  const [paidOrderId, setPaidOrderId] = useState<number | null>(null);

  function handleChange(e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  function buildOrderPayload() {
    return {
      customer_name: form.name,
      phone: form.phone,
      email: form.email,
      address: form.address,
      notes: form.notes,
      items: lines.map((l) => ({
        name: l.name,
        unit: l.unit,
        unit_price: l.unitPrice,
        quantity: l.quantity,
      })),
    };
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form.name || !form.phone || !form.email || !form.address) {
      setError("Please fill in all required fields");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const result = await submitOrder(buildOrderPayload());
      setOrderId(result.id);
      clear();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePayNow() {
    if (!form.name || !form.phone || !form.email || !form.address) {
      setError("Please fill in all required fields");
      return;
    }
    setError("");
    setPaying(true);
    try {
      const payOrder = await createPaymentOrder(buildOrderPayload());
      await openRazorpayCheckout({
        key: payOrder.key_id,
        amount: payOrder.amount,
        currency: payOrder.currency,
        order_id: payOrder.razorpay_order_id,
        name: "Arka Greens",
        description: "Order payment",
        prefill: { name: form.name, email: form.email, contact: form.phone },
        theme: { color: "#142a1e" },
        handler: async (response) => {
          try {
            await verifyPayment(response);
            setPaidOrderId(payOrder.db_order_id);
            clear();
          } catch (err) {
            setError(
              err instanceof Error
                ? err.message
                : "Payment verification failed. Please contact us before retrying.",
            );
          } finally {
            setPaying(false);
          }
        },
        modal: { ondismiss: () => setPaying(false) },
      });
    } catch (err) {
      setPaying(false);
      if (err instanceof ApiError && err.status === 503) {
        setError(`${err.message} (see "Submit as Order Inquiry" below)`);
      } else {
        setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      }
    }
  }

  if (paidOrderId !== null) {
    return (
      <>
        <PageHero eyebrow="Payment Received" title="Thank You!" />
        <section className="py-24 md:py-32">
          <Container>
            <div className="mx-auto max-w-lg rounded-2xl border border-gold-500/30 bg-white p-10 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-gold-600" />
              <h2 className="mt-5 font-display text-2xl font-semibold text-forest-950">
                Order #{paidOrderId} confirmed &amp; paid
              </h2>
              <p className="mt-3 text-ink-500">
                Your payment was received successfully. We&rsquo;ll get your order ready and reach
                out with delivery details shortly.
              </p>
              <Button href="/products" variant="outline" className="mt-8">
                Continue Browsing
              </Button>
            </div>
          </Container>
        </section>
      </>
    );
  }

  if (orderId !== null) {
    return (
      <>
        <PageHero eyebrow="Order Inquiry Received" title="Thank You!" />
        <section className="py-24 md:py-32">
          <Container>
            <div className="mx-auto max-w-lg rounded-2xl border border-gold-500/30 bg-white p-10 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-gold-600" />
              <h2 className="mt-5 font-display text-2xl font-semibold text-forest-950">
                Order #{orderId} received
              </h2>
              <p className="mt-3 text-ink-500">
                This is a pay-later inquiry, not a payment. Our team will call or email you
                shortly to confirm availability and arrange payment on delivery.
              </p>
              <Button href="/products" variant="outline" className="mt-8">
                Continue Browsing
              </Button>
            </div>
          </Container>
        </section>
      </>
    );
  }

  if (lines.length === 0) {
    return (
      <>
        <PageHero eyebrow="Checkout" title="Your Cart is Empty" />
        <section className="py-24 md:py-32">
          <Container>
            <div className="mx-auto max-w-lg text-center">
              <ShoppingBag className="mx-auto h-10 w-10 text-forest-900/20" />
              <p className="mt-5 text-ink-500">Add some products before checking out.</p>
              <Button href="/products" className="mt-8">
                Browse Products
              </Button>
            </div>
          </Container>
        </section>
      </>
    );
  }

  return (
    <>
      <PageHero
        eyebrow="Checkout"
        title="Complete Your Order"
        description="Pay securely online with Razorpay, or submit as a pay-later inquiry and we'll arrange payment on delivery."
      />

      <section className="py-24 md:py-32">
        <Container>
          <div className="grid grid-cols-1 gap-14 lg:grid-cols-[1.2fr_1fr]">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="mb-2 block text-sm font-medium text-forest-950">
                  Full Name
                </label>
                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Your name"
                  className="w-full rounded-lg border border-forest-900/15 bg-white px-4 py-2.5 text-forest-950 placeholder-ink-300 outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20"
                />
              </div>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-forest-950">Phone</label>
                  <input
                    type="tel"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="+91 00000 00000"
                    className="w-full rounded-lg border border-forest-900/15 bg-white px-4 py-2.5 text-forest-950 placeholder-ink-300 outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-forest-950">Email</label>
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="your@email.com"
                    className="w-full rounded-lg border border-forest-900/15 bg-white px-4 py-2.5 text-forest-950 placeholder-ink-300 outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20"
                  />
                </div>
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-forest-950">
                  Delivery Address
                </label>
                <textarea
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  rows={3}
                  placeholder="Street, area, city, PIN code"
                  className="w-full resize-none rounded-lg border border-forest-900/15 bg-white px-4 py-2.5 text-forest-950 placeholder-ink-300 outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20"
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-forest-950">
                  Notes (optional)
                </label>
                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                  rows={2}
                  placeholder="Delivery instructions, preferred time, etc."
                  className="w-full resize-none rounded-lg border border-forest-900/15 bg-white px-4 py-2.5 text-forest-950 placeholder-ink-300 outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20"
                />
              </div>
              {error && <p className="text-sm text-red-600">{error}</p>}

              <button
                type="button"
                onClick={handlePayNow}
                disabled={paying || submitting}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-forest-900 py-3.5 text-sm font-medium text-cream transition-colors hover:bg-forest-800 disabled:opacity-60"
              >
                <CreditCard className="h-4 w-4" />
                {paying ? "Opening Payment..." : `Pay ${formatINR(subtotal)} Now`}
              </button>

              <div className="flex items-center gap-4 text-xs text-ink-500">
                <span className="h-px flex-1 bg-forest-900/10" />
                or
                <span className="h-px flex-1 bg-forest-900/10" />
              </div>

              <button
                type="submit"
                disabled={submitting || paying}
                className="w-full rounded-full border border-forest-900/25 py-3.5 text-sm font-medium text-forest-900 transition-colors hover:bg-forest-900/5 disabled:opacity-60"
              >
                {submitting ? "Submitting..." : "Submit as Order Inquiry (Pay Later)"}
              </button>
            </form>

            <div className="h-fit rounded-2xl border border-forest-900/10 bg-white p-8">
              <h2 className="font-display text-lg font-semibold text-forest-950">Order Summary</h2>
              <ul className="mt-6 space-y-4">
                {lines.map((line) => (
                  <li key={line.id} className="flex justify-between text-sm">
                    <span className="text-ink-700">
                      {line.quantity} &times; {line.name}
                      <span className="block text-xs text-ink-500">{line.unit}</span>
                    </span>
                    <span className="font-medium text-forest-950">
                      {formatINR(line.unitPrice * line.quantity)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex items-center justify-between border-t border-forest-900/10 pt-5">
                <span className="font-medium text-forest-950">Subtotal</span>
                <span className="font-display text-xl font-semibold text-forest-950">
                  {formatINR(subtotal)}
                </span>
              </div>
              <p className="mt-4 text-xs leading-relaxed text-ink-500">
                Delivery charges (if any) will be confirmed when we contact you.{" "}
                <Link to="/products" className="text-forest-900 underline">
                  Edit cart
                </Link>
              </p>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
