from datetime import datetime

from pydantic import BaseModel, EmailStr, Field


class UserSignup(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    email: EmailStr
    password: str = Field(min_length=8, max_length=200)


class UserLogin(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=200)


class UserRead(BaseModel):
    id: int
    name: str
    email: str
    role: str

    model_config = {"from_attributes": True}


class HowToGrowStep(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str = Field(min_length=1, max_length=1000)


class ProductCreate(BaseModel):
    id: str = Field(min_length=1, max_length=150)
    name: str = Field(min_length=1, max_length=200)
    category: str = Field(pattern="^(microgreen|sprout|flower|kit)$")
    benefits: str = Field(default="", max_length=300)
    price: float = Field(gt=0)
    unit: str = Field(min_length=1, max_length=100)
    stock_quantity: int = Field(default=0, ge=0)
    is_active: bool = True
    is_featured: bool = False
    details: list[str] | None = None
    # Optional per-product growing-guide override -- null means "use the
    # shared category guide" (unchanged default behavior).
    guide_description: str | None = Field(default=None, max_length=2000)
    guide_harvest_window: str | None = Field(default=None, max_length=200)
    guide_shelf_life: str | None = Field(default=None, max_length=200)
    guide_how_to_grow: list[HowToGrowStep] | None = None
    guide_storage_seeds: str | None = Field(default=None, max_length=1000)
    guide_storage_harvested: str | None = Field(default=None, max_length=1000)
    guide_how_to_use: list[str] | None = None


class ProductUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    category: str | None = Field(default=None, pattern="^(microgreen|sprout|flower|kit)$")
    benefits: str | None = Field(default=None, max_length=300)
    price: float | None = Field(default=None, gt=0)
    unit: str | None = Field(default=None, min_length=1, max_length=100)
    stock_quantity: int | None = Field(default=None, ge=0)
    is_active: bool | None = None
    is_featured: bool | None = None
    details: list[str] | None = None
    guide_description: str | None = Field(default=None, max_length=2000)
    guide_harvest_window: str | None = Field(default=None, max_length=200)
    guide_shelf_life: str | None = Field(default=None, max_length=200)
    guide_how_to_grow: list[HowToGrowStep] | None = None
    guide_storage_seeds: str | None = Field(default=None, max_length=1000)
    guide_storage_harvested: str | None = Field(default=None, max_length=1000)
    guide_how_to_use: list[str] | None = None


class ProductRead(BaseModel):
    id: str
    name: str
    category: str
    benefits: str
    price: float
    unit: str
    stock_quantity: int
    is_active: bool
    is_featured: bool
    image_url: str | None
    details: list[str] | None
    guide_description: str | None
    guide_harvest_window: str | None
    guide_shelf_life: str | None
    guide_how_to_grow: list[HowToGrowStep] | None
    guide_storage_seeds: str | None
    guide_storage_harvested: str | None
    guide_how_to_use: list[str] | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class WorkshopCreate(BaseModel):
    id: str = Field(min_length=1, max_length=150)
    level: str = Field(min_length=1, max_length=50)
    name: str = Field(min_length=1, max_length=200)
    duration: str = Field(min_length=1, max_length=100)
    schedule: str = Field(min_length=1, max_length=100)
    tagline: str = Field(default="", max_length=300)
    price: float | None = Field(default=None, gt=0)
    is_featured: bool = False
    is_active: bool = True
    sort_order: int = 0
    topics: list[str] = Field(default_factory=list)


class WorkshopUpdate(BaseModel):
    level: str | None = Field(default=None, min_length=1, max_length=50)
    name: str | None = Field(default=None, min_length=1, max_length=200)
    duration: str | None = Field(default=None, min_length=1, max_length=100)
    schedule: str | None = Field(default=None, min_length=1, max_length=100)
    tagline: str | None = Field(default=None, max_length=300)
    price: float | None = Field(default=None, gt=0)
    is_featured: bool | None = None
    is_active: bool | None = None
    sort_order: int | None = None
    topics: list[str] | None = None


class WorkshopRead(BaseModel):
    id: str
    level: str
    name: str
    duration: str
    schedule: str
    tagline: str
    price: float | None
    is_featured: bool
    is_active: bool
    sort_order: int
    topics: list[str]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class BusinessProfileUpdate(BaseModel):
    company_name: str = Field(min_length=1, max_length=200)
    address: str = Field(default="", max_length=2000)
    gstin: str = Field(default="", max_length=20)
    phone: str = Field(default="", max_length=30)
    email: str = Field(default="", max_length=320)
    bank_name: str = Field(default="", max_length=200)
    bank_account_number: str = Field(default="", max_length=50)
    bank_ifsc: str = Field(default="", max_length=20)
    terms: str = Field(default="", max_length=4000)


class BusinessProfileRead(BaseModel):
    company_name: str
    address: str
    gstin: str
    phone: str
    email: str
    bank_name: str
    bank_account_number: str
    bank_ifsc: str
    terms: str
    signature_url: str | None
    updated_at: datetime

    model_config = {"from_attributes": True}


class QuotationItemCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    description: str = Field(default="", max_length=1000)
    unit: str = Field(default="", max_length=100)
    unit_price: float = Field(gt=0)
    quantity: int = Field(gt=0, le=999)
    taxable: bool = True


class QuotationCreate(BaseModel):
    customer_name: str = Field(min_length=1, max_length=200)
    company_name: str = Field(default="", max_length=200)
    phone: str = Field(default="", max_length=30)
    email: str = Field(default="", max_length=320)
    address: str = Field(default="", max_length=2000)
    customer_gstin: str = Field(default="", max_length=20)
    activity_name: str = Field(default="", max_length=200)
    activity_participants: str = Field(default="", max_length=100)
    activity_date: datetime | None = None
    activity_timing: str = Field(default="", max_length=100)
    valid_until: datetime
    tax_rate: float = Field(default=0, ge=0, le=100)
    rounding_adjustment: float = Field(default=0, ge=-1000, le=1000)
    notes: str = Field(default="", max_length=2000)
    terms: str = Field(default="", max_length=4000)
    inclusions_title: str = Field(default="", max_length=200)
    inclusions: str = Field(default="", max_length=3000)
    prepared_by: str = Field(default="", max_length=200)
    prepared_by_title: str = Field(default="", max_length=200)
    items: list[QuotationItemCreate] = Field(min_length=1)


class QuotationUpdate(BaseModel):
    customer_name: str | None = Field(default=None, min_length=1, max_length=200)
    company_name: str | None = Field(default=None, max_length=200)
    phone: str | None = Field(default=None, max_length=30)
    email: str | None = Field(default=None, max_length=320)
    address: str | None = Field(default=None, max_length=2000)
    customer_gstin: str | None = Field(default=None, max_length=20)
    activity_name: str | None = Field(default=None, max_length=200)
    activity_participants: str | None = Field(default=None, max_length=100)
    activity_date: datetime | None = None
    activity_timing: str | None = Field(default=None, max_length=100)
    valid_until: datetime | None = None
    tax_rate: float | None = Field(default=None, ge=0, le=100)
    rounding_adjustment: float | None = Field(default=None, ge=-1000, le=1000)
    notes: str | None = Field(default=None, max_length=2000)
    terms: str | None = Field(default=None, max_length=4000)
    inclusions_title: str | None = Field(default=None, max_length=200)
    inclusions: str | None = Field(default=None, max_length=3000)
    prepared_by: str | None = Field(default=None, max_length=200)
    prepared_by_title: str | None = Field(default=None, max_length=200)
    status: str | None = Field(default=None, pattern="^(draft|sent|accepted|rejected)$")
    items: list[QuotationItemCreate] | None = None


class QuotationItemRead(BaseModel):
    name: str
    description: str
    unit: str
    unit_price: float
    quantity: int
    taxable: bool

    model_config = {"from_attributes": True}


class QuotationRead(BaseModel):
    id: int
    customer_name: str
    company_name: str
    phone: str
    email: str
    address: str
    customer_gstin: str
    activity_name: str
    activity_participants: str
    activity_date: datetime | None
    activity_timing: str
    valid_until: datetime
    tax_rate: float
    rounding_adjustment: float
    notes: str
    terms: str
    inclusions_title: str
    inclusions: str
    prepared_by: str
    prepared_by_title: str
    status: str
    subtotal: float
    tax_amount: float
    total: float
    created_at: datetime
    updated_at: datetime
    items: list[QuotationItemRead]

    model_config = {"from_attributes": True}


class InvoiceCreate(BaseModel):
    category: str = Field(default="other", pattern="^(workshop|products|service|other)$")
    customer_name: str = Field(min_length=1, max_length=200)
    company_name: str = Field(default="", max_length=200)
    phone: str = Field(default="", max_length=30)
    email: str = Field(default="", max_length=320)
    address: str = Field(default="", max_length=2000)
    customer_gstin: str = Field(default="", max_length=20)
    activity_name: str = Field(default="", max_length=200)
    activity_participants: str = Field(default="", max_length=100)
    activity_date: datetime | None = None
    activity_timing: str = Field(default="", max_length=100)
    invoice_date: datetime | None = None
    due_date: datetime
    tax_rate: float = Field(default=0, ge=0, le=100)
    rounding_adjustment: float = Field(default=0, ge=-1000, le=1000)
    notes: str = Field(default="", max_length=2000)
    terms: str = Field(default="", max_length=4000)
    inclusions_title: str = Field(default="", max_length=200)
    inclusions: str = Field(default="", max_length=3000)
    prepared_by: str = Field(default="", max_length=200)
    prepared_by_title: str = Field(default="", max_length=200)
    status: str = Field(default="draft", pattern="^(draft|sent|partially_paid|paid|cancelled)$")
    amount_paid: float = Field(default=0, ge=0)
    payment_method: str = Field(default="", max_length=40)
    items: list[QuotationItemCreate] = Field(min_length=1)


class InvoiceUpdate(BaseModel):
    category: str | None = Field(default=None, pattern="^(workshop|products|service|other)$")
    customer_name: str | None = Field(default=None, min_length=1, max_length=200)
    company_name: str | None = Field(default=None, max_length=200)
    phone: str | None = Field(default=None, max_length=30)
    email: str | None = Field(default=None, max_length=320)
    address: str | None = Field(default=None, max_length=2000)
    customer_gstin: str | None = Field(default=None, max_length=20)
    activity_name: str | None = Field(default=None, max_length=200)
    activity_participants: str | None = Field(default=None, max_length=100)
    activity_date: datetime | None = None
    activity_timing: str | None = Field(default=None, max_length=100)
    invoice_date: datetime | None = None
    due_date: datetime | None = None
    tax_rate: float | None = Field(default=None, ge=0, le=100)
    rounding_adjustment: float | None = Field(default=None, ge=-1000, le=1000)
    notes: str | None = Field(default=None, max_length=2000)
    terms: str | None = Field(default=None, max_length=4000)
    inclusions_title: str | None = Field(default=None, max_length=200)
    inclusions: str | None = Field(default=None, max_length=3000)
    prepared_by: str | None = Field(default=None, max_length=200)
    prepared_by_title: str | None = Field(default=None, max_length=200)
    status: str | None = Field(default=None, pattern="^(draft|sent|partially_paid|paid|cancelled)$")
    amount_paid: float | None = Field(default=None, ge=0)
    payment_method: str | None = Field(default=None, max_length=40)
    items: list[QuotationItemCreate] | None = None


class InvoiceRead(BaseModel):
    id: int
    invoice_number: str
    category: str
    customer_name: str
    company_name: str
    phone: str
    email: str
    address: str
    customer_gstin: str
    activity_name: str
    activity_participants: str
    activity_date: datetime | None
    activity_timing: str
    invoice_date: datetime
    due_date: datetime
    tax_rate: float
    rounding_adjustment: float
    notes: str
    terms: str
    inclusions_title: str
    inclusions: str
    prepared_by: str
    prepared_by_title: str
    status: str
    amount_paid: float
    payment_method: str
    quotation_id: int | None
    subtotal: float
    tax_amount: float
    total: float
    created_at: datetime
    updated_at: datetime
    items: list[QuotationItemRead]

    model_config = {"from_attributes": True}


class ContactCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    email: EmailStr
    subject: str = Field(default="", max_length=300)
    message: str = Field(min_length=1, max_length=5000)


class ContactRead(BaseModel):
    id: int
    created_at: datetime

    model_config = {"from_attributes": True}


class MessageRead(BaseModel):
    id: int
    name: str
    email: str
    subject: str
    message: str
    is_read: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class MessageUpdate(BaseModel):
    is_read: bool


class CustomerRead(BaseModel):
    id: int
    name: str
    email: str
    created_at: datetime
    order_count: int
    total_spent: float


class StockUpdate(BaseModel):
    stock_quantity: int = Field(ge=0, le=1_000_000)


class NewsletterCreate(BaseModel):
    email: EmailStr


class NewsletterRead(BaseModel):
    id: int
    email: str
    created_at: datetime

    model_config = {"from_attributes": True}


class OrderItemCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    unit: str = Field(min_length=1, max_length=100)
    unit_price: float = Field(gt=0)
    quantity: int = Field(gt=0, le=999)


class OrderCreate(BaseModel):
    customer_name: str = Field(min_length=1, max_length=200)
    phone: str = Field(min_length=6, max_length=30)
    email: EmailStr
    address: str = Field(min_length=1, max_length=2000)
    notes: str = Field(default="", max_length=2000)
    items: list[OrderItemCreate] = Field(min_length=1)


class OrderRead(BaseModel):
    id: int
    total: float
    created_at: datetime

    model_config = {"from_attributes": True}


class PaymentOrderCreate(BaseModel):
    customer_name: str = Field(min_length=1, max_length=200)
    phone: str = Field(min_length=6, max_length=30)
    email: EmailStr
    address: str = Field(min_length=1, max_length=2000)
    notes: str = Field(default="", max_length=2000)
    items: list[OrderItemCreate] = Field(min_length=1)


class PaymentOrderResponse(BaseModel):
    db_order_id: int
    razorpay_order_id: str
    amount: int
    currency: str
    key_id: str


class PaymentVerify(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str


class PaymentVerifyResponse(BaseModel):
    db_order_id: int
    payment_status: str


class OrderItemRead(BaseModel):
    name: str
    unit: str
    unit_price: float
    quantity: int

    model_config = {"from_attributes": True}


class OrderDetailRead(BaseModel):
    id: int
    customer_name: str
    phone: str
    email: str
    address: str
    notes: str
    total: float
    created_at: datetime
    payment_method: str
    payment_status: str
    fulfillment_status: str
    items: list[OrderItemRead]

    model_config = {"from_attributes": True}


class OrderStatusUpdate(BaseModel):
    fulfillment_status: str = Field(pattern="^(new|contacted|fulfilled|cancelled)$")


class ChangePasswordPayload(BaseModel):
    current_password: str = Field(min_length=1, max_length=200)
    new_password: str = Field(min_length=8, max_length=200)


class ProfileUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=200)


class AdminStats(BaseModel):
    total_orders: int
    new_orders: int
    total_products: int
    low_stock_products: int
    unread_messages: int = 0
    subscribers: int = 0
    customers: int = 0
