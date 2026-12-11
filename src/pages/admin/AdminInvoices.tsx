import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Plus, Trash2, Pencil, FileDown, X, Search, Wallet } from "lucide-react";
import {
  fetchAdminInvoices,
  createInvoice,
  updateInvoice,
  deleteInvoice,
  fetchBusinessProfile,
  ApiError,
  type Invoice,
  type InvoiceStatus,
  type InvoiceCategory,
  type BusinessProfile,
} from "@/lib/api";
import { buildInvoicePdf } from "@/lib/invoice";
import { PdfPreviewModal, type PdfPreview } from "@/components/admin/PdfPreviewModal";
import { cn } from "@/lib/utils";

function formatINR(value: number) {
  return `₹${value.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

const dateInput = (iso: string) => iso.slice(0, 10);
const inDays = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};

const inputClass =
  "w-full rounded-lg border border-forest-900/15 bg-white px-3 py-2 text-sm text-forest-950 outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20";

type ShownStatus = InvoiceStatus | "overdue";

const statusLabels: Record<ShownStatus, string> = {
  draft: "Draft",
  sent: "Unpaid",
  partially_paid: "Part paid",
  paid: "Paid",
  overdue: "Overdue",
  cancelled: "Cancelled",
};
const statusStyles: Record<ShownStatus, string> = {
  draft: "bg-forest-900/8 text-forest-900",
  sent: "bg-gold-400/20 text-gold-700",
  partially_paid: "bg-blue-100 text-blue-700",
  paid: "bg-green-100 text-green-700",
  overdue: "bg-red-100 text-red-700",
  cancelled: "bg-ink-300/30 text-ink-700",
};
const categoryLabels: Record<InvoiceCategory, string> = {
  workshop: "Workshop",
  products: "Products",
  service: "Service",
  other: "Other",
};

function shownStatus(inv: Invoice): ShownStatus {
  if (inv.status === "sent" || inv.status === "partially_paid") {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (new Date(inv.due_date) < today) return "overdue";
  }
  return inv.status;
}

const paymentMethods = ["", "UPI", "Bank transfer", "Cash", "Cheque", "Card", "Razorpay"];

type ItemForm = {
  name: string;
  description: string;
  unit: string;
  unit_price: string;
  quantity: string;
  taxable: boolean;
};
const emptyItem: ItemForm = { name: "", description: "", unit: "", unit_price: "", quantity: "1", taxable: true };

type FormState = {
  category: InvoiceCategory;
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
  invoice_date: string;
  due_date: string;
  tax_rate: string;
  rounding_adjustment: string;
  status: InvoiceStatus;
  amount_paid: string;
  payment_method: string;
  notes: string;
  terms: string;
  inclusions_title: string;
  inclusions: string;
  prepared_by: string;
  prepared_by_title: string;
  items: ItemForm[];
};

function emptyForm(): FormState {
  return {
    category: "workshop",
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
    invoice_date: inDays(0),
    due_date: inDays(7),
    tax_rate: "5",
    rounding_adjustment: "0",
    status: "draft",
    amount_paid: "0",
    payment_method: "",
    notes: "",
    terms: "",
    inclusions_title: "",
    inclusions: "",
    prepared_by: "",
    prepared_by_title: "",
    items: [{ ...emptyItem }],
  };
}

function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label className="mb-1.5 block text-xs font-medium text-forest-950">{label}</label>
      {children}
    </div>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return <p className="pt-2 text-xs font-semibold uppercase tracking-wide text-forest-800">{children}</p>;
}

const tabs: { key: "all" | ShownStatus; label: string }[] = [
  { key: "all", label: "All" },
  { key: "draft", label: "Draft" },
  { key: "sent", label: "Unpaid" },
  { key: "overdue", label: "Overdue" },
  { key: "partially_paid", label: "Part paid" },
  { key: "paid", label: "Paid" },
  { key: "cancelled", label: "Cancelled" },
];

export function AdminInvoices() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [business, setBusiness] = useState<BusinessProfile | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Invoice | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState<PdfPreview | null>(null);
  const [tab, setTab] = useState<"all" | ShownStatus>("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    fetchAdminInvoices()
      .then(setInvoices)
      .catch((e) => setLoadError(e instanceof Error ? e.message : "Could not load invoices"))
      .finally(() => setLoading(false));
    fetchBusinessProfile().then(setBusiness);
  }, []);

  const stats = useMemo(() => {
    const live = invoices.filter((i) => i.status !== "cancelled" && i.status !== "draft");
    const invoiced = live.reduce((s, i) => s + i.total, 0);
    const received = live.reduce((s, i) => s + i.amount_paid, 0);
    const overdue = live.filter((i) => shownStatus(i) === "overdue");
    return {
      invoiced,
      received,
      outstanding: invoiced - received,
      overdueCount: overdue.length,
      overdueAmount: overdue.reduce((s, i) => s + (i.total - i.amount_paid), 0),
    };
  }, [invoices]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return invoices.filter((i) => {
      if (tab !== "all" && shownStatus(i) !== tab) return false;
      if (!q) return true;
      return [i.invoice_number, i.customer_name, i.company_name, i.activity_name, i.phone]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [invoices, tab, query]);

  const countFor = (key: "all" | ShownStatus) =>
    key === "all" ? invoices.length : invoices.filter((i) => shownStatus(i) === key).length;

  function openCreate() {
    setEditing(null);
    setForm(emptyForm());
    setError("");
    setShowForm(true);
  }

  function openEdit(inv: Invoice) {
    setEditing(inv);
    setForm({
      category: inv.category,
      customer_name: inv.customer_name,
      company_name: inv.company_name,
      phone: inv.phone,
      email: inv.email,
      address: inv.address,
      customer_gstin: inv.customer_gstin,
      activity_name: inv.activity_name,
      activity_participants: inv.activity_participants,
      activity_date: inv.activity_date ? dateInput(inv.activity_date) : "",
      activity_timing: inv.activity_timing,
      invoice_date: dateInput(inv.invoice_date),
      due_date: dateInput(inv.due_date),
      tax_rate: String(inv.tax_rate),
      rounding_adjustment: String(inv.rounding_adjustment),
      status: inv.status,
      amount_paid: String(inv.amount_paid),
      payment_method: inv.payment_method,
      notes: inv.notes,
      terms: inv.terms,
      inclusions_title: inv.inclusions_title,
      inclusions: inv.inclusions,
      prepared_by: inv.prepared_by,
      prepared_by_title: inv.prepared_by_title,
      items: inv.items.map((i) => ({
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

  async function handleDelete(inv: Invoice) {
    if (!confirm(`Delete invoice ${inv.invoice_number}? This can't be undone.`)) return;
    try {
      await deleteInvoice(inv.id);
      setInvoices((prev) => prev.filter((i) => i.id !== inv.id));
    } catch (e) {
      alert(e instanceof Error ? e.message : "Could not delete the invoice");
    }
  }

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }
  function updateItem(index: number, patch: Partial<ItemForm>) {
    setForm((f) => ({ ...f, items: f.items.map((item, i) => (i === index ? { ...item, ...patch } : item)) }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const items = form.items
      .filter((i) => i.name.trim() && Number(i.unit_price) > 0 && Number(i.quantity) > 0)
      .map((i) => ({
        name: i.name,
        description: i.description,
        unit: i.unit,
        unit_price: Number(i.unit_price),
        quantity: Number(i.quantity),
        taxable: i.taxable,
      }));
    if (items.length === 0) {
      setError("Add at least one item with a name, rate and quantity.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        category: form.category,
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
        invoice_date: new Date(form.invoice_date).toISOString(),
        due_date: new Date(form.due_date).toISOString(),
        tax_rate: Number(form.tax_rate) || 0,
        rounding_adjustment: Number(form.rounding_adjustment) || 0,
        status: form.status,
        amount_paid: Number(form.amount_paid) || 0,
        payment_method: form.payment_method,
        notes: form.notes,
        terms: form.terms,
        inclusions_title: form.inclusions_title,
        inclusions: form.inclusions,
        prepared_by: form.prepared_by,
        prepared_by_title: form.prepared_by_title,
        items,
      };
      const saved = editing ? await updateInvoice(editing.id, payload) : await createInvoice(payload);
      setInvoices((prev) =>
        prev.some((i) => i.id === saved.id) ? prev.map((i) => (i.id === saved.id ? saved : i)) : [saved, ...prev],
      );
      setShowForm(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handlePreview(inv: Invoice) {
    if (!business) return;
    const status = shownStatus(inv);
    const doc = await buildInvoicePdf(business, {
      documentType: "INVOICE",
      documentNumber: inv.invoice_number,
      date: new Date(inv.invoice_date),
      dueDate: new Date(inv.due_date),
      statusLabel: statusLabels[status],
      amountPaid: inv.amount_paid,
      paymentMethod: inv.payment_method || undefined,
      billTo: {
        name: inv.customer_name,
        companyName: inv.company_name || undefined,
        address: inv.address || undefined,
        phone: inv.phone || undefined,
        email: inv.email || undefined,
        gstin: inv.customer_gstin || undefined,
      },
      activity: {
        name: inv.activity_name || undefined,
        participants: inv.activity_participants || undefined,
        date: inv.activity_date ? new Date(inv.activity_date) : undefined,
        timing: inv.activity_timing || undefined,
      },
      items: inv.items.map((i) => ({
        name: i.name,
        description: i.description || undefined,
        unit: i.unit,
        quantity: i.quantity,
        unitPrice: i.unit_price,
        taxable: i.taxable,
      })),
      taxRate: inv.tax_rate,
      roundingAdjustment: inv.rounding_adjustment,
      notes: inv.notes || undefined,
      terms: inv.terms || undefined,
      inclusionsTitle: inv.inclusions_title || undefined,
      inclusions: inv.inclusions || undefined,
      preparedBy: inv.prepared_by || undefined,
      preparedByTitle: inv.prepared_by_title || undefined,
    });
    setPreview({ doc, filename: `${inv.invoice_number.replace(/\//g, "-")}.pdf` });
  }

  const cards = [
    { label: "Total invoiced", value: formatINR(stats.invoiced), note: "Excludes drafts and cancelled" },
    { label: "Received", value: formatINR(stats.received), note: "Payments recorded" },
    { label: "Outstanding", value: formatINR(stats.outstanding), note: "Yet to be received" },
    {
      label: "Overdue",
      value: formatINR(stats.overdueAmount),
      note: `${stats.overdueCount} invoice${stats.overdueCount === 1 ? "" : "s"} past due date`,
      alert: stats.overdueCount > 0,
    },
  ];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-forest-950">Invoices</h1>
          <p className="mt-1 text-sm text-ink-500">
            Bill workshops, bulk orders, services and any custom sale. Shop orders have their own invoice under
            Orders.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 rounded-full bg-forest-900 px-5 py-2.5 text-sm font-medium text-cream transition-colors hover:bg-forest-800"
        >
          <Plus className="h-4 w-4" />
          New Invoice
        </button>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-2xl border border-forest-900/10 bg-white p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-500">{c.label}</p>
            <p className={cn("mt-1 font-display text-xl font-semibold", c.alert ? "text-red-600" : "text-forest-950")}>
              {c.value}
            </p>
            <p className="mt-0.5 text-xs text-ink-500">{c.note}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                tab === t.key ? "bg-forest-900 text-cream" : "bg-white text-ink-700 hover:bg-forest-900/8",
              )}
            >
              {t.label} <span className="opacity-60">{countFor(t.key)}</span>
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search invoice or customer"
            className={cn(inputClass, "pl-9")}
          />
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-forest-950/50 p-4">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-forest-950">
                {editing ? `Edit ${editing.invoice_number}` : "New Invoice"}
              </h2>
              <button onClick={() => setShowForm(false)} aria-label="Close">
                <X className="h-5 w-5 text-ink-500" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <SectionTitle>Customer</SectionTitle>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Customer name">
                  <input required value={form.customer_name} onChange={(e) => set("customer_name", e.target.value)} className={inputClass} />
                </Field>
                <Field label="Company (optional)">
                  <input value={form.company_name} onChange={(e) => set("company_name", e.target.value)} className={inputClass} />
                </Field>
                <Field label="Phone">
                  <input value={form.phone} onChange={(e) => set("phone", e.target.value)} className={inputClass} />
                </Field>
                <Field label="Email">
                  <input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} className={inputClass} />
                </Field>
              </div>
              <Field label="Address (optional)">
                <textarea rows={2} value={form.address} onChange={(e) => set("address", e.target.value)} className={inputClass} />
              </Field>

              <SectionTitle>Invoice details</SectionTitle>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Field label="Type of sale">
                  <select value={form.category} onChange={(e) => set("category", e.target.value as InvoiceCategory)} className={inputClass}>
                    {Object.entries(categoryLabels).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Invoice date">
                  <input required type="date" value={form.invoice_date} onChange={(e) => set("invoice_date", e.target.value)} className={inputClass} />
                </Field>
                <Field label="Due date">
                  <input required type="date" value={form.due_date} onChange={(e) => set("due_date", e.target.value)} className={inputClass} />
                </Field>
                <Field label="Tax rate (%)">
                  <input type="number" min="0" max="100" step="0.1" value={form.tax_rate} onChange={(e) => set("tax_rate", e.target.value)} className={inputClass} />
                </Field>
              </div>
              <Field label="Customer GSTIN (optional)">
                <input value={form.customer_gstin} onChange={(e) => set("customer_gstin", e.target.value)} className={inputClass} />
              </Field>

              <SectionTitle>Activity / event (optional, for workshops and group bookings)</SectionTitle>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Activity name">
                  <input value={form.activity_name} onChange={(e) => set("activity_name", e.target.value)} placeholder="e.g. Microgreens workshop" className={inputClass} />
                </Field>
                <Field label="Participants">
                  <input value={form.activity_participants} onChange={(e) => set("activity_participants", e.target.value)} placeholder="e.g. 40 students" className={inputClass} />
                </Field>
                <Field label="Activity date">
                  <input type="date" value={form.activity_date} onChange={(e) => set("activity_date", e.target.value)} className={inputClass} />
                </Field>
                <Field label="Timing">
                  <input value={form.activity_timing} onChange={(e) => set("activity_timing", e.target.value)} placeholder="e.g. 10:00 AM to 12:00 PM" className={inputClass} />
                </Field>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <SectionTitle>Items</SectionTitle>
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, items: [...f.items, { ...emptyItem }] }))}
                    className="flex items-center gap-1 text-xs font-medium text-forest-900 hover:underline"
                  >
                    <Plus className="h-3 w-3" /> Add item
                  </button>
                </div>
                <div className="space-y-3">
                  {form.items.map((item, i) => (
                    <div key={i} className="rounded-lg border border-forest-900/10 p-2.5">
                      <div className="grid grid-cols-[2fr_1fr_1fr_1fr_auto] gap-2">
                        <input value={item.name} onChange={(e) => updateItem(i, { name: e.target.value })} placeholder="Item / service" className={inputClass} />
                        <input value={item.unit} onChange={(e) => updateItem(i, { unit: e.target.value })} placeholder="Unit" className={inputClass} />
                        <input type="number" min="0" step="0.01" value={item.unit_price} onChange={(e) => updateItem(i, { unit_price: e.target.value })} placeholder="Rate" className={inputClass} />
                        <input type="number" min="1" value={item.quantity} onChange={(e) => updateItem(i, { quantity: e.target.value })} placeholder="Qty" className={inputClass} />
                        <button
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, items: f.items.filter((_, n) => n !== i) }))}
                          disabled={form.items.length === 1}
                          aria-label="Remove item"
                          className="flex items-center justify-center rounded-lg text-red-600 hover:bg-red-50 disabled:opacity-30"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <input value={item.description} onChange={(e) => updateItem(i, { description: e.target.value })} placeholder="Description (optional, shown under the item name)" className={`${inputClass} mt-2`} />
                      {Number(form.tax_rate) > 0 && (
                        <label className="mt-2 flex items-center gap-1.5 text-xs text-ink-700">
                          <input type="checkbox" checked={item.taxable} onChange={(e) => updateItem(i, { taxable: e.target.checked })} />
                          Taxable (GST applies to this item)
                        </label>
                      )}
                    </div>
                  ))}
                </div>
              </div>
              <Field label="Rounding adjustment (optional, can be negative)">
                <input type="number" step="0.01" value={form.rounding_adjustment} onChange={(e) => set("rounding_adjustment", e.target.value)} className={inputClass} />
              </Field>

              <SectionTitle>Payment</SectionTitle>
              <div className="grid grid-cols-3 gap-3">
                <Field label="Status">
                  <select value={form.status} onChange={(e) => set("status", e.target.value as InvoiceStatus)} className={inputClass}>
                    <option value="draft">Draft</option>
                    <option value="sent">Sent (unpaid)</option>
                    <option value="partially_paid">Part paid</option>
                    <option value="paid">Paid</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </Field>
                <Field label="Amount received (₹)">
                  <input type="number" min="0" step="0.01" value={form.amount_paid} onChange={(e) => set("amount_paid", e.target.value)} className={inputClass} />
                </Field>
                <Field label="Payment method">
                  <select value={form.payment_method} onChange={(e) => set("payment_method", e.target.value)} className={inputClass}>
                    {paymentMethods.map((m) => (
                      <option key={m} value={m}>{m || "Not set"}</option>
                    ))}
                  </select>
                </Field>
              </div>
              <p className="-mt-2 text-xs text-ink-500">
                Choosing Paid fills in the full amount. Entering an amount marks the invoice Part paid or Paid
                automatically.
              </p>

              <SectionTitle>What is included (optional, printed under the totals)</SectionTitle>
              <Field label="Heading">
                <input value={form.inclusions_title} onChange={(e) => set("inclusions_title", e.target.value)} placeholder="e.g. A complete kit for hands-on growing" className={inputClass} />
              </Field>
              <Field label="Points (one per line)">
                <textarea rows={4} value={form.inclusions} onChange={(e) => set("inclusions", e.target.value)} placeholder={"Tray\nCocopeat\n3 seed varieties\nScissors and spray bottle"} className={inputClass} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Prepared by">
                  <input value={form.prepared_by} onChange={(e) => set("prepared_by", e.target.value)} placeholder="Name" className={inputClass} />
                </Field>
                <Field label="Designation">
                  <input value={form.prepared_by_title} onChange={(e) => set("prepared_by_title", e.target.value)} placeholder="e.g. Founder, Arka Greens" className={inputClass} />
                </Field>
              </div>

              <Field label="Notes (optional)">
                <textarea rows={2} value={form.notes} onChange={(e) => set("notes", e.target.value)} className={inputClass} />
              </Field>
              <Field label="Terms & conditions (optional)">
                <textarea rows={3} value={form.terms} onChange={(e) => set("terms", e.target.value)} placeholder="Leave blank to use the default terms from Admin > Settings" className={inputClass} />
              </Field>

              {error && <p className="text-sm text-red-600">{error}</p>}
              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-full bg-forest-900 py-3 text-sm font-medium text-cream transition-colors hover:bg-forest-800 disabled:opacity-60"
              >
                {saving ? "Saving..." : editing ? "Save Changes" : "Create Invoice"}
              </button>
            </form>
          </div>
        </div>
      )}

      {loading ? (
        <p className="mt-6 text-ink-500">Loading invoices...</p>
      ) : loadError ? (
        <p className="mt-6 text-red-600">{loadError}</p>
      ) : visible.length === 0 ? (
        <p className="mt-6 text-ink-500">
          {invoices.length === 0 ? "No invoices yet. Create one, or convert an accepted quotation." : "No invoices match."}
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-2xl border border-forest-900/10 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-forest-900/10 text-left text-xs uppercase tracking-wide text-ink-500">
                <th className="px-4 py-3">Invoice</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Due</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Balance</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {visible.map((inv) => {
                const status = shownStatus(inv);
                const balance = inv.status === "cancelled" ? 0 : inv.total - inv.amount_paid;
                return (
                  <tr key={inv.id} className="border-b border-forest-900/8 last:border-0">
                    <td className="px-4 py-3">
                      <span className="font-medium text-forest-950">{inv.invoice_number}</span>
                      <span className="block text-ink-700">
                        {inv.customer_name}
                        {inv.company_name ? ` · ${inv.company_name}` : ""}
                      </span>
                      <span className="mt-0.5 inline-block rounded-full bg-forest-900/6 px-2 py-0.5 text-[10px] font-medium text-forest-800">
                        {categoryLabels[inv.category]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-ink-700">{new Date(inv.invoice_date).toLocaleDateString("en-IN")}</td>
                    <td className="px-4 py-3 text-ink-700">{new Date(inv.due_date).toLocaleDateString("en-IN")}</td>
                    <td className="px-4 py-3 text-right font-medium text-forest-950">{formatINR(inv.total)}</td>
                    <td className={cn("px-4 py-3 text-right", balance > 0 ? "text-forest-950" : "text-ink-500")}>
                      {formatINR(balance)}
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn("rounded-full px-2.5 py-1 text-xs font-medium", statusStyles[status])}>
                        {statusLabels[status]}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handlePreview(inv)}
                          disabled={!business}
                          title="Preview PDF"
                          aria-label={`Preview PDF for ${inv.invoice_number}`}
                          className="rounded-lg p-1.5 text-forest-900 hover:bg-forest-900/8 disabled:opacity-40"
                        >
                          <FileDown className="h-4 w-4" />
                        </button>
                        {inv.status !== "paid" && inv.status !== "cancelled" && (
                          <button
                            onClick={() => openEdit(inv)}
                            title="Record payment"
                            aria-label={`Record payment for ${inv.invoice_number}`}
                            className="rounded-lg p-1.5 text-forest-900 hover:bg-forest-900/8"
                          >
                            <Wallet className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          onClick={() => openEdit(inv)}
                          title="Edit"
                          aria-label={`Edit ${inv.invoice_number}`}
                          className="rounded-lg p-1.5 text-forest-900 hover:bg-forest-900/8"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        {(inv.status === "draft" || inv.status === "cancelled") && (
                          <button
                            onClick={() => handleDelete(inv)}
                            title="Delete"
                            aria-label={`Delete ${inv.invoice_number}`}
                            className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <PdfPreviewModal preview={preview} onClose={() => setPreview(null)} />
    </div>
  );
}
