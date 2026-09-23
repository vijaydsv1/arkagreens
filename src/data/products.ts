// ---------------------------------------------------------------------------
// PLACEHOLDER PRICING
// No real prices exist yet (the original site was inquiry-only). These are
// flat per-category placeholders so the shop UI works end-to-end -- replace
// with real prices before going live.
// ---------------------------------------------------------------------------
export const PRICING = {
  microgreen: { price: 70, unit: "50g pack" },
  sprout: { price: 50, unit: "100g pack" },
  flower: { price: 120, unit: "20g pack" },
};

export type ProductCategory = "microgreen" | "sprout" | "flower";

export interface ProductItem {
  id: string;
  name: string;
  benefits: string;
  price: number;
  unit: string;
  category: ProductCategory;
}

function slugify(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function withPricing(
  category: ProductCategory,
  items: { name: string; benefits: string }[],
): ProductItem[] {
  return items.map((item) => ({
    id: `${category}-${slugify(item.name)}`,
    ...item,
    ...PRICING[category],
    category,
  }));
}

export const microgreens: ProductItem[] = withPricing("microgreen", [
  { name: "Wheatgrass", benefits: "Detox, Energy, Immunity" },
  { name: "Sunflower", benefits: "Protein, Minerals, Taste" },
  { name: "Pea Shoots", benefits: "Sweet, Tender, Nutritious" },
  { name: "Radish", benefits: "Peppery, Digestive Support" },
  { name: "Purple Radish", benefits: "Antioxidants, Visual Appeal" },
  { name: "Mustard", benefits: "Spicy, Metabolism Boost" },
  { name: "Fenugreek", benefits: "Bitter, Blood Sugar Support" },
  { name: "Flax", benefits: "Omega-3, Heart Health" },
  { name: "Arugula", benefits: "Peppery, Detox Support" },
  { name: "Kale", benefits: "Nutrient Dense, Hearty" },
  { name: "Cabbage", benefits: "Crunchy, Digestive Health" },
  { name: "Cauliflower", benefits: "Mild, Sulforaphane Rich" },
  { name: "Pok Choi", benefits: "Asian Flavor, Calcium Rich" },
  { name: "Basil", benefits: "Aromatic, Anti-inflammatory" },
  { name: "Onion", benefits: "Pungent, Immune Support" },
  { name: "Beetroot", benefits: "Sweet, Nitrates for Energy" },
  { name: "Spinach", benefits: "Iron Rich, Mild Taste" },
  { name: "Carrot", benefits: "Sweet, Beta-Carotene" },
  { name: "Broccoli", benefits: "Cruciferous, Detox" },
  { name: "Sweet Corn", benefits: "Sweet, Lutein for Eyes" },
  { name: "Amaranthus Red", benefits: "Colorful, Antioxidants" },
  { name: "Cilantro", benefits: "Fresh, Detox Support" },
  { name: "Roselle", benefits: "Tart, Vitamin C Rich" },
  { name: "Kohlrabi", benefits: "Mild, Vitamin K Rich" },
  { name: "Garlic", benefits: "Pungent, Antimicrobial" },
  { name: "Chia", benefits: "Omega-3, Complete Protein" },
  { name: "Celery", benefits: "Hydrating, Mineral Rich" },
  { name: "Lettuce", benefits: "Tender, Lutein Rich" },
  { name: "Chives", benefits: "Onion Flavor, Minerals" },
]);

export const sprouts: ProductItem[] = withPricing("sprout", [
  { name: "Mung Bean", benefits: "Protein, Digestive Enzymes" },
  { name: "Alfalfa", benefits: "Complete Amino Acids" },
  { name: "Broccoli", benefits: "Sulforaphane, Detox" },
  { name: "Fenugreek", benefits: "Blood Sugar Support" },
  { name: "Radish", benefits: "Peppery, Metabolism" },
  { name: "Wheat", benefits: "Complete Nutrition" },
  { name: "Chia", benefits: "Omega-3, Fiber" },
  { name: "Clover", benefits: "Hormone Balance" },
  { name: "Lentil", benefits: "Protein, Iron" },
  { name: "Sunflower", benefits: "Vitamin E, Minerals" },
  { name: "Mustard", benefits: "Spicy, Metabolism" },
]);

export const edibleFlowers: ProductItem[] = withPricing("flower", [
  { name: "Nasturtium", benefits: "Peppery, Vitamin C" },
  { name: "Pansy", benefits: "Mild, Colorful" },
  { name: "Viola", benefits: "Sweet, Antioxidants" },
  { name: "Marigold", benefits: "Golden, Anti-inflammatory" },
  { name: "Calendula", benefits: "Healing, Skin Health" },
  { name: "Dianthus", benefits: "Spicy, Aromatic" },
  { name: "Cornflower", benefits: "Blue Beauty, Antioxidants" },
  { name: "Borage", benefits: "Cucumber Flavor, Cooling" },
  { name: "Lavender", benefits: "Floral, Calming" },
  { name: "Daisy", benefits: "Cheerful, Mild" },
  { name: "Chamomile", benefits: "Soothing, Sleep Support" },
  { name: "Hollyhock", benefits: "Showy, Antioxidants" },
  { name: "Impatiens", benefits: "Colorful, Delicate" },
  { name: "Begonia", benefits: "Tangy, Vitamin C" },
]);

// ---------------------------------------------------------------------------
// Category growing/storage guides -- shared across every variety in a
// category rather than invented per-variety, since we don't have verified
// exact germination rates or harvest days for each of the 50+ items.
// Figures used here match what's already stated elsewhere on the site
// (FAQ, How It Works) rather than new unverified specifics.
// ---------------------------------------------------------------------------
export interface CategoryGuide {
  description: string;
  harvestWindow: string;
  shelfLife: string;
  howToGrow: { title: string; description: string }[];
  storageSeeds: string;
  storageHarvested: string;
}

export const categoryGuides: Record<ProductCategory, CategoryGuide> = {
  microgreen: {
    description:
      "Grown in soil and harvested at the seedling stage, our microgreens pack up to 40x more nutrients than the mature vegetable — a fast, flavorful way to add density to any meal.",
    harvestWindow: "7–14 days after sowing",
    shelfLife: "5–7 days, refrigerated",
    howToGrow: [
      {
        title: "Prepare the tray",
        description: "Fill a growing tray with a high-quality organic medium such as coco coir, ensuring good drainage.",
      },
      {
        title: "Sow the seeds",
        description: "Spread seeds evenly across the surface and press lightly so they make contact with the medium.",
      },
      {
        title: "Cover & germinate",
        description: "Mist thoroughly and cover for 2–3 days to keep conditions dark and moist until seeds sprout.",
      },
      {
        title: "Light & care",
        description: "Uncover and move to natural light or grow lights for 12–16 hours daily, misting regularly.",
      },
      {
        title: "Harvest",
        description: "Once true leaves appear (typically 7–14 days), snip just above the growing medium with clean scissors.",
      },
    ],
    storageSeeds: "Store in an airtight container in a cool, dry place, away from direct sunlight.",
    storageHarvested: "Refrigerate in a sealed container or bag; keep dry and use within 5–7 days for best quality.",
  },
  sprout: {
    description:
      "Grown in water rather than soil and eaten whole — root, stem, and all — our sprouts are a living, enzyme-rich food ready in just a few days.",
    harvestWindow: "3–6 days after soaking",
    shelfLife: "3–5 days, refrigerated",
    howToGrow: [
      {
        title: "Soak the seeds",
        description: "Rinse seeds thoroughly, then soak in clean water for 6–12 hours to kick-start germination.",
      },
      {
        title: "Drain & rinse",
        description: "Drain fully and rinse 2–3 times daily to keep seeds moist without sitting in standing water.",
      },
      {
        title: "Sprout in a jar or tray",
        description: "Keep in a well-ventilated container away from direct sunlight until root tails develop.",
      },
      {
        title: "Harvest",
        description: "Ready in 3–6 days once tails have developed; rinse a final time and drain well before eating or storing.",
      },
    ],
    storageSeeds: "Store in an airtight container in a cool, dry place, away from direct sunlight.",
    storageHarvested: "Refrigerate in a breathable, ventilated container; rinse every day or two and use within 3–5 days.",
  },
  flower: {
    description:
      "Grown specifically for culinary use (never ornamental stock), our edible flowers bring color, delicate flavor, and antioxidants to salads, desserts, and drinks.",
    harvestWindow: "Once blooms fully open",
    shelfLife: "2–4 days, refrigerated",
    howToGrow: [
      {
        title: "Sow in trays or pots",
        description: "Plant in a well-draining organic growing medium suited to the variety.",
      },
      {
        title: "Light & water",
        description: "Provide consistent sunlight and water regularly, keeping the medium moist but not waterlogged.",
      },
      {
        title: "Harvest blooms",
        description: "Pick flowers as they fully open, ideally in the cooler part of the day for best freshness.",
      },
      {
        title: "Handle gently",
        description: "Petals bruise easily — harvest and transport with care to preserve their appearance.",
      },
    ],
    storageSeeds: "Store in an airtight container in a cool, dry place, away from direct sunlight.",
    storageHarvested: "Lightly mist, lay in a lined container, and refrigerate; most delicate — use within 2–4 days.",
  },
};

export interface GrowKit {
  id: string;
  name: string;
  tag: string;
  price: number;
  unit: string;
  featured?: boolean;
  items: string[];
}

export const growKits: GrowKit[] = [
  {
    id: "kit-starter",
    name: "Starter Kit",
    tag: "Perfect for beginners",
    price: 899,
    unit: "1 kit",
    items: [
      "Grow tray with drainage",
      "Premium cocopeat substrate",
      "Organic seed selection",
      "Growing guide and tips",
    ],
  },
  {
    id: "kit-premium",
    name: "Premium Kit",
    tag: "For serious growers",
    price: 1799,
    unit: "1 kit",
    featured: true,
    items: [
      "Multiple grow trays",
      "Bulk cocopeat and nutrients",
      "Complete seed variety pack",
      "Video tutorials and support",
    ],
  },
];
