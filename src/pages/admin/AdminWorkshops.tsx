import { useEffect, useState, type FormEvent } from "react";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import {
  fetchAdminWorkshops,
  createWorkshop,
  updateWorkshop,
  deleteWorkshop,
  ApiError,
  type Workshop,
} from "@/lib/api";

function formatINR(value: number) {
  return `₹${value.toLocaleString("en-IN")}`;
}

const inputClass =
  "w-full rounded-lg border border-forest-900/15 bg-white px-3 py-2 text-sm text-forest-950 outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20";

type FormState = {
  id: string;
  level: string;
  name: string;
  duration: string;
  schedule: string;
  tagline: string;
  price: string;
  sort_order: string;
  topics: string;
  is_active: boolean;
  is_featured: boolean;
};

const emptyForm: FormState = {
  id: "",
  level: "",
  name: "",
  duration: "",
  schedule: "",
  tagline: "",
  price: "",
  sort_order: "0",
  topics: "",
  is_active: true,
  is_featured: false,
};

export function AdminWorkshops() {
  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Workshop | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function loadWorkshops() {
    setLoading(true);
    fetchAdminWorkshops()
      .then(setWorkshops)
      .finally(() => setLoading(false));
  }

  useEffect(loadWorkshops, []);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setError("");
    setShowForm(true);
  }

  function openEdit(workshop: Workshop) {
    setEditing(workshop);
    setForm({
      id: workshop.id,
      level: workshop.level,
      name: workshop.name,
      duration: workshop.duration,
      schedule: workshop.schedule,
      tagline: workshop.tagline,
      price: workshop.price != null ? String(workshop.price) : "",
      sort_order: String(workshop.sort_order),
      topics: workshop.topics.join("\n"),
      is_active: workshop.is_active,
      is_featured: workshop.is_featured,
    });
    setError("");
    setShowForm(true);
  }

  async function handleDelete(workshop: Workshop) {
    if (!confirm(`Delete "${workshop.name}"? This can't be undone.`)) return;
    await deleteWorkshop(workshop.id);
    setWorkshops((prev) => prev.filter((w) => w.id !== workshop.id));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const payload = {
        level: form.level,
        name: form.name,
        duration: form.duration,
        schedule: form.schedule,
        tagline: form.tagline,
        price: form.price.trim() === "" ? null : Number(form.price),
        sort_order: Number(form.sort_order),
        topics: form.topics
          .split("\n")
          .map((t) => t.trim())
          .filter(Boolean),
        is_active: form.is_active,
        is_featured: form.is_featured,
      };

      let saved: Workshop;
      if (editing) {
        saved = await updateWorkshop(editing.id, payload);
      } else {
        saved = await createWorkshop({ id: form.id, ...payload });
      }

      setWorkshops((prev) => {
        const exists = prev.some((w) => w.id === saved.id);
        return exists ? prev.map((w) => (w.id === saved.id ? saved : w)) : [...prev, saved];
      });
      setShowForm(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-semibold text-forest-950">Workshops</h1>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 rounded-full bg-forest-900 px-5 py-2.5 text-sm font-medium text-cream transition-colors hover:bg-forest-800"
        >
          <Plus className="h-4 w-4" />
          New Workshop
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-forest-950/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-forest-950">
                {editing ? `Edit ${editing.name}` : "New Workshop"}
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
                    placeholder="e.g. workshop-weekend-intensive"
                    required
                    className={inputClass}
                  />
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-forest-950">Level</label>
                  <input
                    value={form.level}
                    onChange={(e) => setForm((f) => ({ ...f, level: e.target.value }))}
                    placeholder="e.g. Beginner"
                    required
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-forest-950">Name</label>
                  <input
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    required
                    className={inputClass}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-forest-950">Duration</label>
                  <input
                    value={form.duration}
                    onChange={(e) => setForm((f) => ({ ...f, duration: e.target.value }))}
                    placeholder="e.g. 1 Day"
                    required
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-forest-950">Schedule</label>
                  <input
                    value={form.schedule}
                    onChange={(e) => setForm((f) => ({ ...f, schedule: e.target.value }))}
                    placeholder="e.g. 10 AM – 6 PM"
                    required
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-forest-950">Tagline</label>
                <input
                  value={form.tagline}
                  onChange={(e) => setForm((f) => ({ ...f, tagline: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-forest-950">
                    Price (₹, leave blank for &ldquo;To Be Announced&rdquo;)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-forest-950">
                    Sort Order
                  </label>
                  <input
                    type="number"
                    value={form.sort_order}
                    onChange={(e) => setForm((f) => ({ ...f, sort_order: e.target.value }))}
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-forest-950">
                  Topics (one per line)
                </label>
                <textarea
                  value={form.topics}
                  onChange={(e) => setForm((f) => ({ ...f, topics: e.target.value }))}
                  rows={5}
                  className={inputClass}
                />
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
                {saving ? "Saving..." : editing ? "Save Changes" : "Create Workshop"}
              </button>
            </form>
          </div>
        </div>
      )}

      {loading ? (
        <p className="mt-6 text-ink-500">Loading workshops...</p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-forest-900/10 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-forest-900/10 text-left text-xs uppercase tracking-wide text-ink-500">
                <th className="px-4 py-3">Workshop</th>
                <th className="px-4 py-3">Level</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {workshops.map((workshop) => (
                <tr key={workshop.id} className="border-b border-forest-900/8 last:border-0">
                  <td className="px-4 py-3">
                    <span className="font-medium text-forest-950">{workshop.name}</span>
                    {workshop.is_featured && (
                      <span className="ml-2 rounded-full bg-gold-500/15 px-2 py-0.5 text-xs font-medium text-gold-700">
                        Featured
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-ink-700">{workshop.level}</td>
                  <td className="px-4 py-3 text-ink-700">
                    {workshop.price != null ? formatINR(workshop.price) : "To Be Announced"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        workshop.is_active
                          ? "bg-forest-900/8 text-forest-900"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {workshop.is_active ? "Active" : "Hidden"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => openEdit(workshop)}
                        aria-label={`Edit ${workshop.name}`}
                        className="rounded-lg p-1.5 text-forest-900 hover:bg-forest-900/8"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(workshop)}
                        aria-label={`Delete ${workshop.name}`}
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
