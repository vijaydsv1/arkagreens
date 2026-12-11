import os

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

load_dotenv()

from app import auth  # noqa: E402
from app.database import Base, SessionLocal, engine, ensure_columns  # noqa: E402
from app.routers import (  # noqa: E402
    admin,
    business,
    contact,
    customers,
    newsletter,
    orders,
    payments,
    products,
    quotations,
    invoices,
    site,
    workshops,
)
from app.routers import auth as auth_router  # noqa: E402
from app.seed_data import seed_business_profile, seed_products, seed_workshops  # noqa: E402

Base.metadata.create_all(bind=engine)

# Model fields added after the `quotations`/`quotation_items` tables already
# existed -- create_all() only creates missing tables, not missing columns.
ensure_columns(
    "quotations",
    {
        "activity_name": "VARCHAR(200) DEFAULT ''",
        "activity_participants": "VARCHAR(100) DEFAULT ''",
        "activity_date": "DATETIME",
        "activity_timing": "VARCHAR(100) DEFAULT ''",
        "rounding_adjustment": "FLOAT DEFAULT 0",
    },
)
ensure_columns(
    "quotation_items", {"description": "TEXT DEFAULT ''", "taxable": "BOOLEAN DEFAULT 1"}
)
ensure_columns("quotations", {"terms": "TEXT DEFAULT ''"})
_INCLUSION_COLUMNS = {
    "inclusions_title": "VARCHAR(200) DEFAULT ''",
    "inclusions": "TEXT DEFAULT ''",
    "prepared_by": "VARCHAR(200) DEFAULT ''",
    "prepared_by_title": "VARCHAR(200) DEFAULT ''",
}
ensure_columns("quotations", _INCLUSION_COLUMNS)
ensure_columns("invoices", _INCLUSION_COLUMNS)
ensure_columns(
    "products",
    {
        "guide_description": "TEXT",
        "guide_harvest_window": "VARCHAR(200)",
        "guide_shelf_life": "VARCHAR(200)",
        "guide_how_to_grow": "TEXT",
        "guide_storage_seeds": "TEXT",
        "guide_storage_harvested": "TEXT",
        "guide_how_to_use": "TEXT",
    },
)
ensure_columns("contact_messages", {"is_read": "BOOLEAN DEFAULT 0"})
ensure_columns("business_profile", {"terms": "TEXT DEFAULT ''", "signature_url": "VARCHAR(500)"})

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads")
os.makedirs(os.path.join(UPLOAD_DIR, "products"), exist_ok=True)
os.makedirs(os.path.join(UPLOAD_DIR, "site"), exist_ok=True)
os.makedirs(os.path.join(UPLOAD_DIR, "signature"), exist_ok=True)

with SessionLocal() as db:
    auth.ensure_admin_seeded(db)
    seed_products(db)
    seed_workshops(db)
    seed_business_profile(db)

app = FastAPI(title="Arka Greens API")

origins = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

app.include_router(auth_router.router)
app.include_router(contact.router)
app.include_router(newsletter.router)
app.include_router(orders.router)
app.include_router(payments.router)
app.include_router(products.router)
app.include_router(workshops.router)
app.include_router(customers.router)
app.include_router(admin.router)
app.include_router(site.router)
app.include_router(business.router)
app.include_router(quotations.router)
app.include_router(invoices.router)


@app.get("/api/health")
def health():
    return {"status": "ok"}
