import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Logo } from "@/components/brand/Logo";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";

const inputClass =
  "w-full rounded-lg border border-forest-900/15 bg-white px-4 py-2.5 text-forest-950 placeholder-ink-300 outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20";

export function AdminLogin() {
  const { user, login, logout, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!authLoading && user?.role === "admin") {
    return <Navigate to="/admin" replace />;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const loggedInUser = await login(email, password);
      if (loggedInUser.role !== "admin") {
        await logout();
        setError("This account doesn't have admin access.");
        return;
      }
      navigate("/admin", { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-forest-950 px-6">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8">
        <div className="flex justify-center">
          <Logo tone="dark" size="sm" />
        </div>
        <h1 className="mt-6 text-center font-display text-xl font-semibold text-forest-950">
          Admin Login
        </h1>
        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-forest-950">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className={inputClass}
              autoFocus
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-forest-950">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className={inputClass}
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-forest-900 py-3 text-sm font-medium text-cream transition-colors hover:bg-forest-800 disabled:opacity-60"
          >
            {submitting ? "Logging in..." : "Log In"}
          </button>
        </form>
      </div>
    </div>
  );
}
