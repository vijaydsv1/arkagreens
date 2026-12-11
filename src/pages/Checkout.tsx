import { useState, useEffect, type ChangeEvent, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, ShoppingBag, CreditCard, Lock, ShieldCheck, Truck, Leaf } from "lucide-react";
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

const inputClass =
  "w-full rounded-xl border border-forest-900/15 bg-white px-4 py-3 text-sm text-forest-950 placeholder-ink-300 outline-none transition-colors focus:border-forest-900 focus:ring-2 focus:ring-forest-900/10";

function Field({ label, optional, htmlFor, children }: { label: string; optional?: boolean; htmlFor: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-2 flex items-center justify-between text-sm font-medium text-forest-950">
        {label}
        {optional && <span className="text-xs font-normal text-ink-500">Optional</span>}
      </label>
      {children}
    </div>
  );
}

function Confirmation({ eyebrow, title, heading, text }: { eyebrow: string; title: string; heading: string; text: string }) {
  return (
    <>
      <PageHero eyebrow={eyebrow} title={title} />
      <section className="py-24 md:py-32">
        <Container>
          <div className="mx-auto max-w-lg rounded-3xl border border-forest-900/10 bg-white p-10 text-center shadow-soft">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-forest-900/8">
              <CheckCircle2 className="h-8 w-8 text-forest-700" />
            </span>
            <h2 className="mt-6 font-display text-2xl font-semibold text-forest-950">{heading}</h2>
            <p className="mt-3 leading-relaxed text-ink-500">{text}</p>
            <Button href="/products" variant="outline" className="mt-8">
              Continue Browsing
            </Button>
          </div>
        </Container>
      </section>
    </>
  );
}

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
        theme: { color: "#1a4d2e" },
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
      }, (failure) => {
        setError(failure.error.description || "Payment failed. Please try again or submit as an order inquiry.");
        setPaying(false);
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
      <Confirmation
        eyebrow="Payment Received"
        title="Thank You!"
        heading={`Order #${paidOrderId} confirmed and paid`}
        text="Your payment was received successfully. We will get your order ready and contact you with delivery details shortly."
      />
    );
  }

  if (orderId !== null) {
    return (
      <Confirmation
        eyebrow="Order Inquiry Received"
        title="Thank You!"
        heading={`Order #${orderId} received`}
        text="This is a pay-later inquiry, not a payment. Our team will call or email you shortly to confirm availability and arrange payment on delivery."
      />
    );
  }

  if (lines.length === 0) {
    return (
      <>
        <PageHero eyebrow="Checkout" title="Your Cart is Empty" />
        <section className="py-24 md:py-32">
          <Container>
            <div className="mx-auto max-w-lg text-center">
              <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-forest-900/6">
                <ShoppingBag className="h-9 w-9 text-forest-900/30" />
              </span>
              <p className="mt-6 text-ink-500">Add some products before checking out.</p>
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
        eyebrow="Secure Checkout"
        title="Complete Your Order"
        description="Pay securely online with Razorpay, or submit a pay-later inquiry and we will arrange payment on delivery."
      />

      <section className="py-16 md:py-24">
        <Container>
          <div className="mb-10 flex items-center justify-center gap-3 text-xs font-medium sm:gap-5 sm:text-sm">
            {["Cart", "Your details", "Payment"].map((step, i) => (
              <div key={step} className="flex items-center gap-3 sm:gap-5">
                <span className="flex items-center gap-2">
                  <span
                    className={
                      i < 2
                        ? "flex h-7 w-7 items-center justify-center rounded-full bg-forest-900 text-xs text-cream"
                        : "flex h-7 w-7 items-center justify-center rounded-full border border-forest-900/25 text-xs text-ink-500"
                    }
                  >
                    {i + 1}
                  </span>
                  <span className={i < 2 ? "text-forest-950" : "text-ink-500"}>{step}</span>
                </span>
                {i < 2 && <span className="h-px w-6 bg-forest-900/20 sm:w-12" />}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.25fr_1fr] lg:gap-14">
            <form onSubmit={handleSubmit} className="space-y-6" noValidate>
              <div className="space-y-5 rounded-3xl border border-forest-900/10 bg-white p-7 md:p-9">
                <h2 className="font-display text-lg font-semibold text-forest-950">Contact details</h2>
                <Field label="Full name" htmlFor="name">
                  <input id="name" type="text" name="name" autoComplete="name" value={form.name} onChange={handleChange} placeholder="Your full name" className={inputClass} />
                </Field>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <Field label="Phone" htmlFor="phone">
                    <input id="phone" type="tel" name="phone" autoComplete="tel" value={form.phone} onChange={handleChange} placeholder="+91 00000 00000" className={inputClass} />
                  </Field>
                  <Field label="Email" htmlFor="email">
                    <input id="email" type="email" name="email" autoComplete="email" value={form.email} onChange={handleChange} placeholder="you@example.com" className={inputClass} />
                  </Field>
                </div>
              </div>

              <div className="space-y-5 rounded-3xl border border-forest-900/10 bg-white p-7 md:p-9">
                <h2 className="font-display text-lg font-semibold text-forest-950">Delivery</h2>
                <Field label="Delivery address" htmlFor="address">
                  <textarea id="address" name="address" autoComplete="street-address" value={form.address} onChange={handleChange} rows={3} placeholder="House or flat, street, area, city, PIN code" className={`${inputClass} resize-none`} />
                </Field>
                <Field label="Notes" optional htmlFor="notes">
                  <textarea id="notes" name="notes" value={form.notes} onChange={handleChange} rows={2} placeholder="Delivery instructions, preferred time and so on" className={`${inputClass} resize-none`} />
                </Field>
              </div>

              {error && (
                <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </p>
              )}

              <div className="space-y-4 rounded-3xl border border-forest-900/10 bg-white p-7 md:p-9">
                <h2 className="font-display text-lg font-semibold text-forest-950">Payment</h2>
                <button
                  type="button"
                  onClick={handlePayNow}
                  disabled={paying || submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-forest-900 py-4 text-sm font-medium text-cream shadow-[0_10px_30px_-10px_rgba(15,44,26,0.5)] transition-colors hover:bg-forest-800 disabled:opacity-60"
                >
                  <CreditCard className="h-4 w-4" />
                  {paying ? "Opening payment..." : `Pay ${formatINR(subtotal)} securely`}
                </button>
                <p className="flex items-center justify-center gap-2 text-xs text-ink-500">
                  <Lock className="h-3.5 w-3.5" /> Payments are processed securely by Razorpay
                </p>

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
                  {submitting ? "Submitting..." : "Submit as order inquiry (pay later)"}
                </button>
              </div>
            </form>

            <aside className="h-fit overflow-hidden rounded-3xl bg-forest-950 text-cream shadow-soft lg:sticky lg:top-32">
              <div className="p-8">
                <h2 className="font-display text-lg font-semibold">Order summary</h2>
                <ul className="mt-6 space-y-4">
                  {lines.map((line) => (
                    <li key={line.id} className="flex items-start gap-4 text-sm">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cream/10 text-gold-400">
                        <Leaf className="h-5 w-5" />
                      </span>
                      <span className="flex-1">
                        <span className="block font-medium">{line.name}</span>
                        <span className="block text-xs text-cream/60">
                          {line.unit} &times; {line.quantity}
                        </span>
                      </span>
                      <span className="font-medium">{formatINR(line.unitPrice * line.quantity)}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-6 space-y-2 border-t border-cream/15 pt-5 text-sm">
                  <div className="flex justify-between text-cream/70">
                    <span>Subtotal</span>
                    <span>{formatINR(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-cream/70">
                    <span>Delivery</span>
                    <span>Confirmed by our team</span>
                  </div>
                  <div className="flex items-center justify-between pt-3">
                    <span className="font-medium">Total</span>
                    <span className="font-display text-2xl font-semibold text-gold-300">{formatINR(subtotal)}</span>
                  </div>
                </div>
                <Link to="/products" className="mt-5 inline-block text-xs text-cream/60 underline hover:text-cream">
                  Edit cart
                </Link>
              </div>
              <div className="space-y-3 border-t border-cream/10 bg-cream/[0.04] px-8 py-6 text-xs text-cream/70">
                <p className="flex items-center gap-3">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-gold-400" /> Secure online payment
                </p>
                <p className="flex items-center gap-3">
                  <Truck className="h-4 w-4 shrink-0 text-gold-400" /> We confirm delivery details with you
                </p>
              </div>
            </aside>
          </div>
        </Container>
      </section>
    </>
  );
}
