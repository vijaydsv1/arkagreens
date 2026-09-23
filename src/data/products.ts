// ---------------------------------------------------------------------------
// The product catalog itself (name/price/stock/etc.) now lives in the
// database and is managed through the admin panel -- see src/lib/api.ts
// (fetchProducts) and backend/app/models.py (Product).
//
// What stays here is category-level educational content: growing/storage
// guides shared across every variety in a category rather than invented
// per-variety, since exact germination rates or harvest days aren't
// verified per item. Figures used here match what's stated elsewhere on the
// site (FAQ, How It Works) rather than new unverified specifics.
// ---------------------------------------------------------------------------
export type ProductCategory = "microgreen" | "sprout" | "flower" | "kit";

export interface CategoryGuide {
  description: string;
  harvestWindow: string;
  shelfLife: string;
  howToGrow: { title: string; description: string }[];
  storageSeeds: string;
  storageHarvested: string;
}

export const categoryGuides: Record<"microgreen" | "sprout" | "flower", CategoryGuide> = {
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
