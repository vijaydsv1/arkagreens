import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Upload } from "lucide-react";
import {
  adminChangePassword,
  fetchBusinessProfile,
  updateBusinessProfile,
  uploadBusinessSignature,
  removeBusinessSignature,
  ApiError,
  type BusinessProfile,
} from "@/lib/api";
import defaultSignature from "@/assets/default-signature.png";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8001";

const inputClass =
  "w-full rounded-lg border border-forest-900/15 bg-white px-4 py-2.5 text-forest-950 placeholder-ink-300 outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20";

const emptyProfile: BusinessProfile = {
  company_name: "",
  address: "",
  gstin: "",
  phone: "",
  email: "",
  bank_name: "",
  bank_account_number: "",
  bank_ifsc: "",
  terms: "",
  signature_url: null,
  updated_at: "",
};

type TextField = Exclude<keyof BusinessProfile, "signature_url" | "updated_at">;

function PasswordSection() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess(false);

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New password and confirmation don't match.");
      return;
    }

    setSubmitting(true);
    try {
      await adminChangePassword({ current_password: currentPassword, new_password: newPassword });
      setSuccess(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-2xl border border-forest-900/10 bg-white p-8">
      <h2 className="font-display text-lg font-semibold text-forest-950">Change Password</h2>
      <p className="mt-1 text-sm text-ink-500">Update the password for this admin account.</p>
      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div>
          <label className="mb-2 block text-sm font-medium text-forest-950">
            Current Password
          </label>
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
            className={inputClass}
          />
        </div>
        <div>
          <label className="mb-2 block text-sm font-medium text-forest-950">New Password</label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="At least 8 characters"
            required
            className={inputClass}
          />
        </div>
        <div>
          <label className="mb-2 block text-sm font-medium text-forest-950">
            Confirm New Password
          </label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            className={inputClass}
          />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        {success && <p className="text-sm text-forest-700">Password updated successfully.</p>}
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-full bg-forest-900 py-3 text-sm font-medium text-cream transition-colors hover:bg-forest-800 disabled:opacity-60"
        >
          {submitting ? "Updating..." : "Update Password"}
        </button>
      </form>
    </div>
  );
}

function BusinessProfileSection() {
  const [profile, setProfile] = useState<BusinessProfile>(emptyProfile);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [saving, setSaving] = useState(false);
  const [signatureUploading, setSignatureUploading] = useState(false);
  const [signatureError, setSignatureError] = useState("");

  useEffect(() => {
    fetchBusinessProfile()
      .then(setProfile)
      .finally(() => setLoading(false));
  }, []);

  async function handleSignatureUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setSignatureError("");
    setSignatureUploading(true);
    try {
      const updated = await uploadBusinessSignature(file);
      setProfile(updated);
    } catch (err) {
      setSignatureError(err instanceof ApiError ? err.message : "Upload failed. Please try again.");
    } finally {
      setSignatureUploading(false);
      e.target.value = "";
    }
  }

  async function handleSignatureReset() {
    setSignatureError("");
    setSignatureUploading(true);
    try {
      const updated = await removeBusinessSignature();
      setProfile(updated);
    } catch (err) {
      setSignatureError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSignatureUploading(false);
    }
  }

  function field(key: TextField) {
    return {
      value: profile[key],
      onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        setProfile((p) => ({ ...p, [key]: e.target.value })),
    };
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess(false);
    setSaving(true);
    try {
      const updated = await updateBusinessProfile(profile);
      setProfile(updated);
      setSuccess(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-2xl border border-forest-900/10 bg-white p-8">
      <h2 className="font-display text-lg font-semibold text-forest-950">Business Details</h2>
      <p className="mt-1 text-sm text-ink-500">
        Printed on every generated invoice and quotation.
      </p>

      {loading ? (
        <p className="mt-6 text-ink-500">Loading...</p>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-forest-950">Company Name</label>
            <input required className={inputClass} {...field("company_name")} />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-forest-950">Address</label>
            <textarea rows={2} className={inputClass} {...field("address")} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-forest-950">Phone</label>
              <input className={inputClass} {...field("phone")} />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-forest-950">Email</label>
              <input type="email" className={inputClass} {...field("email")} />
            </div>
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-forest-950">GSTIN</label>
            <input
              className={inputClass}
              placeholder="e.g. 29ABCDE1234F1Z5"
              {...field("gstin")}
            />
          </div>
          <p className="pt-2 text-xs font-medium uppercase tracking-wide text-ink-500">
            Bank Details (shown on invoices)
          </p>
          <div>
            <label className="mb-2 block text-sm font-medium text-forest-950">Bank Name</label>
            <input className={inputClass} {...field("bank_name")} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-forest-950">
                Account Number
              </label>
              <input className={inputClass} {...field("bank_account_number")} />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-forest-950">IFSC</label>
              <input className={inputClass} {...field("bank_ifsc")} />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-forest-950">
              Terms &amp; Conditions
            </label>
            <textarea
              rows={3}
              placeholder="Printed on every invoice and quotation, e.g. payment terms, validity, disclaimers."
              className={inputClass}
              {...field("terms")}
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-forest-950">Signature</label>
            <p className="mb-2 text-xs text-ink-500">
              Used above &ldquo;Authorized Signatory&rdquo; on every generated invoice and
              quotation. A default signature is used until you upload your own — upload is
              optional, not required.
            </p>
            <div className="flex items-center gap-4">
              <img
                src={profile.signature_url ? `${API_URL}${profile.signature_url}` : defaultSignature}
                alt="Signature"
                className="h-14 w-28 rounded-lg border border-forest-900/10 bg-white object-contain p-1"
              />
              <div className="flex flex-col gap-1.5">
                <label className="flex cursor-pointer items-center gap-1.5 rounded-full border border-forest-900/15 px-3 py-1.5 text-xs font-medium text-forest-900 transition-colors hover:bg-forest-900/6">
                  <Upload className="h-3.5 w-3.5" />
                  {signatureUploading
                    ? "Working..."
                    : profile.signature_url
                      ? "Replace"
                      : "Upload Your Own"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleSignatureUpload}
                    disabled={signatureUploading}
                    className="hidden"
                  />
                </label>
                {profile.signature_url && (
                  <button
                    type="button"
                    onClick={handleSignatureReset}
                    disabled={signatureUploading}
                    className="text-xs text-ink-500 underline hover:text-forest-900 disabled:opacity-50"
                  >
                    Reset to default
                  </button>
                )}
              </div>
            </div>
            {signatureError && <p className="mt-2 text-sm text-red-600">{signatureError}</p>}
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}
          {success && <p className="text-sm text-forest-700">Business details saved.</p>}
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-full bg-forest-900 py-3 text-sm font-medium text-cream transition-colors hover:bg-forest-800 disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Business Details"}
          </button>
        </form>
      )}
    </div>
  );
}

export function AdminSettings() {
  return (
    <div>
      <h1 className="font-display text-2xl font-semibold text-forest-950">Settings</h1>
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <BusinessProfileSection />
        <PasswordSection />
      </div>
    </div>
  );
}
