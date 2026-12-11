import { useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, X } from "lucide-react";
import { submitContact } from "@/lib/api";

const field =
  "w-full rounded-xl border border-forest-900/15 bg-white px-4 py-3 text-sm text-ink-900 outline-none transition-colors focus:border-forest-900";

export function SubscribeModal({
  plan,
  onClose,
}: {
  plan: { name: string; price: string; note: string } | null;
  onClose: () => void;
}) {
  const [form, setForm] = useState({ name: "", email: "", phone: "", address: "", varieties: "" });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!plan) return;
    setBusy(true);
    setError("");
    try {
      await submitContact({
        name: form.name,
        email: form.email,
        subject: `Subscription request: ${plan.name}`,
        message: [
          `Plan: ${plan.name} (${plan.price} per month, ${plan.note})`,
          `Phone: ${form.phone}`,
          `Delivery address: ${form.address}`,
          `Preferred varieties: ${form.varieties || "No preference"}`,
        ].join("\n"),
      });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function close() {
    setDone(false);
    setError("");
    onClose();
  }

  return (
    <AnimatePresence>
      {plan && (
        <motion.div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-forest-950/70 p-0 backdrop-blur-sm sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={close}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`Subscribe to ${plan.name}`}
            className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-cream p-7 shadow-soft sm:rounded-3xl sm:p-9"
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={close}
              aria-label="Close"
              className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full text-ink-700 hover:bg-forest-900/8"
            >
              <X className="h-5 w-5" />
            </button>

            {done ? (
              <div className="py-8 text-center">
                <CheckCircle2 className="mx-auto h-12 w-12 text-forest-600" />
                <h3 className="mt-5 font-display text-2xl font-semibold text-forest-950">Request received</h3>
                <p className="mt-3 text-sm leading-relaxed text-ink-500">
                  Thank you! We will contact you shortly to confirm your {plan.name} plan, delivery days and
                  payment.
                </p>
                <button
                  onClick={close}
                  className="mt-7 rounded-full bg-forest-900 px-7 py-3 text-sm font-medium text-cream hover:bg-forest-800"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-4">
                <div>
                  <p className="eyebrow">Subscription Request</p>
                  <h3 className="mt-2 font-display text-2xl font-semibold text-forest-950">{plan.name}</h3>
                  <p className="mt-1 text-sm text-ink-500">
                    {plan.price} / month &middot; {plan.note}
                  </p>
                </div>
                <input required className={field} placeholder="Full name" value={form.name} onChange={set("name")} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <input
                    required
                    type="email"
                    className={field}
                    placeholder="Email"
                    value={form.email}
                    onChange={set("email")}
                  />
                  <input
                    required
                    type="tel"
                    className={field}
                    placeholder="Phone"
                    value={form.phone}
                    onChange={set("phone")}
                  />
                </div>
                <textarea
                  required
                  rows={2}
                  className={field}
                  placeholder="Delivery address"
                  value={form.address}
                  onChange={set("address")}
                />
                <input
                  className={field}
                  placeholder="Preferred varieties (optional)"
                  value={form.varieties}
                  onChange={set("varieties")}
                />
                {error && <p className="text-sm text-red-600">{error}</p>}
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-full bg-forest-900 py-3.5 text-sm font-medium text-cream transition-colors hover:bg-forest-800 disabled:opacity-60"
                >
                  {busy ? "Sending..." : "Send Request"}
                </button>
                <p className="text-center text-xs text-ink-500">
                  No payment now. We confirm the details with you first.
                </p>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
