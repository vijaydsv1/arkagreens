import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Trash2, Pencil, FileDown, Receipt, X } from "lucide-react";
import {
  fetchAdminQuotations,
  createQuotation,
  updateQuotation,
  deleteQuotation,
  fetchBusinessProfile,
  invoiceFromQuotation,
  ApiError,
  type Quotation,
  type QuotationStatus,
  type BusinessProfile,
} from "@/lib/api";
import { buildInvoicePdf, formatDocNumber, computeDailySequence } from "@/lib/invoice";
import { PdfPreviewModal, type PdfPreview } from "@/components/admin/PdfPreviewModal";

function formatINR(value: number) {
  return `₹${value.toLocaleString("en-IN")}`;
}

function toDateInputValue(iso: string) {
  return iso.slice(0, 10);
}

const inputClass =
  "w-full rounded-lg border border-forest-900/15 bg-white px-3 py-2 text-sm text-forest-950 outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20";

const statusOptions: QuotationStatus[] = ["draft", "sent", "accepted", "rejected"];
const statusStyles: Record<QuotationStatus, string> = {
  draft: "bg-forest-900/8 text-forest-900",
  sent: "bg-gold-400/20 text-gold-700",
  accepted: "bg-green-100 text-green-700",
  rejected: "bg-red-100 text-red-700",
};

type ItemForm = {
  name: string;
  description: string;
  unit: string;
  unit_price: string;
  quantity: string;
  taxable: boolean;
};
const emptyItem: ItemForm = {
  name: "",
  description: "",
  unit: "",
  unit_price: "",
  quantity: "1",
  taxable: true,
};

type FormState = {
  customer_name: string;
  company_name: string;
  phone: string;
  email: string;
  address: string;
  customer_gstin: string;
  activity_name: string;
  activity_participants: string;
  activity_date: string;
  activity_timing: string;
  valid_until: string;
  tax_rate: string;
  rounding_adjustment: string;
  notes: string;
  terms: string;
  inclusions_title: string;
  inclusions: string;
  prepared_by: string;
  prepared_by_title: string;
  items: ItemForm[];
};

function emptyForm(): FormState {
  const defaultValidUntil = new Date();
  defaultValidUntil.setDate(defaultValidUntil.getDate() + 14);
  return {
    customer_name: "",
    company_name: "",
    phone: "",
    email: "",
    address: "",
    customer_gstin: "",
    activity_name: "",
    activity_participants: "",
    activity_date: "",
    activity_timing: "",
    valid_until: defaultValidUntil.toISOString().slice(0, 10),
    tax_rate: "18",
    rounding_adjustment: "0",
    notes: "",
    terms: "",
    inclusions_title: "",
    inclusions: "",
    prepared_by: "",
    prepared_by_title: "",
    items: [{ ...emptyItem }],
  };
}

export function AdminQuotations() {
  const navigate = useNavigate();
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [loading, setLoading] = useState(true);
  const [business, setBusiness] = useState<BusinessProfile | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Quotation | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [preview, setPreview] = useState<PdfPreview | null>(null);

  function loadQuotations() {
    setLoading(true);
    fetchAdminQuotations()
      .then(setQuotations)
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadQuotations();
    fetchBusinessProfile().then(setBusiness);
  }, []);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm());
    setError("");
    setShowForm(true);
  }

  function openEdit(quotation: Quotation) {
    setEditing(quotation);
    setForm({
      customer_name: quotation.customer_name,
      company_name: quotation.company_name,
      phone: quotation.phone,
      email: quotation.email,
      address: quotation.address,
      customer_gstin: quotation.customer_gstin,
      activity_name: quotation.activity_name,
      activity_participants: quotation.activity_participants,
      activity_date: quotation.activity_date ? toDateInputValue(quotation.activity_date) : "",
      activity_timing: quotation.activity_timing,
      valid_until: toDateInputValue(quotation.valid_until),
      tax_rate: String(quotation.tax_rate),
      rounding_adjustment: String(quotation.rounding_adjustment),
      notes: quotation.notes,
      terms: quotation.terms,
      inclusions_title: quotation.inclusions_title,
      inclusions: quotation.inclusions,
      prepared_by: quotation.prepared_by,
      prepared_by_title: quotation.prepared_by_title,
      items: quotation.items.map((i) => ({
        name: i.name,
        description: i.description,
        unit: i.unit,
        unit_price: String(i.unit_price),
        quantity: String(i.quantity),
        taxable: i.taxable,
      })),
    });
    setError("");
    setShowForm(true);
  }

  async function handleDelete(quotation: Quotation) {
    if (!confirm(`Delete quotation for "${quotation.customer_name}"? This can't be undone.`)) return;
    await deleteQuotation(quotation.id);
    setQuotations((prev) => prev.filter((q) => q.id !== quotation.id));
  }

  async function handleStatusChange(quotation: Quotation, status: QuotationStatus) {
    setUpdatingId(quotation.id);
    try {
      const updated = await updateQuotation(quotation.id, { status });
      setQuotations((prev) => prev.map((q) => (q.id === quotation.id ? updated : q)));
    } finally {
      setUpdatingId(null);
    }
  }

  function updateItem(index: number, patch: Partial<ItemForm>) {
    setForm((f) => ({
      ...f,
      items: f.items.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    }));
  }

  function addItem() {
    setForm((f) => ({ ...f, items: [...f.items, { ...emptyItem }] }));
  }

  function removeItem(index: number) {
    setForm((f) => ({ ...f, items: f.items.filter((_, i) => i !== index) }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const payload = {
        customer_name: form.customer_name,
        company_name: form.company_name,
        phone: form.phone,
        email: form.email,
        address: form.address,
        customer_gstin: form.customer_gstin,
        activity_name: form.activity_name,
        activity_participants: form.activity_participants,
        activity_date: form.activity_date ? new Date(form.activity_date).toISOString() : null,
        activity_timing: form.activity_timing,
        valid_until: new Date(form.valid_until).toISOString(),
        tax_rate: Number(form.tax_rate) || 0,
        rounding_adjustment: Number(form.rounding_adjustment) || 0,
        notes: form.notes,
        terms: form.terms,
        inclusions_title: form.inclusions_title,
        inclusions: form.inclusions,
        prepared_by: form.prepared_by,
        prepared_by_title: form.prepared_by_title,
        items: form.items
          .filter((i) => i.name.trim() && Number(i.unit_price) > 0 && Number(i.quantity) > 0)
          .map((i) => ({
            name: i.name,
            description: i.description,
            unit: i.unit,
            unit_price: Number(i.unit_price),
            quantity: Number(i.quantity),
            taxable: i.taxable,
          })),
      };

      if (payload.items.length === 0) {
        setError("Add at least one item with a name, rate, and quantity.");
        setSaving(false);
        return;
      }

      let saved: Quotation;
      if (editing) {
        saved = await updateQuotation(editing.id, payload);
      } else {
        saved = await createQuotation(payload);
      }

      setQuotations((prev) => {
        const exists = prev.some((q) => q.id === saved.id);
        return exists ? prev.map((q) => (q.id === saved.id ? saved : q)) : [saved, ...prev];
      });
      setShowForm(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  function billToFor(quotation: Quotation) {
    return {
      name: quotation.customer_name,
      companyName: quotation.company_name || undefined,
      address: quotation.address || undefined,
      phone: quotation.phone || undefined,
      email: quotation.email || undefined,
      gstin: quotation.customer_gstin || undefined,
    };
  }

  function activityFor(quotation: Quotation) {
    return {
      name: quotation.activity_name || undefined,
      participants: quotation.activity_participants || undefined,
      date: quotation.activity_date ? new Date(quotation.activity_date) : undefined,
      timing: quotation.activity_timing || undefined,
    };
  }

  function itemsFor(quotation: Quotation) {
    return quotation.items.map((item) => ({
      name: item.name,
      description: item.description || undefined,
      unit: item.unit,
      quantity: item.quantity,
      unitPrice: item.unit_price,
      taxable: item.taxable,
    }));
  }

  async function handlePreviewQuotation(quotation: Quotation) {
    if (!business) return;
    const date = new Date(quotation.created_at);
    const sequence = computeDailySequence(quotations, quotation.id);
    const doc = await buildInvoicePdf(business, {
      documentType: "QUOTATION",
      documentNumber: formatDocNumber("QT", date, sequence),
      date,
      validUntil: new Date(quotation.valid_until),
      statusLabel: quotation.status,
      billTo: billToFor(quotation),
      activity: activityFor(quotation),
      items: itemsFor(quotation),
      taxRate: quotation.tax_rate,
      roundingAdjustment: quotation.rounding_adjustment,
      notes: quotation.notes || undefined,
      terms: quotation.terms || undefined,
      inclusionsTitle: quotation.inclusions_title || undefined,
      inclusions: quotation.inclusions || undefined,
      preparedBy: quotation.prepared_by || undefined,
      preparedByTitle: quotation.prepared_by_title || undefined,
    });
    setPreview({ doc, filename: `Quotation-${quotation.id}.pdf` });
  }

  async function handleCreateInvoice(quotation: Quotation) {
    if (
      !confirm(
        `Create an invoice for "${quotation.customer_name}" from this quotation? The quotation will be marked Accepted.`,
      )
    )
      return;
    try {
      await invoiceFromQuotation(quotation.id);
      navigate("/admin/invoices");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Could not create the invoice");
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-semibold text-forest-950">Quotations</h1>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 rounded-full bg-forest-900 px-5 py-2.5 text-sm font-medium text-cream transition-colors hover:bg-forest-800"
        >
          <Plus className="h-4 w-4" />
          New Quotation
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-forest-950/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-forest-950">
                {editing ? `Edit Quotation #${editing.id}` : "New Quotation"}
              </h2>
              <button onClick={() => setShowForm(false)} aria-label="Close">
                <X className="h-5 w-5 text-ink-500" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-forest-950">
                    Customer Name
                  </label>
                  <input
                    value={form.customer_name}
                    onChange={(e) => setForm((f) => ({ ...f, customer_name: e.target.value }))}
                    required
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-forest-950">
                    Company (optional)
                  </label>
                  <input
                    value={form.company_name}
                    onChange={(e) => setForm((f) => ({ ...f, company_name: e.target.value }))}
                    className={inputClass}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-forest-950">Phone</label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-forest-950">Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-forest-950">
                  Address (optional)
                </label>
                <textarea
                  value={form.address}
                  onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                  rows={2}
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-forest-950">
                    Customer GSTIN (optional)
                  </label>
                  <input
                    value={form.customer_gstin}
                    onChange={(e) => setForm((f) => ({ ...f, customer_gstin: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-forest-950">
                    Valid Until
                  </label>
                  <input
                    type="date"
                    value={form.valid_until}
                    onChange={(e) => setForm((f) => ({ ...f, valid_until: e.target.value }))}
                    required
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-forest-950">
                    Tax Rate (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={form.tax_rate}
                    onChange={(e) => setForm((f) => ({ ...f, tax_rate: e.target.value }))}
                    className={inputClass}
                  />
                </div>
              </div>

              <p className="pt-2 text-xs font-medium uppercase tracking-wide text-ink-500">
                Activity / Event Details (optional — for workshop &amp; group bookings)
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-forest-950">
                    Activity Name
                  </label>
                  <input
                    value={form.activity_name}
                    onChange={(e) => setForm((f) => ({ ...f, activity_name: e.target.value }))}
                    placeholder="e.g. Microgreen Activity"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-forest-950">
                    Participants
                  </label>
                  <input
                    value={form.activity_participants}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, activity_participants: e.target.value }))
                    }
                    placeholder="e.g. 50 Volunteers"
                    className={inputClass}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-forest-950">
                    Activity Date
                  </label>
                  <input
                    type="date"
                    value={form.activity_date}
                    onChange={(e) => setForm((f) => ({ ...f, activity_date: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-forest-950">Timing</label>
                  <input
                    value={form.activity_timing}
                    onChange={(e) => setForm((f) => ({ ...f, activity_timing: e.target.value }))}
                    placeholder="e.g. 10:00 AM to 12:00 PM, or To be confirmed"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-medium text-forest-950">Items</label>
                  <button
                    type="button"
                    onClick={addItem}
                    className="flex items-center gap-1 text-xs font-medium text-forest-900 hover:underline"
                  >
                    <Plus className="h-3 w-3" />
                    Add Item
                  </button>
                </div>
                <div className="space-y-3">
                  {form.items.map((item, i) => (
                    <div key={i} className="rounded-lg border border-forest-900/10 p-2.5">
                      <div className="grid grid-cols-[2fr_1fr_1fr_1fr_auto] gap-2">
                        <input
                          value={item.name}
                          onChange={(e) => updateItem(i, { name: e.target.value })}
                          placeholder="Item / service"
                          className={inputClass}
                        />
                        <input
                          value={item.unit}
                          onChange={(e) => updateItem(i, { unit: e.target.value })}
                          placeholder="Unit"
                          className={inputClass}
                        />
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.unit_price}
                          onChange={(e) => updateItem(i, { unit_price: e.target.value })}
                          placeholder="Rate"
                          className={inputClass}
                        />
                        <input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => updateItem(i, { quantity: e.target.value })}
                          placeholder="Qty"
                          className={inputClass}
                        />
                        <button
                          type="button"
                          onClick={() => removeItem(i)}
                          disabled={form.items.length === 1}
                          aria-label="Remove item"
                          className="flex items-center justify-center rounded-lg text-red-600 hover:bg-red-50 disabled:opacity-30"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <input
                        value={item.description}
                        onChange={(e) => updateItem(i, { description: e.target.value })}
                        placeholder="Description (optional, shown under the item name on the PDF)"
                        className={`${inputClass} mt-2`}
                      />
                      {Number(form.tax_rate) > 0 && (
                        <label className="mt-2 flex items-center gap-1.5 text-xs text-ink-700">
                          <input
                            type="checkbox"
                            checked={item.taxable}
                            onChange={(e) => updateItem(i, { taxable: e.target.checked })}
                          />
                          Taxable (GST applies to this item)
                        </label>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-forest-950">
                  Rounding Adjustment (optional, can be negative)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={form.rounding_adjustment}
                  onChange={(e) => setForm((f) => ({ ...f, rounding_adjustment: e.target.value }))}
                  placeholder="e.g. -41 to round the total down to an agreed figure"
                  className={inputClass}
                />
              </div>

              <p className="pt-2 text-xs font-semibold uppercase tracking-wide text-forest-800">
                What is included (optional, printed under the totals)
              </p>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-forest-950">Heading</label>
                <input
                  value={form.inclusions_title}
                  onChange={(e) => setForm((f) => ({ ...f, inclusions_title: e.target.value }))}
                  placeholder="e.g. A complete kit for hands-on growing"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-forest-950">
                  Points (one per line)
                </label>
                <textarea
                  value={form.inclusions}
                  onChange={(e) => setForm((f) => ({ ...f, inclusions: e.target.value }))}
                  rows={4}
                  placeholder={"Tray\nCocopeat\n3 seed varieties\nScissors and spray bottle"}
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-forest-950">Prepared by</label>
                  <input
                    value={form.prepared_by}
                    onChange={(e) => setForm((f) => ({ ...f, prepared_by: e.target.value }))}
                    placeholder="Name"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-forest-950">Designation</label>
                  <input
                    value={form.prepared_by_title}
                    onChange={(e) => setForm((f) => ({ ...f, prepared_by_title: e.target.value }))}
                    placeholder="e.g. Founder, Arka Greens"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-forest-950">
                  Notes (optional)
                </label>
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  rows={2}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-forest-950">
                  Terms &amp; Conditions (optional)
                </label>
                <textarea
                  value={form.terms}
                  onChange={(e) => setForm((f) => ({ ...f, terms: e.target.value }))}
                  rows={3}
                  placeholder="Leave blank to use the default Terms & Conditions from Admin > Settings"
                  className={inputClass}
                />
              </div>

              {error && <p className="text-sm text-red-600">{error}</p>}
              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-full bg-forest-900 py-3 text-sm font-medium text-cream transition-colors hover:bg-forest-800 disabled:opacity-60"
              >
                {saving ? "Saving..." : editing ? "Save Changes" : "Create Quotation"}
              </button>
            </form>
          </div>
        </div>
      )}

      {loading ? (
        <p className="mt-6 text-ink-500">Loading quotations...</p>
      ) : quotations.length === 0 ? (
        <p className="mt-6 text-ink-500">No quotations yet.</p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-forest-900/10 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-forest-900/10 text-left text-xs uppercase tracking-wide text-ink-500">
                <th className="px-4 py-3">Quotation</th>
                <th className="px-4 py-3">Valid Until</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {quotations.map((quotation) => (
                <tr key={quotation.id} className="border-b border-forest-900/8 last:border-0">
                  <td className="px-4 py-3">
                    <span className="font-medium text-forest-950">
                      Q-{String(quotation.id).padStart(4, "0")} — {quotation.customer_name}
                    </span>
                    {quotation.company_name && (
                      <span className="block text-xs text-ink-500">{quotation.company_name}</span>
                    )}
                    {quotation.activity_name && (
                      <span className="block text-xs text-ink-500">{quotation.activity_name}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-ink-700">
                    {new Date(quotation.valid_until).toLocaleDateString("en-IN")}
                  </td>
                  <td className="px-4 py-3 text-ink-700">{formatINR(quotation.total)}</td>
                  <td className="px-4 py-3">
                    <select
                      value={quotation.status}
                      disabled={updatingId === quotation.id}
                      onChange={(e) =>
                        handleStatusChange(quotation, e.target.value as QuotationStatus)
                      }
                      className={`rounded-full border-none px-2.5 py-1 text-xs font-medium outline-none ${statusStyles[quotation.status]}`}
                    >
                      {statusOptions.map((s) => (
                        <option key={s} value={s}>
                          {s.charAt(0).toUpperCase() + s.slice(1)}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handlePreviewQuotation(quotation)}
                        disabled={!business}
                        title="Preview Quotation PDF"
                        aria-label={`Preview quotation PDF for ${quotation.id}`}
                        className="rounded-lg p-1.5 text-forest-900 hover:bg-forest-900/8 disabled:opacity-40"
                      >
                        <FileDown className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleCreateInvoice(quotation)}
                        title="Create invoice from this quotation"
                        aria-label={`Create invoice from quotation ${quotation.id}`}
                        className="rounded-lg p-1.5 text-forest-900 hover:bg-forest-900/8"
                      >
                        <Receipt className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => openEdit(quotation)}
                        aria-label={`Edit quotation ${quotation.id}`}
                        className="rounded-lg p-1.5 text-forest-900 hover:bg-forest-900/8"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(quotation)}
                        aria-label={`Delete quotation ${quotation.id}`}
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

      <PdfPreviewModal preview={preview} onClose={() => setPreview(null)} />
    </div>
  );
}
