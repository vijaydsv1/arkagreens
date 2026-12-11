import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { fetchAdminProducts, updateProductStock, type Product } from "@/lib/api";
import { cn } from "@/lib/utils";

const LOW = 10;

function StockRow({ product, onSaved }: { product: Product; onSaved: (p: Product) => void }) {
  const [value, setValue] = useState(String(product.stock_quantity));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const changed = value !== String(product.stock_quantity);

  async function save() {
    const n = Number(value);
    if (!Number.isInteger(n) || n < 0) {
      setError("Enter a whole number, 0 or more");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const updated = await updateProductStock(product.id, n);
      onSaved(updated);
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save");
    } finally {
      setSaving(false);
    }
  }

  const n = Number(product.stock_quantity);
  return (
    <tr>
      <td className="px-5 py-3 font-medium text-forest-950">
        {product.name}
        {!product.is_active && <span className="ml-2 rounded-full bg-forest-900/8 px-2 py-0.5 text-[10px] text-ink-500">Hidden</span>}
      </td>
      <td className="px-5 py-3 capitalize text-ink-500">{product.category}</td>
      <td className="px-5 py-3">
        <span
          className={cn(
            "rounded-full px-2.5 py-1 text-xs font-medium",
            n === 0 ? "bg-red-50 text-red-700" : n <= LOW ? "bg-amber-50 text-amber-700" : "bg-forest-900/8 text-forest-800",
          )}
        >
          {n === 0 ? "Out of stock" : n <= LOW ? "Low" : "In stock"}
        </span>
      </td>
      <td className="px-5 py-3">
        <div className="flex items-center justify-end gap-2">
          <input
            type="number"
            min={0}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && changed && save()}
            aria-label={`Stock for ${product.name}`}
            className="w-24 rounded-lg border border-forest-900/15 px-3 py-1.5 text-right text-sm outline-none focus:border-forest-900"
          />
          <button
            onClick={save}
            disabled={!changed || saving}
            className="flex h-8 w-16 items-center justify-center rounded-lg bg-forest-900 text-xs font-medium text-cream transition-opacity disabled:opacity-30"
          >
            {saved ? <Check className="h-4 w-4" /> : saving ? "..." : "Save"}
          </button>
        </div>
        {error && <p className="mt-1 text-right text-xs text-red-600">{error}</p>}
      </td>
    </tr>
  );
}

export function AdminInventory() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "low">("all");

  useEffect(() => {
    fetchAdminProducts()
      .then(setProducts)
      .finally(() => setLoading(false));
  }, []);

  const q = query.trim().toLowerCase();
  const shown = products.filter(
    (p) => (!q || p.name.toLowerCase().includes(q)) && (filter === "all" || p.stock_quantity <= LOW),
  );
  const lowCount = products.filter((p) => p.stock_quantity <= LOW).length;

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold text-forest-950">Inventory</h1>
      <p className="mt-1 text-sm text-ink-500">
        Update stock quickly. Products at 0 show as &ldquo;Out of Stock&rdquo; on the shop. Use the Products page to add,
        edit or hide items.
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search products"
          aria-label="Search products"
          className="w-full max-w-xs rounded-lg border border-forest-900/15 bg-white px-4 py-2.5 text-sm outline-none focus:border-forest-900"
        />
        {(["all", "low"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              "rounded-full px-4 py-2 text-sm font-medium",
              filter === f ? "bg-forest-900 text-cream" : "border border-forest-900/15 text-ink-700",
            )}
          >
            {f === "all" ? `All (${products.length})` : `Low or out (${lowCount})`}
          </button>
        ))}
      </div>

      {loading && <p className="mt-6 text-ink-500">Loading products...</p>}

      {shown.length > 0 && (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-forest-900/10 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-forest-900/10 text-xs uppercase tracking-wide text-ink-500">
              <tr>
                <th className="px-5 py-3 font-medium">Product</th>
                <th className="px-5 py-3 font-medium">Category</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 text-right font-medium">Stock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-forest-900/8">
              {shown.map((p) => (
                <StockRow
                  key={p.id}
                  product={p}
                  onSaved={(u) => setProducts((prev) => prev.map((x) => (x.id === u.id ? u : x)))}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!loading && shown.length === 0 && <p className="mt-6 text-ink-500">No products to show.</p>}
    </div>
  );
}
