import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Container } from "@/components/ui/Container";
import { PageHero } from "@/components/ui/PageHero";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";

const inputClass =
  "w-full rounded-lg border border-forest-900/15 bg-white px-4 py-2.5 text-forest-950 placeholder-ink-300 outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20";

export function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await signup(name, email, password);
      navigate("/account", { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <PageHero
        eyebrow="Account"
        title="Create an Account"
        description="Track your orders and check out faster next time."
      />
      <section className="py-24 md:py-32">
        <Container>
          <form onSubmit={handleSubmit} className="mx-auto max-w-md space-y-6">
            <div>
              <label className="mb-2 block text-sm font-medium text-forest-950">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                required
                className={inputClass}
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-forest-950">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                required
                className={inputClass}
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-forest-950">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                required
                minLength={8}
                className={inputClass}
              />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-forest-900 py-3.5 text-sm font-medium text-cream transition-colors hover:bg-forest-800 disabled:opacity-60"
            >
              {submitting ? "Creating account..." : "Sign Up"}
            </button>
            <p className="text-center text-sm text-ink-500">
              Already have an account?{" "}
              <Link to="/login" className="text-forest-900 underline">
                Log in
              </Link>
            </p>
          </form>
        </Container>
      </section>
    </>
  );
}
