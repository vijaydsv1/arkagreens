import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  FileCheck,
  LayoutDashboard,
  Leaf,
  Receipt,
  GraduationCap,
  FileText,
  Settings,
  LogOut,
  Boxes,
  Inbox,
  Users,
  Image as ImageIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/brand/Logo";
import { useAuth } from "@/context/AuthContext";

const links = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/products", label: "Products", icon: Leaf },
  { to: "/admin/inventory", label: "Inventory", icon: Boxes },
  { to: "/admin/workshops", label: "Workshops", icon: GraduationCap },
  { to: "/admin/orders", label: "Orders", icon: Receipt },
  { to: "/admin/customers", label: "Customers", icon: Users },
  { to: "/admin/inbox", label: "Inbox", icon: Inbox },
  { to: "/admin/photos", label: "Site Photos", icon: ImageIcon },
  { to: "/admin/quotations", label: "Quotations", icon: FileText },
  { to: "/admin/invoices", label: "Invoices", icon: FileCheck },
  { to: "/admin/settings", label: "Settings", icon: Settings },
];

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/admin/login", { replace: true });
  }

  return (
    <div className="flex min-h-screen bg-cream">
      <aside className="flex w-60 flex-col border-r border-forest-900/10 bg-white px-4 py-6">
        <div className="px-2">
          <Logo tone="dark" size="sm" />
        </div>
        <nav className="mt-8 flex flex-1 flex-col gap-1">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive ? "bg-forest-900 text-cream" : "text-ink-700 hover:bg-forest-900/6",
                )
              }
            >
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-forest-900/10 pt-4">
          <p className="truncate px-3 text-xs text-ink-500">{user?.email}</p>
          <button
            onClick={handleLogout}
            className="mt-2 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-ink-700 transition-colors hover:bg-forest-900/6"
          >
            <LogOut className="h-4 w-4" />
            Log Out
          </button>
        </div>
      </aside>
      <main className="flex-1 overflow-y-auto p-8">
        <Outlet />
      </main>
    </div>
  );
}
