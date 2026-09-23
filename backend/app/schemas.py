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
    created_at: datetime
    updated_at: datetime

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


class AdminStats(BaseModel):
    total_orders: int
    new_orders: int
    total_products: int
    low_stock_products: int
