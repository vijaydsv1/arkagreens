import { Link, useNavigate } from "react-router-dom";
import { X, Minus, Plus, ShoppingBag, Trash2, Leaf, Lock, ArrowRight } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { cn } from "@/lib/utils";

function formatINR(value: number) {
  return `₹${value.toLocaleString("en-IN")}`;
}

export function CartDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { lines, subtotal, itemCount, setQuantity, removeItem } = useCart();
  const navigate = useNavigate();

  return (
    <>
      <div
        className={cn(
          "fixed inset-0 z-[60] bg-forest-950/50 backdrop-blur-sm transition-opacity duration-300",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={onClose}
      />
      <aside
        className={cn(
          "fixed inset-y-0 right-0 z-[70] flex w-full max-w-md flex-col bg-cream shadow-2xl transition-transform duration-300",
          open ? "translate-x-0" : "translate-x-full",
        )}
        aria-hidden={!open}
        aria-label="Shopping cart"
      >
        <div className="flex items-center justify-between bg-forest-950 px-6 py-5 text-cream">
          <div className="flex items-center gap-3">
            <ShoppingBag className="h-5 w-5 text-gold-400" />
            <h2 className="font-display text-lg font-semibold">Your Cart</h2>
            {itemCount > 0 && (
              <span className="rounded-full bg-gold-500 px-2.5 py-0.5 text-xs font-semibold text-white">
                {itemCount}
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            aria-label="Close cart"
            className="flex h-9 w-9 items-center justify-center rounded-full text-cream/80 transition-colors hover:bg-cream/10 hover:text-cream"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-6">
          {lines.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <span className="flex h-20 w-20 items-center justify-center rounded-full bg-forest-900/6">
                <ShoppingBag className="h-9 w-9 text-forest-900/30" />
              </span>
              <p className="mt-6 font-display text-lg font-semibold text-forest-950">Your cart is empty</p>
              <p className="mt-2 max-w-[16rem] text-sm text-ink-500">
                Add some fresh microgreens, sprouts or edible flowers to get started.
              </p>
              <Link
                to="/products"
                onClick={onClose}
                className="mt-7 inline-flex items-center gap-2 rounded-full bg-forest-900 px-6 py-3 text-sm font-medium text-cream hover:bg-forest-800"
              >
                Browse Products <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <ul className="space-y-3">
              {lines.map((line) => (
                <li
                  key={line.id}
                  className="flex items-start gap-4 rounded-2xl border border-forest-900/8 bg-white p-4"
                >
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-forest-600/20 to-forest-900/5 text-forest-800">
                    <Leaf className="h-6 w-6" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-sm font-semibold text-forest-950">{line.name}</p>
                    <p className="text-xs text-ink-500">
                      {line.unit} &middot; {formatINR(line.unitPrice)} each
                    </p>
                    <div className="mt-3 inline-flex items-center gap-1 rounded-full border border-forest-900/15 p-0.5">
                      <button
                        onClick={() => setQuantity(line.id, line.quantity - 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-full text-forest-900 hover:bg-forest-900/8"
                        aria-label={`Decrease quantity for ${line.name}`}
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-7 text-center text-sm font-medium">{line.quantity}</span>
                      <button
                        onClick={() => setQuantity(line.id, line.quantity + 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-full text-forest-900 hover:bg-forest-900/8"
                        aria-label={`Increase quantity for ${line.name}`}
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  <div className="flex h-full flex-col items-end justify-between gap-4">
                    <p className="font-display text-sm font-semibold text-forest-950">
                      {formatINR(line.unitPrice * line.quantity)}
                    </p>
                    <button
                      onClick={() => removeItem(line.id)}
                      className="text-ink-300 transition-colors hover:text-red-600"
                      aria-label={`Remove ${line.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {lines.length > 0 && (
          <div className="border-t border-forest-900/10 bg-white px-6 py-6">
            <div className="flex items-center justify-between">
              <span className="text-sm text-ink-500">Subtotal</span>
              <span className="font-display text-xl font-semibold text-forest-950">{formatINR(subtotal)}</span>
            </div>
            <p className="mt-1 text-xs text-ink-500">Delivery charges, if any, are confirmed at checkout.</p>
            <button
              onClick={() => {
                onClose();
                navigate("/checkout");
              }}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-forest-900 py-3.5 text-sm font-medium text-cream shadow-[0_10px_30px_-10px_rgba(15,44,26,0.5)] transition-colors hover:bg-forest-800"
            >
              <Lock className="h-4 w-4" /> Proceed to Checkout
            </button>
            <button
              onClick={onClose}
              className="mt-3 w-full text-center text-sm text-ink-500 hover:text-forest-900"
            >
              Continue shopping
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
