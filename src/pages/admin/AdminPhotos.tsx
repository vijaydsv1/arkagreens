import { useEffect, useRef, useState } from "react";
import { ImagePlus, RotateCcw } from "lucide-react";
import { fetchSiteSlots, mediaUrl, resetSiteImage, uploadSiteImage, type SiteSlot } from "@/lib/api";

function SlotCard({ slot, onChange }: { slot: SiteSlot; onChange: (url: string | null) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onFile(file?: File) {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const res = await uploadSiteImage(slot.key, file);
      onChange(res.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  async function reset() {
    if (!confirm("Go back to the default photo for this spot?")) return;
    setBusy(true);
    try {
      await resetSiteImage(slot.key);
      onChange(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-forest-900/10 bg-white">
      <div className="flex h-44 items-center justify-center bg-forest-900/[0.05]">
        {slot.url ? (
          <img src={mediaUrl(slot.url)} alt={slot.label} className="h-full w-full object-cover" />
        ) : (
          <p className="px-4 text-center text-xs text-ink-500">Using the default photo</p>
        )}
      </div>
      <div className="p-4">
        <p className="text-sm font-medium text-forest-950">{slot.label}</p>
        <div className="mt-3 flex gap-2">
          <button
            onClick={() => input.current?.click()}
            disabled={busy}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-forest-900 px-3 py-2 text-xs font-medium text-cream hover:bg-forest-800 disabled:opacity-60"
          >
            <ImagePlus className="h-3.5 w-3.5" /> {busy ? "Working..." : slot.url ? "Replace" : "Upload"}
          </button>
          {slot.url && (
            <button
              onClick={reset}
              disabled={busy}
              title="Use the default photo"
              className="rounded-lg border border-forest-900/15 px-3 text-ink-700 hover:bg-forest-900/6"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => onFile(e.target.files?.[0])}
        />
      </div>
    </div>
  );
}

export function AdminPhotos() {
  const [slots, setSlots] = useState<SiteSlot[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSiteSlots()
      .then(setSlots)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold text-forest-950">Site Photos</h1>
      <p className="mt-1 max-w-2xl text-sm text-ink-500">
        Change the main photos on the website. JPEG, PNG or WebP up to 8 MB; landscape photos work best. Product
        photos are added from the Products page.
      </p>
      {loading && <p className="mt-6 text-ink-500">Loading...</p>}
      <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {slots.map((s) => (
          <SlotCard
            key={s.key}
            slot={s}
            onChange={(url) => setSlots((prev) => prev.map((x) => (x.key === s.key ? { ...x, url } : x)))}
          />
        ))}
      </div>
    </div>
  );
}
