from pydantic import BaseModel, ConfigDict, Field, EmailStr
from datetime import datetime
from typing import List, Optional

# --- Doctor Availability Schemas ---
class DoctorAvailabilityBase(BaseModel):
    day_of_week: str = Field(..., max_length=20, description="Day of the week (e.g., Monday)")
    start_time: str = Field(..., max_length=10, pattern=r"^\d{2}:\d{2}$", description="Start time format HH:MM")
    end_time: str = Field(..., max_length=10, pattern=r"^\d{2}:\d{2}$", description="End time format HH:MM")
    is_available: bool = Field(True, description="Whether available for appointments")

class DoctorAvailabilityCreate(DoctorAvailabilityBase):
    pass

class DoctorAvailabilityUpdate(BaseModel):
    day_of_week: Optional[str] = Field(None, max_length=20)
    start_time: Optional[str] = Field(None, max_length=10, pattern=r"^\d{2}:\d{2}$")
    end_time: Optional[str] = Field(None, max_length=10, pattern=r"^\d{2}:\d{2}$")
    is_available: Optional[bool] = None

class DoctorAvailabilityOut(DoctorAvailabilityBase):
    id: int
    doctor_id: int

    model_config = ConfigDict(from_attributes=True)


# --- Appointment Schemas ---
class AppointmentBase(BaseModel):
    patient_id: Optional[int] = Field(None, description="Patient database ID (if registered)")
    patient_name: Optional[str] = Field(None, max_length=150, description="Patient name if not registered or override")
    start_time: datetime = Field(..., description="Appointment start date and time")
    end_time: datetime = Field(..., description="Appointment end date and time")
    status: str = Field("Scheduled", max_length=50, description="Status: Scheduled, Completed, Cancelled, No-Show")
    reason: Optional[str] = Field(None, max_length=255, description="Medical reason for the appointment")
    notes: Optional[str] = Field(None, description="Ad-hoc consultation notes")

class AppointmentCreate(AppointmentBase):
    doctor_id: int = Field(..., description="Assigned doctor ID")

class AppointmentUpdate(BaseModel):
    patient_id: Optional[int] = None
    patient_name: Optional[str] = Field(None, max_length=150)
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    status: Optional[str] = Field(None, max_length=50)
    reason: Optional[str] = Field(None, max_length=255)
    notes: Optional[str] = None

class AppointmentOut(AppointmentBase):
    id: int
    doctor_id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# --- Doctor Profile Schemas ---
class DoctorBase(BaseModel):
    name: str = Field(..., max_length=150, description="Doctor full name")
    email: EmailStr = Field(..., description="Credentials and contact email")
    phone: Optional[str] = Field(None, max_length=30, description="Contact phone mapping")
    specialization: str = Field(..., max_length=150, description="Main medical discipline (e.g. Cardiology, Neurology)")
    license_number: str = Field(..., max_length=50, description="Clinical license serial identifier")
    department: Optional[str] = Field(None, max_length=100, description="Main hospital department classification")
    bio: Optional[str] = Field(None, description="Doctor biography and credentials details")
    is_active: bool = Field(True, description="Active status parameter")

class DoctorCreate(DoctorBase):
    user_id: Optional[int] = Field(None, description="Coupled User identity (if any)")

class DoctorUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=150)
    email: Optional[EmailStr] = None
    phone: Optional[str] = Field(None, max_length=30)
    specialization: Optional[str] = Field(None, max_length=150)
    license_number: Optional[str] = Field(None, max_length=50)
    department: Optional[str] = Field(None, max_length=100)
    bio: Optional[str] = None
    is_active: Optional[bool] = None
    user_id: Optional[int] = None

class DoctorOut(DoctorBase):
    id: int
    user_id: Optional[int] = None
    created_at: datetime
    availabilities: List[DoctorAvailabilityOut] = []
    appointments: List[AppointmentOut] = []

    model_config = ConfigDict(from_attributes=True)

class DoctorSimpleOut(DoctorBase):
    id: int
    user_id: Optional[int] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class DoctorPaginatedResponse(BaseModel):
    items: List[DoctorSimpleOut]
    total: int
    skip: int
    limit: int
