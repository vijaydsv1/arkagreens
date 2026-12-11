from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    email: Mapped[str] = mapped_column(String(320), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(200))
    name: Mapped[str] = mapped_column(String(200))
    # "customer" or "admin" -- there is no signup path that can create an
    # admin; the single admin row is seeded from env vars on startup.
    role: Mapped[str] = mapped_column(String(20), default="customer")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class Product(Base):
    __tablename__ = "products"

    id: Mapped[str] = mapped_column(String(150), primary_key=True)
    name: Mapped[str] = mapped_column(String(200))
    # "microgreen" | "sprout" | "flower" | "kit"
    category: Mapped[str] = mapped_column(String(20))
    benefits: Mapped[str] = mapped_column(String(300), default="")
    price: Mapped[float] = mapped_column(Float)
    unit: Mapped[str] = mapped_column(String(100))
    stock_quantity: Mapped[int] = mapped_column(Integer, default=0)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False)
    image_url: Mapped[str | None] = mapped_column(String(500), nullable=True, default=None)
    # JSON-encoded list of bullet strings -- used by grow kits, unused (null)
    # for produce items whose detail page pulls from the static category guide.
    details: Mapped[str | None] = mapped_column(Text, nullable=True, default=None)

    # Per-product growing-guide overrides -- all nullable. When null, the
    # product detail page falls back to the shared category guide in
    # src/data/products.ts (categoryGuides), same as before these existed.
    # Set any of these to give one specific variety its own copy instead of
    # the category default.
    guide_description: Mapped[str | None] = mapped_column(Text, nullable=True, default=None)
    guide_harvest_window: Mapped[str | None] = mapped_column(String(200), nullable=True, default=None)
    guide_shelf_life: Mapped[str | None] = mapped_column(String(200), nullable=True, default=None)
    # JSON-encoded list of {title, description} steps.
    guide_how_to_grow: Mapped[str | None] = mapped_column(Text, nullable=True, default=None)
    guide_storage_seeds: Mapped[str | None] = mapped_column(Text, nullable=True, default=None)
    guide_storage_harvested: Mapped[str | None] = mapped_column(Text, nullable=True, default=None)
    # JSON-encoded list of bullet strings.
    guide_how_to_use: Mapped[str | None] = mapped_column(Text, nullable=True, default=None)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow)


class Workshop(Base):
    __tablename__ = "workshops"

    id: Mapped[str] = mapped_column(String(150), primary_key=True)
    level: Mapped[str] = mapped_column(String(50))
    name: Mapped[str] = mapped_column(String(200))
    duration: Mapped[str] = mapped_column(String(100))
    schedule: Mapped[str] = mapped_column(String(100))
    tagline: Mapped[str] = mapped_column(String(300), default="")
    # None = "To Be Announced" on the public page, same convention as
    # workshops not having a confirmed rate yet.
    price: Mapped[float | None] = mapped_column(Float, nullable=True, default=None)
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    sort_order: Mapped[int] = mapped_column(Integer, default=0)
    # JSON-encoded list of topic bullet strings.
    topics: Mapped[str] = mapped_column(Text, default="[]")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow)


class BusinessProfile(Base):
    """Singleton row (id=1) holding the company details printed on every
    generated invoice/quotation -- edited from Admin > Settings instead of
    being hardcoded into the PDF generator."""

    __tablename__ = "business_profile"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    company_name: Mapped[str] = mapped_column(String(200), default="Arka Greens")
    address: Mapped[str] = mapped_column(Text, default="")
    gstin: Mapped[str] = mapped_column(String(20), default="")
    phone: Mapped[str] = mapped_column(String(30), default="")
    email: Mapped[str] = mapped_column(String(320), default="")
    bank_name: Mapped[str] = mapped_column(String(200), default="")
    bank_account_number: Mapped[str] = mapped_column(String(50), default="")
    bank_ifsc: Mapped[str] = mapped_column(String(20), default="")
    # Default Terms & Conditions text printed on every invoice/quotation.
    terms: Mapped[str] = mapped_column(Text, default="")
    # Signature image used on every generated invoice/quotation above
    # "Authorized Signatory" -- uploaded once from Admin > Settings instead
    # of per-document. Null until an admin uploads one.
    signature_url: Mapped[str | None] = mapped_column(String(500), nullable=True, default=None)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow)


class Quotation(Base):
    __tablename__ = "quotations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    customer_name: Mapped[str] = mapped_column(String(200))
    company_name: Mapped[str] = mapped_column(String(200), default="")
    phone: Mapped[str] = mapped_column(String(30), default="")
    email: Mapped[str] = mapped_column(String(320), default="")
    address: Mapped[str] = mapped_column(Text, default="")
    customer_gstin: Mapped[str] = mapped_column(String(20), default="")
    # Optional event/activity details -- for corporate workshop & bulk
    # bookings (the common B2B case), printed as a second info column next
    # to the customer details on the generated PDF.
    activity_name: Mapped[str] = mapped_column(String(200), default="")
    activity_participants: Mapped[str] = mapped_column(String(100), default="")
    activity_date: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True, default=None)
    activity_timing: Mapped[str] = mapped_column(String(100), default="")
    valid_until: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    tax_rate: Mapped[float] = mapped_column(Float, default=0)
    # Manual +/- adjustment to make the total match an agreed round figure.
    rounding_adjustment: Mapped[float] = mapped_column(Float, default=0)
    notes: Mapped[str] = mapped_column(Text, default="")
    # Per-document Terms & Conditions override. Empty means "use the
    # business-wide default" (BusinessProfile.terms, set in Admin >
    # Settings) -- same fallback convention as the product growing guides.
    terms: Mapped[str] = mapped_column(Text, default="")
    # "What's included" section printed under the totals, e.g. the contents of
    # a grow kit -- one line per bullet -- and who prepared the document.
    inclusions_title: Mapped[str] = mapped_column(String(200), default="")
    inclusions: Mapped[str] = mapped_column(Text, default="")
    prepared_by: Mapped[str] = mapped_column(String(200), default="")
    prepared_by_title: Mapped[str] = mapped_column(String(200), default="")
    # "draft" | "sent" | "accepted" | "rejected"
    status: Mapped[str] = mapped_column(String(20), default="draft")
    subtotal: Mapped[float] = mapped_column(Float, default=0)
    tax_amount: Mapped[float] = mapped_column(Float, default=0)
    total: Mapped[float] = mapped_column(Float, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow)

    items: Mapped[list["QuotationItem"]] = relationship(
        back_populates="quotation", cascade="all, delete-orphan"
    )


class QuotationItem(Base):
    __tablename__ = "quotation_items"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    quotation_id: Mapped[int] = mapped_column(ForeignKey("quotations.id"))
    name: Mapped[str] = mapped_column(String(200))
    description: Mapped[str] = mapped_column(Text, default="")
    unit: Mapped[str] = mapped_column(String(100), default="")
    unit_price: Mapped[float] = mapped_column(Float)
    quantity: Mapped[int] = mapped_column(Integer)
    # GST is often charged on goods (e.g. kits) but not services (e.g. a
    # session fee) within the same quotation -- per-item instead of a
    # single order-wide taxable/exempt flag.
    taxable: Mapped[bool] = mapped_column(Boolean, default=True)

    quotation: Mapped[Quotation] = relationship(back_populates="items")


class Invoice(Base):
    """A sales invoice raised by the admin -- for workshops, bulk or
    corporate orders, services or any custom sale (shop orders have their own
    invoice view under Orders). Tracks payment so the business can see what
    has been received and what is still outstanding."""

    __tablename__ = "invoices"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    # e.g. AG/INV/2026-27/0001 -- sequential per financial year.
    invoice_number: Mapped[str] = mapped_column(String(40), unique=True, index=True)
    # "workshop" | "products" | "service" | "other"
    category: Mapped[str] = mapped_column(String(20), default="other")
    customer_name: Mapped[str] = mapped_column(String(200))
    company_name: Mapped[str] = mapped_column(String(200), default="")
    phone: Mapped[str] = mapped_column(String(30), default="")
    email: Mapped[str] = mapped_column(String(320), default="")
    address: Mapped[str] = mapped_column(Text, default="")
    customer_gstin: Mapped[str] = mapped_column(String(20), default="")
    activity_name: Mapped[str] = mapped_column(String(200), default="")
    activity_participants: Mapped[str] = mapped_column(String(100), default="")
    activity_date: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True, default=None)
    activity_timing: Mapped[str] = mapped_column(String(100), default="")
    invoice_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    due_date: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    tax_rate: Mapped[float] = mapped_column(Float, default=0)
    rounding_adjustment: Mapped[float] = mapped_column(Float, default=0)
    notes: Mapped[str] = mapped_column(Text, default="")
    terms: Mapped[str] = mapped_column(Text, default="")
    # "What's included" section printed under the totals, e.g. the contents of
    # a grow kit -- one line per bullet -- and who prepared the document.
    inclusions_title: Mapped[str] = mapped_column(String(200), default="")
    inclusions: Mapped[str] = mapped_column(Text, default="")
    prepared_by: Mapped[str] = mapped_column(String(200), default="")
    prepared_by_title: Mapped[str] = mapped_column(String(200), default="")
    # "draft" | "sent" | "partially_paid" | "paid" | "cancelled"
    status: Mapped[str] = mapped_column(String(20), default="draft")
    amount_paid: Mapped[float] = mapped_column(Float, default=0)
    payment_method: Mapped[str] = mapped_column(String(40), default="")
    quotation_id: Mapped[int | None] = mapped_column(Integer, nullable=True, default=None)
    subtotal: Mapped[float] = mapped_column(Float, default=0)
    tax_amount: Mapped[float] = mapped_column(Float, default=0)
    total: Mapped[float] = mapped_column(Float, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow)

    items: Mapped[list["InvoiceItem"]] = relationship(
        back_populates="invoice", cascade="all, delete-orphan"
    )


class InvoiceItem(Base):
    __tablename__ = "invoice_items"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    invoice_id: Mapped[int] = mapped_column(ForeignKey("invoices.id"))
    name: Mapped[str] = mapped_column(String(200))
    description: Mapped[str] = mapped_column(Text, default="")
    unit: Mapped[str] = mapped_column(String(100), default="")
    unit_price: Mapped[float] = mapped_column(Float)
    quantity: Mapped[int] = mapped_column(Integer)
    taxable: Mapped[bool] = mapped_column(Boolean, default=True)

    invoice: Mapped[Invoice] = relationship(back_populates="items")


class ContactMessage(Base):
    __tablename__ = "contact_messages"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(200))
    email: Mapped[str] = mapped_column(String(320))
    subject: Mapped[str] = mapped_column(String(300), default="")
    message: Mapped[str] = mapped_column(Text)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class SiteImage(Base):
    """A photo the admin has uploaded for a named slot on the public site
    (hero, category cards, ...). Slots without a row fall back to the
    images bundled with the frontend."""

    __tablename__ = "site_images"

    key: Mapped[str] = mapped_column(String(60), primary_key=True)
    url: Mapped[str] = mapped_column(String(500))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow)


class NewsletterSubscriber(Base):
    __tablename__ = "newsletter_subscribers"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    email: Mapped[str] = mapped_column(String(320), unique=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class Order(Base):
    __tablename__ = "orders"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True, default=None)
    customer_name: Mapped[str] = mapped_column(String(200))
    phone: Mapped[str] = mapped_column(String(30))
    email: Mapped[str] = mapped_column(String(320))
    address: Mapped[str] = mapped_column(Text)
    notes: Mapped[str] = mapped_column(Text, default="")
    total: Mapped[float] = mapped_column(Float)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    # "cod_inquiry" (existing no-payment flow) or "razorpay"
    payment_method: Mapped[str] = mapped_column(String(20), default="cod_inquiry")
    # "not_applicable" (cod_inquiry) | "pending" | "paid" | "failed"
    payment_status: Mapped[str] = mapped_column(String(20), default="not_applicable")
    razorpay_order_id: Mapped[str | None] = mapped_column(String(100), nullable=True, default=None)
    razorpay_payment_id: Mapped[str | None] = mapped_column(String(100), nullable=True, default=None)
    # Admin-facing handling status, separate from payment_status.
    # "new" | "contacted" | "fulfilled" | "cancelled"
    fulfillment_status: Mapped[str] = mapped_column(String(20), default="new")

    items: Mapped[list["OrderItem"]] = relationship(
        back_populates="order", cascade="all, delete-orphan"
    )


class OrderItem(Base):
    __tablename__ = "order_items"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    order_id: Mapped[int] = mapped_column(ForeignKey("orders.id"))
    name: Mapped[str] = mapped_column(String(200))
    unit: Mapped[str] = mapped_column(String(100))
    unit_price: Mapped[float] = mapped_column(Float)
    quantity: Mapped[int] = mapped_column(Integer)

    order: Mapped[Order] = relationship(back_populates="items")
