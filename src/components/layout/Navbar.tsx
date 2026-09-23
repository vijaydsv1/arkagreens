import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Menu, X, ShoppingBag, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { Logo } from "@/components/brand/Logo";

const links = [
  { href: "/about", label: "About" },
  { href: "/products", label: "Products" },
  { href: "/benefits", label: "Benefits" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/workshops", label: "Workshops" },
  { href: "/blog", label: "Journal" },
  { href: "/faq", label: "FAQ" },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const { itemCount } = useCart();
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  async function handleLogout() {
    setAccountMenuOpen(false);
    await logout();
    navigate("/");
  }

  // Only the home page has a light hero behind the nav -- every other route
  // opens on the dark PageHero, so the transparent-until-scrolled treatment
  // would make dark nav text unreadable against it.
  const isHome = pathname === "/";
  const solid = scrolled || !isHome;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-all duration-300",
          solid ? "bg-cream/85 backdrop-blur-md shadow-[0_1px_0_rgba(14,31,22,0.08)]" : "bg-transparent",
        )}
      >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5 lg:px-10">
        <Link to="/" onClick={() => setOpen(false)}>
          <Logo tone="dark" size="sm" />
        </Link>

        {/*
          Full nav only from xl (1280px): at lg (1024px) there isn't enough
          room for logo + 7 links + cart + CTA without wrapping ("How It
          Works" would break onto two lines) -- the mobile menu covers that
          gap cleanly instead of a cramped in-between layout.
        */}
        <nav className="hidden items-center gap-7 xl:flex">
          {links.map((link) => (
            <NavLink
              key={link.href}
              to={link.href}
              className={({ isActive }) =>
                cn(
                  "text-sm font-medium tracking-wide text-ink-700 transition-colors hover:text-forest-900",
                  isActive && "text-forest-900",
                )
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setCartOpen(true)}
            aria-label="Open cart"
            className="relative flex h-10 w-10 items-center justify-center rounded-full text-forest-950 transition-colors hover:bg-forest-900/8"
          >
            <ShoppingBag className="h-5 w-5" />
            {itemCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-gold-500 px-1 text-[10px] font-semibold text-forest-950">
                {itemCount}
              </span>
            )}
          </button>

          <div className="relative">
            {user ? (
              <>
                <button
                  onClick={() => setAccountMenuOpen((v) => !v)}
                  aria-label="Account menu"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-forest-900/8 text-xs font-semibold text-forest-900 transition-colors hover:bg-forest-900/15"
                >
                  {user.name.charAt(0).toUpperCase()}
                </button>
                {accountMenuOpen && (
                  <div className="absolute right-0 mt-2 w-44 rounded-xl border border-forest-900/10 bg-cream py-2 shadow-soft">
                    <Link
                      to="/account"
                      onClick={() => setAccountMenuOpen(false)}
                      className="block px-4 py-2 text-sm text-ink-700 hover:bg-forest-900/6"
                    >
                      My Account
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="block w-full px-4 py-2 text-left text-sm text-ink-700 hover:bg-forest-900/6"
                    >
                      Log Out
                    </button>
                  </div>
                )}
              </>
            ) : (
              <Link
                to="/login"
                className="flex h-10 w-10 items-center justify-center rounded-full text-forest-950 transition-colors hover:bg-forest-900/8"
                aria-label="Log in"
              >
                <User className="h-5 w-5" />
              </Link>
            )}
          </div>

          <Link
            to="/contact"
            className="hidden items-center rounded-full bg-forest-900 px-6 py-2.5 text-sm font-medium text-cream transition-colors hover:bg-forest-800 xl:inline-flex"
          >
            Get in Touch
          </Link>

          <button
            className="text-forest-950 xl:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-forest-900/10 bg-cream px-6 py-6 xl:hidden">
          <nav className="flex flex-col gap-5">
            {links.map((link) => (
              <NavLink
                key={link.href}
                to={link.href}
                onClick={() => setOpen(false)}
                className="text-base font-medium text-ink-700"
              >
                {link.label}
              </NavLink>
            ))}
            <Link
              to="/contact"
              onClick={() => setOpen(false)}
              className="mt-2 inline-flex w-fit items-center rounded-full bg-forest-900 px-6 py-2.5 text-sm font-medium text-cream"
            >
              Get in Touch
            </Link>
          </nav>
        </div>
      )}
      </header>

      {/*
        Rendered outside <header> deliberately: that element gets
        backdrop-blur when scrolled/non-home, and backdrop-filter creates a
        new containing block for fixed-position descendants -- which broke
        this drawer's full-viewport positioning, rendering it clipped to the
        header's own (short) box instead of the screen.
      */}
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
}
