from pydantic import BaseModel, EmailStr, Field
from typing import List, Optional
from datetime import datetime

class PermissionBase(BaseModel):
    name: str = Field(..., description="Unique permission name identifier")
    description: Optional[str] = None
    module: str = Field(..., description="Target functional dashboard module")

class PermissionOut(PermissionBase):
    id: int

    class Config:
        from_attributes = True

class RoleBase(BaseModel):
    name: str = Field(..., description="Unique role identifier, e.g. DOCTOR, NURSE")
    description: Optional[str] = None

class RoleOut(RoleBase):
    id: int
    permissions: List[PermissionOut] = []

    class Config:
        from_attributes = True

class UserBase(BaseModel):
    email: EmailStr
    full_name: str
    department: Optional[str] = None
    is_active: bool = True

class UserCreate(UserBase):
    password: str = Field(..., min_length=8, description="Strong enterprise password credentials")

class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    full_name: Optional[str] = None
    department: Optional[str] = None
    is_active: Optional[bool] = None
    password: Optional[str] = None
    roles: Optional[List[str]] = None

class UserOut(UserBase):
    id: int
    created_at: datetime
    roles: List[RoleBase] = []

    class Config:
        from_attributes = True

class UserPaginatedResponse(BaseModel):
    items: List[UserOut]
    total: int
    skip: int
    limit: int

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class TokenRefreshRequest(BaseModel):
    refresh_token: str

class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: UserOut

class TokenPayload(BaseModel):
    sub: Optional[str] = None
    role: Optional[str] = None
    permissions: List[str] = []
    type: Optional[str] = None

class AuditLogCreate(BaseModel):
    user_id: Optional[int] = None
    action: str
    ip_address: Optional[str] = None
    status: str
    details: Optional[str] = None

class AuditLogOut(AuditLogCreate):
    id: int
    timestamp: datetime
    user_email: Optional[str] = None

    class Config:
        from_attributes = True
