import { useEffect, useState } from "react";
import { useParams, Link, Navigate } from "react-router-dom";
import {
  ArrowLeft,
  Leaf,
  Sprout,
  Flower2,
  Gift,
  Clock,
  Package,
  Minus,
  Plus,
  ShoppingBag,
  BadgeCheck,
  Check,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { useCart } from "@/context/CartContext";
import { usageInstructions } from "@/data/content";
import { categoryGuides } from "@/data/products";
import { formatINR } from "@/pages/Products";
import { fetchProduct, type Product } from "@/lib/api";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8001";

const categoryMeta: Record<Product["category"], { label: string; icon: typeof Leaf }> = {
  microgreen: { label: "Microgreens", icon: Leaf },
  sprout: { label: "Sprouts", icon: Sprout },
  flower: { label: "Edible Flowers", icon: Flower2 },
  kit: { label: "Grow Kits", icon: Gift },
};

const usageByCategory: Record<string, string[]> = {
  microgreen: usageInstructions.find((u) => u.title === "Microgreens")?.steps ?? [],
  sprout: usageInstructions.find((u) => u.title === "Sprouts")?.steps ?? [],
  flower: usageInstructions.find((u) => u.title === "Edible Flowers")?.steps ?? [],
};

export function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const [item, setItem] = useState<Product | null | "not-found">(null);
  const { lines, addItem, setQuantity } = useCart();

  useEffect(() => {
    if (!id) return;
    setItem(null);
    fetchProduct(id)
      .then(setItem)
      .catch(() => setItem("not-found"));
  }, [id]);

  if (item === "not-found") {
    return <Navigate to="/products" replace />;
  }

  if (!item) {
    return (
      <section className="py-32 text-center">
        <p className="text-ink-500">Loading...</p>
      </section>
    );
  }

  const baseGuide = categoryGuides[item.category as keyof typeof categoryGuides];
  const hasGuideOverride = Boolean(
    item.guide_description ||
      item.guide_harvest_window ||
      item.guide_shelf_life ||
      item.guide_how_to_grow ||
      item.guide_storage_seeds ||
      item.guide_storage_harvested,
  );
  // Per-product fields override the shared category guide field-by-field;
  // anything left blank on the product falls back to the category default.
  const guide =
    baseGuide || hasGuideOverride
      ? {
          description: item.guide_description ?? baseGuide?.description ?? "",
          harvestWindow: item.guide_harvest_window ?? baseGuide?.harvestWindow ?? "",
          shelfLife: item.guide_shelf_life ?? baseGuide?.shelfLife ?? "",
          howToGrow: item.guide_how_to_grow ?? baseGuide?.howToGrow ?? [],
          storageSeeds: item.guide_storage_seeds ?? baseGuide?.storageSeeds ?? "",
          storageHarvested: item.guide_storage_harvested ?? baseGuide?.storageHarvested ?? "",
        }
      : null;
  const usageSteps = item.guide_how_to_use ?? usageByCategory[item.category] ?? [];
  const meta = categoryMeta[item.category];
  const Icon = meta.icon;
  const line = lines.find((l) => l.id === item.id);
  const quantity = line?.quantity ?? 0;

  return (
    <>
      <section className="bg-forest-950 pb-16 pt-36 md:pb-20 md:pt-44">
        <Container>
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-sm text-cream/60 transition-colors hover:text-cream"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Products
          </Link>
          <Reveal className="mt-6 flex flex-col items-start gap-6 sm:flex-row sm:items-center">
            {item.image_url ? (
              <img
                src={`${API_URL}${item.image_url}`}
                alt={item.name}
                className="h-16 w-16 shrink-0 rounded-2xl object-cover"
              />
            ) : (
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-cream/10 text-cream">
                <Icon className="h-7 w-7" />
              </span>
            )}
            <div>
              <p className="eyebrow text-gold-400">{meta.label}</p>
              <h1 className="mt-2 font-display text-3xl font-semibold text-cream md:text-4xl">
                {item.name}
              </h1>
              <p className="mt-1 text-cream/70">{item.benefits}</p>
            </div>
          </Reveal>
        </Container>
      </section>

      <section className="py-20 md:py-28">
        <Container>
          <div className="grid grid-cols-1 gap-14 lg:grid-cols-[1fr_0.85fr]">
            <div>
              {guide && (
                <>
                  <Reveal>
                    <p className="text-lg leading-relaxed text-ink-500">{guide.description}</p>
                  </Reveal>

                  <Reveal delay={0.08}>
                    <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3">
                      <div className="rounded-xl border border-forest-900/8 bg-white p-4">
                        <Clock className="h-4 w-4 text-gold-600" />
                        <p className="mt-2 text-xs text-ink-500">Harvest Window</p>
                        <p className="mt-0.5 text-sm font-medium text-forest-950">{guide.harvestWindow}</p>
                      </div>
                      <div className="rounded-xl border border-forest-900/8 bg-white p-4">
                        <Package className="h-4 w-4 text-gold-600" />
                        <p className="mt-2 text-xs text-ink-500">Shelf Life</p>
                        <p className="mt-0.5 text-sm font-medium text-forest-950">{guide.shelfLife}</p>
                      </div>
                      <div className="rounded-xl border border-forest-900/8 bg-white p-4">
                        <BadgeCheck className="h-4 w-4 text-gold-600" />
                        <p className="mt-2 text-xs text-ink-500">Organic &amp; Non-GMO</p>
                        <p className="mt-0.5 text-sm font-medium text-forest-950">Yes</p>
                      </div>
                    </div>
                  </Reveal>

                  <Reveal delay={0.16}>
                    <h2 className="mt-14 font-display text-xl font-semibold text-forest-950">
                      How It&rsquo;s Grown
                    </h2>
                    <div className="mt-6 space-y-6">
                      {guide.howToGrow.map((step, i) => (
                        <div key={step.title} className="flex gap-4">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-forest-900/8 text-xs font-semibold text-forest-900">
                            {i + 1}
                          </span>
                          <div>
                            <h3 className="font-medium text-forest-950">{step.title}</h3>
                            <p className="mt-1 text-sm leading-relaxed text-ink-500">{step.description}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </Reveal>

                  <Reveal delay={0.2}>
                    <h2 className="mt-14 font-display text-xl font-semibold text-forest-950">Storage</h2>
                    <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="rounded-xl border border-forest-900/8 bg-white p-5">
                        <p className="text-sm font-semibold text-forest-950">Seeds</p>
                        <p className="mt-1.5 text-sm leading-relaxed text-ink-500">{guide.storageSeeds}</p>
                      </div>
                      <div className="rounded-xl border border-forest-900/8 bg-white p-5">
                        <p className="text-sm font-semibold text-forest-950">Harvested</p>
                        <p className="mt-1.5 text-sm leading-relaxed text-ink-500">{guide.storageHarvested}</p>
                      </div>
                    </div>
                  </Reveal>

                  {usageSteps.length > 0 && (
                    <Reveal delay={0.24}>
                      <h2 className="mt-14 font-display text-xl font-semibold text-forest-950">
                        How to Use
                      </h2>
                      <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {usageSteps.map((step) => (
                          <li key={step} className="flex items-start gap-2.5 text-sm text-ink-700">
                            <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />
                            {step}
                          </li>
                        ))}
                      </ul>
                    </Reveal>
                  )}
                </>
              )}

              {!guide && item.details && (
                <Reveal>
                  <h2 className="font-display text-xl font-semibold text-forest-950">What&rsquo;s Included</h2>
                  <ul className="mt-6 space-y-3">
                    {item.details.map((detail) => (
                      <li key={detail} className="flex items-center gap-3 text-ink-700">
                        <Check className="h-4 w-4 shrink-0 text-gold-600" />
                        <span className="text-sm">{detail}</span>
                      </li>
                    ))}
                  </ul>
                </Reveal>
              )}
            </div>

            <Reveal delay={0.12} className="h-fit rounded-2xl border border-forest-900/10 bg-white p-8 lg:sticky lg:top-28">
              <span className="font-display text-3xl font-semibold text-forest-950">
                {formatINR(item.price)}
              </span>
              <span className="ml-1.5 text-sm text-ink-500">/ {item.unit}</span>

              {item.stock_quantity <= 0 ? (
                <p className="mt-6 rounded-full bg-forest-900/8 py-3 text-center text-sm font-medium text-ink-500">
                  Out of Stock
                </p>
              ) : quantity === 0 ? (
                <button
                  onClick={() =>
                    addItem({ id: item.id, name: item.name, unit: item.unit, unitPrice: item.price })
                  }
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-forest-900 py-3 text-sm font-medium text-cream transition-colors hover:bg-forest-800"
                >
                  <ShoppingBag className="h-4 w-4" />
                  Add to Cart
                </button>
              ) : (
                <div className="mt-6 flex items-center justify-between rounded-full border border-forest-900/15 px-2 py-1.5">
                  <button
                    onClick={() => setQuantity(item.id, quantity - 1)}
                    className="flex h-9 w-9 items-center justify-center rounded-full text-forest-900 hover:bg-forest-900/8"
                    aria-label={`Decrease quantity for ${item.name}`}
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="text-sm font-medium text-forest-950">{quantity} in cart</span>
                  <button
                    onClick={() => setQuantity(item.id, quantity + 1)}
                    className="flex h-9 w-9 items-center justify-center rounded-full text-forest-900 hover:bg-forest-900/8"
                    aria-label={`Increase quantity for ${item.name}`}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              )}

              <p className="mt-4 text-xs leading-relaxed text-ink-500">
                Lab-tested, organic, and delivered fresh within 24–48 hours.
              </p>
            </Reveal>
          </div>
        </Container>
      </section>
    </>
  );
}
