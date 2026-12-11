import { useEffect, useState, type FormEvent } from "react";
import { Plus, Pencil, Trash2, Upload, X, ChevronDown, ChevronUp } from "lucide-react";
import {
  fetchAdminProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadProductImage,
  ApiError,
  type Product,
  type ProductCategory,
} from "@/lib/api";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8001";

function formatINR(value: number) {
  return `₹${value.toLocaleString("en-IN")}`;
}

const categories: ProductCategory[] = ["microgreen", "sprout", "flower", "kit"];

const inputClass =
  "w-full rounded-lg border border-forest-900/15 bg-white px-3 py-2 text-sm text-forest-950 outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20";

type HowToGrowStepForm = { title: string; description: string };

type FormState = {
  id: string;
  name: string;
  category: ProductCategory;
  benefits: string;
  price: string;
  unit: string;
  stock_quantity: string;
  is_active: boolean;
  is_featured: boolean;
  guide_description: string;
  guide_harvest_window: string;
  guide_shelf_life: string;
  guide_how_to_grow: HowToGrowStepForm[];
  guide_storage_seeds: string;
  guide_storage_harvested: string;
  guide_how_to_use: string[];
};

const emptyForm: FormState = {
  id: "",
  name: "",
  category: "microgreen",
  benefits: "",
  price: "",
  unit: "",
  stock_quantity: "0",
  is_active: true,
  is_featured: false,
  guide_description: "",
  guide_harvest_window: "",
  guide_shelf_life: "",
  guide_how_to_grow: [],
  guide_storage_seeds: "",
  guide_storage_harvested: "",
  guide_how_to_use: [],
};

function hasGuideOverride(product: Product) {
  return Boolean(
    product.guide_description ||
      product.guide_harvest_window ||
      product.guide_shelf_life ||
      product.guide_how_to_grow ||
      product.guide_storage_seeds ||
      product.guide_storage_harvested ||
      product.guide_how_to_use,
  );
}

export function AdminProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<ProductCategory | "all">("all");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [showGuide, setShowGuide] = useState(false);

  function loadProducts() {
    setLoading(true);
    fetchAdminProducts()
      .then(setProducts)
      .finally(() => setLoading(false));
  }

  useEffect(loadProducts, []);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setImageFile(null);
    setShowGuide(false);
    setError("");
    setShowForm(true);
  }

  function openEdit(product: Product) {
    setEditing(product);
    setForm({
      id: product.id,
      name: product.name,
      category: product.category,
      benefits: product.benefits,
      price: String(product.price),
      unit: product.unit,
      stock_quantity: String(product.stock_quantity),
      is_active: product.is_active,
      is_featured: product.is_featured,
      guide_description: product.guide_description ?? "",
      guide_harvest_window: product.guide_harvest_window ?? "",
      guide_shelf_life: product.guide_shelf_life ?? "",
      guide_how_to_grow: product.guide_how_to_grow ?? [],
      guide_storage_seeds: product.guide_storage_seeds ?? "",
      guide_storage_harvested: product.guide_storage_harvested ?? "",
      guide_how_to_use: product.guide_how_to_use ?? [],
    });
    setImageFile(null);
    setShowGuide(hasGuideOverride(product));
    setError("");
    setShowForm(true);
  }

  async function handleDelete(product: Product) {
    if (!confirm(`Delete "${product.name}"? This can't be undone.`)) return;
    await deleteProduct(product.id);
    setProducts((prev) => prev.filter((p) => p.id !== product.id));
  }

  function addGrowStep() {
    setForm((f) => ({
      ...f,
      guide_how_to_grow: [...f.guide_how_to_grow, { title: "", description: "" }],
    }));
  }

  function updateGrowStep(index: number, patch: Partial<HowToGrowStepForm>) {
    setForm((f) => ({
      ...f,
      guide_how_to_grow: f.guide_how_to_grow.map((s, i) => (i === index ? { ...s, ...patch } : s)),
    }));
  }

  function removeGrowStep(index: number) {
    setForm((f) => ({ ...f, guide_how_to_grow: f.guide_how_to_grow.filter((_, i) => i !== index) }));
  }

  function addUsageBullet() {
    setForm((f) => ({ ...f, guide_how_to_use: [...f.guide_how_to_use, ""] }));
  }

  function updateUsageBullet(index: number, value: string) {
    setForm((f) => ({
      ...f,
      guide_how_to_use: f.guide_how_to_use.map((b, i) => (i === index ? value : b)),
    }));
  }

  function removeUsageBullet(index: number) {
    setForm((f) => ({ ...f, guide_how_to_use: f.guide_how_to_use.filter((_, i) => i !== index) }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const validSteps = form.guide_how_to_grow.filter(
        (s) => s.title.trim() && s.description.trim(),
      );
      const validBullets = form.guide_how_to_use.map((b) => b.trim()).filter(Boolean);

      const payload = {
        name: form.name,
        category: form.category,
        benefits: form.benefits,
        price: Number(form.price),
        unit: form.unit,
        stock_quantity: Number(form.stock_quantity),
        is_active: form.is_active,
        is_featured: form.is_featured,
        guide_description: form.guide_description.trim() || null,
        guide_harvest_window: form.guide_harvest_window.trim() || null,
        guide_shelf_life: form.guide_shelf_life.trim() || null,
        guide_how_to_grow: validSteps.length > 0 ? validSteps : null,
        guide_storage_seeds: form.guide_storage_seeds.trim() || null,
        guide_storage_harvested: form.guide_storage_harvested.trim() || null,
        guide_how_to_use: validBullets.length > 0 ? validBullets : null,
      };

      let saved: Product;
      if (editing) {
        saved = await updateProduct(editing.id, payload);
      } else {
        saved = await createProduct({ id: form.id, ...payload });
      }

      if (imageFile) {
        saved = await uploadProductImage(saved.id, imageFile);
      }

      setProducts((prev) => {
        const exists = prev.some((p) => p.id === saved.id);
        return exists ? prev.map((p) => (p.id === saved.id ? saved : p)) : [...prev, saved];
      });
      setShowForm(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const visibleProducts = products.filter((p) => filter === "all" || p.category === filter);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-semibold text-forest-950">Products</h1>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 rounded-full bg-forest-900 px-5 py-2.5 text-sm font-medium text-cream transition-colors hover:bg-forest-800"
        >
          <Plus className="h-4 w-4" />
          New Product
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {(["all", ...categories] as const).map((c) => (
          <button
            key={c}
            onClick={() => setFilter(c)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
              filter === c ? "bg-forest-900 text-cream" : "bg-forest-900/8 text-forest-900 hover:bg-forest-900/15"
            }`}
          >
            {c === "all" ? "All" : c.charAt(0).toUpperCase() + c.slice(1)}
          </button>
        ))}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-forest-950/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-forest-950">
                {editing ? `Edit ${editing.name}` : "New Product"}
              </h2>
              <button onClick={() => setShowForm(false)} aria-label="Close">
                <X className="h-5 w-5 text-ink-500" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {!editing && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-forest-950">
                    ID (slug, unique, can&rsquo;t be changed later)
                  </label>
                  <input
                    value={form.id}
                    onChange={(e) => setForm((f) => ({ ...f, id: e.target.value }))}
                    placeholder="e.g. microgreen-basil"
                    required
                    className={inputClass}
                  />
                </div>
              )}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-forest-950">Name</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  required
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-forest-950">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, category: e.target.value as ProductCategory }))
                    }
                    className={inputClass}
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c.charAt(0).toUpperCase() + c.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-forest-950">Unit</label>
                  <input
                    value={form.unit}
                    onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
                    placeholder="e.g. 50g pack"
                    required
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-forest-950">
                  Benefits / Tagline
                </label>
                <input
                  value={form.benefits}
                  onChange={(e) => setForm((f) => ({ ...f, benefits: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-forest-950">
                    Price (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                    required
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-forest-950">
                    Stock Quantity
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.stock_quantity}
                    onChange={(e) => setForm((f) => ({ ...f, stock_quantity: e.target.value }))}
                    required
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 flex items-center gap-2 text-xs font-medium text-forest-950">
                  <Upload className="h-3.5 w-3.5" />
                  Product Image (JPEG/PNG/WebP, max 5MB)
                </label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
                  className="text-xs"
                />
                {editing?.image_url && !imageFile && (
                  <img
                    src={`${API_URL}${editing.image_url}`}
                    alt={editing.name}
                    className="mt-2 h-16 w-16 rounded-lg object-cover"
                  />
                )}
              </div>
              <div className="border-t border-forest-900/10 pt-4">
                <button
                  type="button"
                  onClick={() => setShowGuide((v) => !v)}
                  className="flex w-full items-center justify-between text-xs font-medium text-forest-950"
                >
                  <span>
                    Growing Guide Override (optional)
                    <span className="ml-1.5 font-normal text-ink-500">
                      — leave blank to use the shared {form.category} guide
                    </span>
                  </span>
                  {showGuide ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </button>

                {showGuide && (
                  <div className="mt-4 space-y-4 rounded-lg bg-forest-900/[0.03] p-3">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-forest-950">
                        Description
                      </label>
                      <textarea
                        value={form.guide_description}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, guide_description: e.target.value }))
                        }
                        rows={2}
                        placeholder="Shown at the top of the product detail page"
                        className={inputClass}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-forest-950">
                          Harvest Window
                        </label>
                        <input
                          value={form.guide_harvest_window}
                          onChange={(e) =>
                            setForm((f) => ({ ...f, guide_harvest_window: e.target.value }))
                          }
                          placeholder="e.g. 7–14 days after sowing"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-forest-950">
                          Shelf Life
                        </label>
                        <input
                          value={form.guide_shelf_life}
                          onChange={(e) =>
                            setForm((f) => ({ ...f, guide_shelf_life: e.target.value }))
                          }
                          placeholder="e.g. 5–7 days, refrigerated"
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <label className="text-xs font-medium text-forest-950">
                          How It&rsquo;s Grown Steps
                        </label>
                        <button
                          type="button"
                          onClick={addGrowStep}
                          className="flex items-center gap-1 text-xs font-medium text-forest-900 hover:underline"
                        >
                          <Plus className="h-3 w-3" />
                          Add Step
                        </button>
                      </div>
                      <div className="space-y-2">
                        {form.guide_how_to_grow.map((step, i) => (
                          <div key={i} className="flex gap-2">
                            <div className="flex-1 space-y-1.5">
                              <input
                                value={step.title}
                                onChange={(e) => updateGrowStep(i, { title: e.target.value })}
                                placeholder={`Step ${i + 1} title`}
                                className={inputClass}
                              />
                              <input
                                value={step.description}
                                onChange={(e) =>
                                  updateGrowStep(i, { description: e.target.value })
                                }
                                placeholder="Step description"
                                className={inputClass}
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => removeGrowStep(i)}
                              aria-label="Remove step"
                              className="flex h-fit items-center justify-center rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-forest-950">
                          Storage — Seeds
                        </label>
                        <textarea
                          value={form.guide_storage_seeds}
                          onChange={(e) =>
                            setForm((f) => ({ ...f, guide_storage_seeds: e.target.value }))
                          }
                          rows={2}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-forest-950">
                          Storage — Harvested
                        </label>
                        <textarea
                          value={form.guide_storage_harvested}
                          onChange={(e) =>
                            setForm((f) => ({ ...f, guide_storage_harvested: e.target.value }))
                          }
                          rows={2}
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <label className="text-xs font-medium text-forest-950">
                          How to Use (bullets)
                        </label>
                        <button
                          type="button"
                          onClick={addUsageBullet}
                          className="flex items-center gap-1 text-xs font-medium text-forest-900 hover:underline"
                        >
                          <Plus className="h-3 w-3" />
                          Add Bullet
                        </button>
                      </div>
                      <div className="space-y-2">
                        {form.guide_how_to_use.map((bullet, i) => (
                          <div key={i} className="flex gap-2">
                            <input
                              value={bullet}
                              onChange={(e) => updateUsageBullet(i, e.target.value)}
                              placeholder={`Bullet ${i + 1}`}
                              className={inputClass}
                            />
                            <button
                              type="button"
                              onClick={() => removeUsageBullet(i)}
                              aria-label="Remove bullet"
                              className="flex items-center justify-center rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-6">
                <label className="flex items-center gap-2 text-sm text-forest-950">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
                  />
                  Active (visible on site)
                </label>
                <label className="flex items-center gap-2 text-sm text-forest-950">
                  <input
                    type="checkbox"
                    checked={form.is_featured}
                    onChange={(e) => setForm((f) => ({ ...f, is_featured: e.target.checked }))}
                  />
                  Featured
                </label>
              </div>
              {error && <p className="text-sm text-red-600">{error}</p>}
              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-full bg-forest-900 py-3 text-sm font-medium text-cream transition-colors hover:bg-forest-800 disabled:opacity-60"
              >
                {saving ? "Saving..." : editing ? "Save Changes" : "Create Product"}
              </button>
            </form>
          </div>
        </div>
      )}

      {loading ? (
        <p className="mt-6 text-ink-500">Loading products...</p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-forest-900/10 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-forest-900/10 text-left text-xs uppercase tracking-wide text-ink-500">
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {visibleProducts.map((product) => (
                <tr key={product.id} className="border-b border-forest-900/8 last:border-0">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {product.image_url ? (
                        <img
                          src={`${API_URL}${product.image_url}`}
                          alt={product.name}
                          className="h-9 w-9 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="h-9 w-9 rounded-lg bg-forest-900/8" />
                      )}
                      <span className="font-medium text-forest-950">{product.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 capitalize text-ink-700">{product.category}</td>
                  <td className="px-4 py-3 text-ink-700">
                    {formatINR(product.price)} / {product.unit}
                  </td>
                  <td className="px-4 py-3 text-ink-700">
                    <span className={product.stock_quantity <= 10 ? "font-medium text-red-600" : ""}>
                      {product.stock_quantity}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        product.is_active
                          ? "bg-forest-900/8 text-forest-900"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {product.is_active ? "Active" : "Hidden"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => openEdit(product)}
                        aria-label={`Edit ${product.name}`}
                        className="rounded-lg p-1.5 text-forest-900 hover:bg-forest-900/8"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(product)}
                        aria-label={`Delete ${product.name}`}
                        className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
