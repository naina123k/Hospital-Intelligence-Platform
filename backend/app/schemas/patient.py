from pydantic import BaseModel, ConfigDict, Field
from datetime import datetime
from typing import List, Optional

# --- Medical History Schemas ---
class MedicalHistoryBase(BaseModel):
    condition: str = Field(..., max_length=150, description="Condition or diagnosis name")
    status: str = Field("Active", max_length=50, description="Status of condition, e.g., Active, Resolved")
    notes: Optional[str] = Field(None, description="Clinical notes or updates")

class MedicalHistoryCreate(MedicalHistoryBase):
    diagnosis_date: Optional[datetime] = Field(None, description="Date of original diagnosis")

class MedicalHistoryUpdate(BaseModel):
    condition: Optional[str] = Field(None, max_length=150)
    status: Optional[str] = Field(None, max_length=50)
    notes: Optional[str] = None
    diagnosis_date: Optional[datetime] = None

class MedicalHistoryOut(MedicalHistoryBase):
    id: int
    patient_id: int
    diagnosis_date: datetime

    model_config = ConfigDict(from_attributes=True)


# --- Vitals Schemas ---
class VitalsBase(BaseModel):
    blood_pressure: Optional[str] = Field(None, max_length=20, pattern=r"^\d{2,3}/\d{2,3}$", description="Systolic/Diastolic BP in mmHg, e.g., '120/80'")
    heart_rate: Optional[int] = Field(None, ge=0, le=300, description="Pulse rate in BPM")
    temperature: Optional[float] = Field(None, ge=15.0, le=50.0, description="Body temp in Celsius")
    respiratory_rate: Optional[int] = Field(None, ge=0, le=100, description="Breaths per minute")
    oxygen_saturation: Optional[int] = Field(None, ge=0, le=100, description="Oxygen Saturation % (SpO2)")

class VitalsCreate(VitalsBase):
    pass

class VitalsUpdate(BaseModel):
    blood_pressure: Optional[str] = Field(None, max_length=20, pattern=r"^\d{2,3}/\d{2,3}$")
    heart_rate: Optional[int] = Field(None, ge=0, le=300)
    temperature: Optional[float] = Field(None, ge=15.0, le=50.0)
    respiratory_rate: Optional[int] = Field(None, ge=0, le=100)
    oxygen_saturation: Optional[int] = Field(None, ge=0, le=100)

class VitalsOut(VitalsBase):
    id: int
    patient_id: int
    recorded_at: datetime
    recorded_by: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


# --- Emergency Contact Schemas ---
class EmergencyContactBase(BaseModel):
    name: str = Field(..., max_length=150, description="Emergency contact full name")
    relationship: str = Field(..., max_length=100, description="Relationship, e.g., Spouse, Parent")
    phone: str = Field(..., max_length=30, description="Contact phone number")
    email: Optional[str] = Field(None, max_length=150, description="Contact email address")

class EmergencyContactCreate(EmergencyContactBase):
    pass

class EmergencyContactUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=150)
    relationship: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=30)
    email: Optional[str] = Field(None, max_length=150)

class EmergencyContactOut(EmergencyContactBase):
    id: int
    patient_id: int

    model_config = ConfigDict(from_attributes=True)


# --- Document Schemas ---
class PatientDocumentBase(BaseModel):
    title: str = Field(..., max_length=150, description="Title of the uploaded document")

class PatientDocumentCreate(PatientDocumentBase):
    pass

class PatientDocumentOut(PatientDocumentBase):
    id: int
    patient_id: int
    file_name: str
    file_path: str
    file_type: Optional[str] = None
    uploaded_at: datetime
    uploaded_by: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


# --- Patient Profile Schemas ---
class PatientBase(BaseModel):
    name: str = Field(..., max_length=150, description="Patient full name")
    age: int = Field(..., ge=0, le=150, description="Patient age")
    gender: str = Field(..., max_length=20, description="Patient gender")
    blood_type: Optional[str] = Field(None, max_length=10, description="Patient blood type (e.g., A+, O-)")
    status: str = Field("Observation", max_length=50, description="Status: Stable, Observation, Critical, Discharged")
    room_number: Optional[str] = Field(None, max_length=50, description="Hospital room number")
    primary_doctor: Optional[str] = Field(None, max_length=150, description="Primary attending doctor name")
    severity_score: int = Field(50, ge=0, le=100, description="Aggregated patient severity rating (0-100)")
    readmission_risk: str = Field("Low", max_length=20, description="Readmission risk class: Low, Medium, High")

class PatientCreate(PatientBase):
    pass

class PatientUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=150)
    age: Optional[int] = Field(None, ge=0, le=150)
    gender: Optional[str] = Field(None, max_length=20)
    blood_type: Optional[str] = Field(None, max_length=10)
    status: Optional[str] = Field(None, max_length=50)
    room_number: Optional[str] = Field(None, max_length=50)
    primary_doctor: Optional[str] = Field(None, max_length=150)
    severity_score: Optional[int] = Field(None, ge=0, le=100)
    readmission_risk: Optional[str] = Field(None, max_length=20)

class PatientOut(PatientBase):
    id: int
    admission_date: datetime
    medical_histories: List[MedicalHistoryOut] = []
    vitals: List[VitalsOut] = []
    emergency_contacts: List[EmergencyContactOut] = []
    documents: List[PatientDocumentOut] = []

    model_config = ConfigDict(from_attributes=True)

class PatientSimpleOut(PatientBase):
    id: int
    admission_date: datetime

    model_config = ConfigDict(from_attributes=True)

class PatientPaginatedResponse(BaseModel):
    items: List[PatientSimpleOut]
    total: int
    skip: int
    limit: int
