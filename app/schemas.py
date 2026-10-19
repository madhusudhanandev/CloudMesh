from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field


Role = Literal["user", "admin"]


# ---------- Auth ----------

class UserCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    username: str
    email: EmailStr
    password: str = Field(min_length=6)


class UserOut(BaseModel):
    id: int
    username: str
    email: EmailStr
    role: Role

    model_config = ConfigDict(from_attributes=True)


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

    model_config = ConfigDict(from_attributes=True)


class AdminOperationsOut(BaseModel):
    status: Literal["authorized"]
    message: str
