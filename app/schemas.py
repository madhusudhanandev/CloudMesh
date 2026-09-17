from pydantic import BaseModel, EmailStr, Field


# ---------- Auth ----------

class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str = Field(min_length=6)


class UserOut(BaseModel):
    id: int
    username: str
    email: EmailStr

    class Config:
        from_attributes = True


class LoginRequest(BaseModel):
    username: str
    password: str


class LoginResponse(BaseModel):
    message: str
    otp_token: str


class OTPVerifyRequest(BaseModel):
    otp_token: str
    otp_code: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


# ---------- Inventory ----------

class InventoryItemBase(BaseModel):
    name: str
    category: str
    price: float = Field(gt=0)
    quantity: int = Field(ge=0)


class InventoryItemCreate(InventoryItemBase):
    pass


class InventoryItemUpdate(InventoryItemBase):
    pass


class InventoryItemOut(InventoryItemBase):
    id: int

    class Config:
        from_attributes = True
