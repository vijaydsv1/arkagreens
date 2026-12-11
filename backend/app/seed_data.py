import json
import re

from sqlalchemy import select
from sqlalchemy.orm import Session

from app import models

# ---------------------------------------------------------------------------
# One-time catalog seed, mirroring src/data/products.ts (the static file the
# frontend used before products moved into the database). Only runs if the
# products table is empty, so it never overwrites real admin edits.
# ---------------------------------------------------------------------------

PRICING = {
    "microgreen": {"price": 70, "unit": "50g pack"},
    "sprout": {"price": 50, "unit": "100g pack"},
    "flower": {"price": 120, "unit": "20g pack"},
}

MICROGREENS = [
    ("Wheatgrass", "Detox, Energy, Immunity"),
    ("Sunflower", "Protein, Minerals, Taste"),
    ("Pea Shoots", "Sweet, Tender, Nutritious"),
    ("Radish", "Peppery, Digestive Support"),
    ("Purple Radish", "Antioxidants, Visual Appeal"),
    ("Mustard", "Spicy, Metabolism Boost"),
    ("Fenugreek", "Bitter, Blood Sugar Support"),
    ("Flax", "Omega-3, Heart Health"),
    ("Arugula", "Peppery, Detox Support"),
    ("Kale", "Nutrient Dense, Hearty"),
    ("Cabbage", "Crunchy, Digestive Health"),
    ("Cauliflower", "Mild, Sulforaphane Rich"),
    ("Pok Choi", "Asian Flavor, Calcium Rich"),
    ("Basil", "Aromatic, Anti-inflammatory"),
    ("Onion", "Pungent, Immune Support"),
    ("Beetroot", "Sweet, Nitrates for Energy"),
    ("Spinach", "Iron Rich, Mild Taste"),
    ("Carrot", "Sweet, Beta-Carotene"),
    ("Broccoli", "Cruciferous, Detox"),
    ("Sweet Corn", "Sweet, Lutein for Eyes"),
    ("Amaranthus Red", "Colorful, Antioxidants"),
    ("Cilantro", "Fresh, Detox Support"),
    ("Roselle", "Tart, Vitamin C Rich"),
    ("Kohlrabi", "Mild, Vitamin K Rich"),
    ("Garlic", "Pungent, Antimicrobial"),
    ("Chia", "Omega-3, Complete Protein"),
    ("Celery", "Hydrating, Mineral Rich"),
    ("Lettuce", "Tender, Lutein Rich"),
    ("Chives", "Onion Flavor, Minerals"),
]

SPROUTS = [
    ("Mung Bean", "Protein, Digestive Enzymes"),
    ("Alfalfa", "Complete Amino Acids"),
    ("Broccoli", "Sulforaphane, Detox"),
    ("Fenugreek", "Blood Sugar Support"),
    ("Radish", "Peppery, Metabolism"),
    ("Wheat", "Complete Nutrition"),
    ("Chia", "Omega-3, Fiber"),
    ("Clover", "Hormone Balance"),
    ("Lentil", "Protein, Iron"),
    ("Sunflower", "Vitamin E, Minerals"),
    ("Mustard", "Spicy, Metabolism"),
]

EDIBLE_FLOWERS = [
    ("Nasturtium", "Peppery, Vitamin C"),
    ("Pansy", "Mild, Colorful"),
    ("Viola", "Sweet, Antioxidants"),
    ("Marigold", "Golden, Anti-inflammatory"),
    ("Calendula", "Healing, Skin Health"),
    ("Dianthus", "Spicy, Aromatic"),
    ("Cornflower", "Blue Beauty, Antioxidants"),
    ("Borage", "Cucumber Flavor, Cooling"),
    ("Lavender", "Floral, Calming"),
    ("Daisy", "Cheerful, Mild"),
    ("Chamomile", "Soothing, Sleep Support"),
    ("Hollyhock", "Showy, Antioxidants"),
    ("Impatiens", "Colorful, Delicate"),
    ("Begonia", "Tangy, Vitamin C"),
]

GROW_KITS = [
    {
        "id": "kit-starter",
        "name": "Starter Kit",
        "benefits": "Perfect for beginners",
        "price": 899,
        "unit": "1 kit",
        "featured": False,
        "details": [
            "Grow tray with drainage",
            "Premium cocopeat substrate",
            "Organic seed selection",
            "Growing guide and tips",
        ],
    },
    {
        "id": "kit-premium",
        "name": "Premium Kit",
        "benefits": "For serious growers",
        "price": 1799,
        "unit": "1 kit",
        "featured": True,
        "details": [
            "Multiple grow trays",
            "Bulk cocopeat and nutrients",
            "Complete seed variety pack",
            "Video tutorials and support",
        ],
    },
]


WORKSHOPS = [
    {
        "id": "workshop-beginner",
        "level": "Beginner",
        "name": "Grow at Home",
        "duration": "1 Day",
        "schedule": "10 AM – 6 PM",
        "tagline": "Start growing your own microgreens with confidence",
        "sort_order": 0,
        "topics": [
            "Seed sourcing and selection",
            "Growing conditions and setup",
            "Daily care: watering, light, climate",
            "Harvesting at peak nutrition",
            "Troubleshooting common issues",
        ],
    },
    {
        "id": "workshop-intermediate",
        "level": "Intermediate",
        "name": "Grow & Sell",
        "duration": "2 Days",
        "schedule": "10 AM – 6 PM",
        "tagline": "Scale up production and start selling what you grow",
        "featured": True,
        "sort_order": 1,
        "topics": [
            "Multi-variety cultivation at scale",
            "Growing condition optimization for yield",
            "Harvesting, food safety, and shelf life",
            "Pricing and packaging your produce",
            "Local selling channels and subscriptions",
        ],
    },
    {
        "id": "workshop-advanced",
        "level": "Advanced",
        "name": "Microgreens Business Blueprint",
        "duration": "3 Days",
        "schedule": "10 AM – 6 PM",
        "tagline": "Build a real microgreens business from the ground up",
        "sort_order": 2,
        "topics": [
            "Seed to harvest at commercial scale",
            "Scaling production and equipment planning",
            "Branding, packaging, and photography",
            "Wholesale and chef/restaurant partnerships",
            "Full business launch roadmap",
        ],
    },
]


def _slugify(name: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", name.lower())
    return slug.strip("-")


def seed_products(db: Session) -> None:
    already_seeded = db.scalar(select(models.Product.id).limit(1))
    if already_seeded:
        return

    products: list[models.Product] = []

    for category, items in (
        ("microgreen", MICROGREENS),
        ("sprout", SPROUTS),
        ("flower", EDIBLE_FLOWERS),
    ):
        pricing = PRICING[category]
        for name, benefits in items:
            products.append(
                models.Product(
                    id=f"{category}-{_slugify(name)}",
                    name=name,
                    category=category,
                    benefits=benefits,
                    price=pricing["price"],
                    unit=pricing["unit"],
                    stock_quantity=50,
                )
            )

    for kit in GROW_KITS:
        products.append(
            models.Product(
                id=kit["id"],
                name=kit["name"],
                category="kit",
                benefits=kit["benefits"],
                price=kit["price"],
                unit=kit["unit"],
                stock_quantity=20,
                is_featured=kit["featured"],
                details=json.dumps(kit["details"]),
            )
        )

    db.add_all(products)
    db.commit()
    print(f"[seed] Seeded {len(products)} products into the database")


def seed_workshops(db: Session) -> None:
    already_seeded = db.scalar(select(models.Workshop.id).limit(1))
    if already_seeded:
        return

    workshops = [
        models.Workshop(
            id=w["id"],
            level=w["level"],
            name=w["name"],
            duration=w["duration"],
            schedule=w["schedule"],
            tagline=w["tagline"],
            is_featured=w.get("featured", False),
            sort_order=w["sort_order"],
            topics=json.dumps(w["topics"]),
        )
        for w in WORKSHOPS
    ]

    db.add_all(workshops)
    db.commit()
    print(f"[seed] Seeded {len(workshops)} workshops into the database")


def seed_business_profile(db: Session) -> None:
    if db.get(models.BusinessProfile, 1):
        return

    db.add(
        models.BusinessProfile(
            id=1,
            company_name="Arka Greens",
            address="Bangalore, Karnataka, India",
            phone="+91 81974 69989",
            email="arkagreens99@gmail.com",
        )
    )
    db.commit()
    print(
        "[seed] Seeded a default business profile -- fill in GSTIN and bank "
        "details from Admin > Settings before using invoices/quotations for real."
    )
