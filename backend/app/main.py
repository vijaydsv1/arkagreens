import os

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

load_dotenv()

from app import auth  # noqa: E402
from app.database import Base, SessionLocal, engine  # noqa: E402
from app.routers import admin, contact, customers, newsletter, orders, payments, products  # noqa: E402
from app.routers import auth as auth_router  # noqa: E402
from app.seed_data import seed_products  # noqa: E402

Base.metadata.create_all(bind=engine)

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads")
os.makedirs(os.path.join(UPLOAD_DIR, "products"), exist_ok=True)

with SessionLocal() as db:
    auth.ensure_admin_seeded(db)
    seed_products(db)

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
app.include_router(customers.router)
app.include_router(admin.router)


@app.get("/api/health")
def health():
    return {"status": "ok"}
