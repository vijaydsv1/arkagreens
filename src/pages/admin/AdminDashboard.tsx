import { useEffect, useState } from "react";
import { Receipt, Bell, Leaf, AlertTriangle } from "lucide-react";
import { fetchAdminStats, type AdminStats } from "@/lib/api";

const cards = [
  { key: "total_orders" as const, label: "Total Orders", icon: Receipt },
  { key: "new_orders" as const, label: "New Orders", icon: Bell },
  { key: "total_products" as const, label: "Products", icon: Leaf },
  { key: "low_stock_products" as const, label: "Low Stock", icon: AlertTriangle },
];

export function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null);

  useEffect(() => {
    fetchAdminStats().then(setStats);
  }, []);

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold text-forest-950">Dashboard</h1>
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ key, label, icon: Icon }) => (
          <div key={key} className="rounded-2xl border border-forest-900/10 bg-white p-6">
            <Icon className="h-5 w-5 text-forest-900/50" />
            <p className="mt-4 font-display text-3xl font-semibold text-forest-950">
              {stats ? stats[key] : "–"}
            </p>
            <p className="mt-1 text-sm text-ink-500">{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
