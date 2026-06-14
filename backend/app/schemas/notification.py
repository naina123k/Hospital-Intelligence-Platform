from pydantic import BaseModel, ConfigDict, Field
from datetime import datetime
from typing import Optional, List

class NotificationBase(BaseModel):
    user_id: Optional[int] = Field(None, description="Coupled User ID to target")
    patient_id: Optional[int] = Field(None, description="Coupled Patient ID to target")
    title: str = Field(..., max_length=150, description="Short headline title")
    message: str = Field(..., description="Message body contents")
    is_read: bool = Field(False, description="Unread status flag")

class NotificationCreate(NotificationBase):
    pass

class NotificationUpdate(BaseModel):
    is_read: Optional[bool] = None

class NotificationOut(NotificationBase):
    id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class NotificationListResponse(BaseModel):
    items: List[NotificationOut]
    total: int
