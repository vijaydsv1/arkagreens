import { useEffect, useState } from "react";
import { fetchCustomers, type Customer } from "@/lib/api";

function formatINR(value: number) {
  return `₹${value.toLocaleString("en-IN")}`;
}

export function AdminCustomers() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  useEffect(() => {
    fetchCustomers()
      .then(setCustomers)
      .finally(() => setLoading(false));
  }, []);

  const q = query.trim().toLowerCase();
  const shown = customers.filter((c) => !q || c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q));

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold text-forest-950">Customers</h1>
      <p className="mt-1 text-sm text-ink-500">Registered customer accounts and their orders.</p>

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search by name or email"
        aria-label="Search customers"
        className="mt-6 w-full max-w-sm rounded-lg border border-forest-900/15 bg-white px-4 py-2.5 text-sm outline-none focus:border-forest-900"
      />

      {loading && <p className="mt-6 text-ink-500">Loading customers...</p>}
      {!loading && shown.length === 0 && <p className="mt-6 text-ink-500">No customers found.</p>}

      {shown.length > 0 && (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-forest-900/10 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-forest-900/10 text-xs uppercase tracking-wide text-ink-500">
              <tr>
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">Email</th>
                <th className="px-5 py-3 font-medium">Joined</th>
                <th className="px-5 py-3 text-right font-medium">Orders</th>
                <th className="px-5 py-3 text-right font-medium">Spent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-forest-900/8">
              {shown.map((c) => (
                <tr key={c.id}>
                  <td className="px-5 py-3 font-medium text-forest-950">{c.name}</td>
                  <td className="px-5 py-3 text-ink-700">{c.email}</td>
                  <td className="px-5 py-3 text-ink-500">{new Date(c.created_at).toLocaleDateString("en-IN")}</td>
                  <td className="px-5 py-3 text-right">{c.order_count}</td>
                  <td className="px-5 py-3 text-right font-medium text-forest-950">{formatINR(c.total_spent)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
