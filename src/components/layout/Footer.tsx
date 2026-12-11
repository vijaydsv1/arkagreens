import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Mail, Phone, MapPin, AtSign, Send, ArrowRight } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { subscribeNewsletter } from "@/lib/api";

const explore = [
  { href: "/about", label: "About Us" },
  { href: "/products", label: "Products" },
  { href: "/benefits", label: "Benefits" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/workshops", label: "Workshops" },
  { href: "/find-your-greens", label: "Find Your Greens" },
];

const more = [
  { href: "/testimonials", label: "Testimonials" },
  { href: "/blog", label: "Journal" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
];

export function Footer() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubscribe(e: FormEvent) {
    e.preventDefault();
    if (!email) return;
    setSubmitting(true);
    setError("");
    try {
      await subscribeNewsletter(email);
      setSubscribed(true);
      setEmail("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <footer className="bg-forest-950 text-cream">
      <div className="border-b border-cream/10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-6 py-10 text-center lg:flex-row lg:px-10 lg:text-left">
          <div>
            <p className="font-display text-xl font-semibold text-cream">Stay in the Loop</p>
            <p className="mt-1 text-sm text-cream/60">
              Fresh harvest updates, recipes, and wellness tips — no spam, ever.
            </p>
          </div>
          <div className="w-full max-w-sm">
            {subscribed ? (
              <p className="text-sm font-medium text-gold-400">Thanks for subscribing!</p>
            ) : (
              <form onSubmit={handleSubscribe} className="flex w-full flex-col gap-2 sm:flex-row">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Your email address"
                  className="w-full rounded-full border border-cream/20 bg-cream/5 px-5 py-2.5 text-sm text-cream placeholder-cream/40 outline-none focus:border-gold-400"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-gold-400 px-5 py-2.5 text-sm font-medium text-forest-950 transition-colors hover:bg-gold-300 disabled:opacity-60"
                >
                  {submitting ? "..." : "Subscribe"} <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </form>
            )}
            {error && <p className="mt-2 text-xs text-red-300">{error}</p>}
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-6 py-16 lg:px-10">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
          <div>
            <Link to="/">
              <Logo tone="light" />
            </Link>
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-cream/60">
              Fresh, organic microgreens and superfoods delivered to your doorstep.
            </p>
            <div className="mt-6 flex gap-3">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-cream/15 text-cream/70 transition-colors hover:border-gold-400 hover:text-gold-400"
                aria-label="Instagram"
              >
                <AtSign className="h-4 w-4" />
              </a>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-cream/15 text-cream/70 transition-colors hover:border-gold-400 hover:text-gold-400"
                aria-label="Facebook"
              >
                <Send className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div>
            <p className="eyebrow mb-5 text-gold-400/90">Explore</p>
            <ul className="space-y-3">
              {explore.map((l) => (
                <li key={l.href}>
                  <Link to={l.href} className="text-sm text-cream/70 hover:text-cream">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="eyebrow mb-5 text-gold-400/90">Resources</p>
            <ul className="space-y-3">
              {more.map((l) => (
                <li key={l.href}>
                  <Link to={l.href} className="text-sm text-cream/70 hover:text-cream">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="eyebrow mb-5 text-gold-400/90">Get in Touch</p>
            <ul className="space-y-4 text-sm text-cream/70">
              <li className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
                <a href="tel:+918197469989" className="hover:text-cream">
                  +91 81974 69989
                </a>
              </li>
              <li className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
                <a href="mailto:arkagreens99@gmail.com" className="hover:text-cream">
                  arkagreens99@gmail.com
                </a>
              </li>
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
                <span>Bangalore, India</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-cream/10 pt-8 text-xs text-cream/50 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} Arka Greens. All rights reserved.</p>
          <div className="flex gap-5">
            <Link to="/privacy" className="hover:text-cream">Privacy Policy</Link>
            <Link to="/terms" className="hover:text-cream">Terms of Service</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
