import { useState, type ReactNode } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ScrollToTop } from "@/components/layout/ScrollToTop";
import { SplashScreen } from "@/components/splash/SplashScreen";
import { FaqChatbot } from "@/components/chat/FaqChatbot";
import { CartProvider } from "@/context/CartContext";
import { AuthProvider } from "@/context/AuthContext";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { RequireAdmin } from "@/components/auth/RequireAdmin";
import { Home } from "@/pages/Home";
import { About } from "@/pages/About";
import { AboutMicrogreens } from "@/pages/AboutMicrogreens";
import { Products } from "@/pages/Products";
import { ProductDetail } from "@/pages/ProductDetail";
import { Benefits } from "@/pages/Benefits";
import { HowItWorks } from "@/pages/HowItWorks";
import { Testimonials } from "@/pages/Testimonials";
import { Blog } from "@/pages/Blog";
import { FAQ } from "@/pages/FAQ";
import { Contact } from "@/pages/Contact";
import { Checkout } from "@/pages/Checkout";
import { Workshops } from "@/pages/Workshops";
import { Login } from "@/pages/Login";
import { Signup } from "@/pages/Signup";
import { Account } from "@/pages/Account";
import { AdminLogin } from "@/pages/admin/AdminLogin";
import { AdminLayout } from "@/pages/admin/AdminLayout";
import { AdminDashboard } from "@/pages/admin/AdminDashboard";
import { AdminProducts } from "@/pages/admin/AdminProducts";
import { AdminWorkshops } from "@/pages/admin/AdminWorkshops";
import { AdminOrders } from "@/pages/admin/AdminOrders";
import { AdminQuotations } from "@/pages/admin/AdminQuotations";
import { AdminInvoices } from "@/pages/admin/AdminInvoices";
import { Privacy, Terms } from "@/pages/Legal";
import { FindYourGreens } from "@/pages/FindYourGreens";
import { AdminInbox } from "@/pages/admin/AdminInbox";
import { AdminCustomers } from "@/pages/admin/AdminCustomers";
import { AdminInventory } from "@/pages/admin/AdminInventory";
import { AdminPhotos } from "@/pages/admin/AdminPhotos";
import { AdminSettings } from "@/pages/admin/AdminSettings";

const SPLASH_KEY = "arka-splash-seen";

const ALWAYS_SHOW_SPLASH = false;

function shouldShowSplash() {
  if (ALWAYS_SHOW_SPLASH) return true;
  try {
    return !sessionStorage.getItem(SPLASH_KEY);
  } catch {
    return true;
  }
}

// Public site chrome (splash, Navbar, Footer) -- kept completely separate
// from the admin panel so the two experiences never bleed into each other.
function PublicLayout({ children }: { children: ReactNode }) {
  const [showSplash, setShowSplash] = useState(shouldShowSplash);

  function handleSplashDone() {
    try {
      sessionStorage.setItem(SPLASH_KEY, "1");
    } catch {
      // ignore (private browsing, storage disabled, etc.)
    }
    setShowSplash(false);
  }

  return (
    <>
      {showSplash && <SplashScreen onDone={handleSplashDone} />}
      <div className="flex min-h-screen flex-col bg-cream">
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
      </div>
      <FaqChatbot />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route
              path="/admin"
              element={
                <RequireAdmin>
                  <AdminLayout />
                </RequireAdmin>
              }
            >
              <Route index element={<AdminDashboard />} />
              <Route path="products" element={<AdminProducts />} />
              <Route path="workshops" element={<AdminWorkshops />} />
              <Route path="orders" element={<AdminOrders />} />
              <Route path="quotations" element={<AdminQuotations />} />
              <Route path="invoices" element={<AdminInvoices />} />
              <Route path="inventory" element={<AdminInventory />} />
              <Route path="customers" element={<AdminCustomers />} />
              <Route path="inbox" element={<AdminInbox />} />
              <Route path="photos" element={<AdminPhotos />} />
              <Route path="settings" element={<AdminSettings />} />
            </Route>

            <Route
              path="*"
              element={
                <PublicLayout>
                  <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/about" element={<About />} />
                    <Route path="/about-microgreens" element={<AboutMicrogreens />} />
                    <Route path="/products" element={<Products />} />
                    <Route path="/find-your-greens" element={<FindYourGreens />} />
                    <Route path="/products/:id" element={<ProductDetail />} />
                    <Route path="/benefits" element={<Benefits />} />
                    <Route path="/how-it-works" element={<HowItWorks />} />
                    <Route path="/workshops" element={<Workshops />} />
                    <Route path="/testimonials" element={<Testimonials />} />
                    <Route path="/blog" element={<Blog />} />
                    <Route path="/privacy" element={<Privacy />} />
                    <Route path="/terms" element={<Terms />} />
                    <Route path="/faq" element={<FAQ />} />
                    <Route path="/contact" element={<Contact />} />
                    <Route path="/checkout" element={<Checkout />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/signup" element={<Signup />} />
                    <Route
                      path="/account"
                      element={
                        <RequireAuth>
                          <Account />
                        </RequireAuth>
                      }
                    />
                  </Routes>
                </PublicLayout>
              }
            />
          </Routes>
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}
