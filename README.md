# Arka Greens

Shop website for Arka Greens — fresh microgreens, sprouts, edible flowers, and DIY grow kits, based in Bangalore, India. Customers can pay online via Razorpay or submit a pay-later order inquiry; a FastAPI backend handles products, orders, payments, customer accounts, an admin panel, and contact/newsletter submissions.

## Stack

**Frontend**
- [Vite](https://vite.dev) + React 19 + TypeScript
- Tailwind CSS v4
- React Router, Framer Motion, lucide-react

**Backend** (`backend/`)
- FastAPI + SQLAlchemy (SQLite) + Razorpay + JWT cookie auth

## Development

Frontend:

```bash
npm install
cp .env.example .env.local   # set VITE_API_URL / VITE_RAZORPAY_KEY_ID
npm run dev      # start dev server (http://localhost:5173)
npm run build    # type-check + production build
```

Backend:

```bash
cd backend
python -m venv venv
./venv/Scripts/activate      # Windows; use `source venv/bin/activate` on macOS/Linux
pip install -r requirements.txt
cp .env.example .env         # see comments in .env.example for what each var does
uvicorn app.main:app --reload --port 8001
```

Every integration degrades gracefully when unconfigured instead of erroring out:
- No SMTP credentials -> submissions still save to the database, notification email is skipped (logged, not an error).
- No Razorpay keys -> online payment returns a clear "not configured" message; checkout falls back to the pay-later Order Inquiry flow.
- No `RAZORPAY_WEBHOOK_SECRET` -> the `/api/payments/webhook` reconciliation endpoint returns 503; the client-side `/verify` call (fired right after payment) still updates order status normally.
- No `JWT_SECRET_KEY` -> a random one is generated per process, so sessions don't survive a restart. Fine for dev, must be set before deploying.

## Structure

```
src/
  assets/         hero + section images
  components/
    layout/       Navbar, Footer, ScrollToTop
    ui/           shared primitives (Button, Card, Accordion, PageHero, Reveal, ...)
    cart/         CartDrawer
    auth/         RequireAuth, RequireAdmin route guards
  context/        CartContext, AuthContext
  data/           static content (growing guides, testimonials, FAQs, blog posts)
  lib/            api.ts (backend client), razorpay.ts (Checkout.js loader)
  pages/          one file per route, including Checkout, Login/Signup, Account
  pages/admin/    admin dashboard, products, orders, settings (password change)

backend/
  app/
    main.py        FastAPI app, CORS, static /uploads, /api/health
    models.py       User, Product, Order, OrderItem, ContactMessage, NewsletterSubscriber
    auth.py         JWT session cookies, bcrypt password hashing, admin seeding
    routers/        auth, customers, products, orders, payments, admin, contact, newsletter
    email.py        best-effort SMTP notification (never blocks a submission)
    seed_data.py    seeds the products table on first boot if it's empty
```

## Known placeholders to replace before going live

- **SMTP credentials** (`backend/.env`): email notifications are a no-op until these are filled in.
- **Razorpay keys** (`backend/.env`, `VITE_RAZORPAY_KEY_ID`): required for online payment; without them checkout only offers the pay-later inquiry flow.
- **Razorpay webhook secret** (`backend/.env`): without it, payments that don't complete the client-side round trip (closed tab, dropped network) stay `pending` instead of being reconciled.
- **`JWT_SECRET_KEY`, `COOKIE_SECURE`, `CORS_ORIGINS`**: must be set to real production values — see comments in `backend/.env.example`.
- **Admin account**: created once from `ADMIN_EMAIL`/`ADMIN_PASSWORD` on first boot; rotate the password afterwards from Admin → Settings in the dashboard.
