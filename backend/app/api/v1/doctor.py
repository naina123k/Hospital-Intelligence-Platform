from fastapi import APIRouter, Depends, HTTPException, status, Request, Query
from sqlalchemy.orm import Session
from typing import Optional, List
from datetime import datetime

from ...db.session import get_db
from ...schemas.doctor import (
    DoctorCreate, DoctorUpdate, DoctorOut, DoctorPaginatedResponse,
    DoctorAvailabilityCreate, DoctorAvailabilityUpdate, DoctorAvailabilityOut,
    AppointmentCreate, AppointmentUpdate, AppointmentOut
)
from ...services.doctor_service import DoctorService
from .auth import get_current_user_claims, get_current_active_user

router = APIRouter(prefix="/doctors", tags=["Clinician & Doctor Profile Management"])

# --- Doctor Profiles Core Endpoints ---
@router.get("", response_model=DoctorPaginatedResponse)
def list_doctors(
    search: Optional[str] = Query(None, description="Search term for doctor name, email, or phone"),
    specialization: Optional[str] = Query(None, description="Filter by specialized medical domain"),
    department: Optional[str] = Query(None, description="Filter by clinical hospital department"),
    is_active: Optional[bool] = Query(None, description="Filter active status"),
    skip: int = Query(0, ge=0, description="Offset for pagination"),
    limit: int = Query(20, ge=1, le=100, description="Page size limit"),
    db: Session = Depends(get_db),
    _ = Depends(get_current_active_user)
):
    """
    Query, search, filter and paginate clinic doctor profiles. Locked to authenticated personnel.
    """
    service = DoctorService(db)
    items, total = service.list_doctors(
        search=search,
        specialization_filter=specialization,
        department_filter=department,
        is_active_filter=is_active,
        skip=skip,
        limit=limit
    )
    return {
        "items": items,
        "total": total,
        "skip": skip,
        "limit": limit
    }

@router.get("/{doctor_id}", response_model=DoctorOut)
def read_doctor(
    doctor_id: int,
    db: Session = Depends(get_db),
    _ = Depends(get_current_active_user)
):
    """
    Fetch comprehensive clinical profile card for a specific doctor, including schedules and calendar slots.
    """
    service = DoctorService(db)
    return service.get_doctor(doctor_id)

@router.post("", response_model=DoctorOut, status_code=status.HTTP_201_CREATED)
def create_doctor(
    schema: DoctorCreate,
    request: Request,
    db: Session = Depends(get_db),
    claims: dict = Depends(get_current_user_claims),
    current_user_obj = Depends(get_current_active_user)
):
    """
    Register new doctor profile under secure HIPAA auditing trails.
    """
    service = DoctorService(db)
    client_ip = request.client.host if request.client else "127.0.0.1"
    acting_user_id = int(claims.get("sub")) if claims.get("sub") else current_user_obj.id
    return service.create_doctor(schema, request_ip=client_ip, acting_user_id=acting_user_id)

@router.put("/{doctor_id}", response_model=DoctorOut)
def update_doctor(
    doctor_id: int,
    schema: DoctorUpdate,
    request: Request,
    db: Session = Depends(get_db),
    claims: dict = Depends(get_current_user_claims),
    current_user_obj = Depends(get_current_active_user)
):
    """
    Modify parameters for an existing clinician profile.
    """
    service = DoctorService(db)
    client_ip = request.client.host if request.client else "127.0.0.1"
    acting_user_id = int(claims.get("sub")) if claims.get("sub") else current_user_obj.id
    return service.update_doctor(doctor_id, schema, request_ip=client_ip, acting_user_id=acting_user_id)

@router.delete("/{doctor_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_doctor(
    doctor_id: int,
    request: Request,
    db: Session = Depends(get_db),
    claims: dict = Depends(get_current_user_claims),
    current_user_obj = Depends(get_current_active_user)
):
    """
    Permanently purge physician profile from Aegis dataset. Action is fully audited.
    """
    service = DoctorService(db)
    client_ip = request.client.host if request.client else "127.0.0.1"
    acting_user_id = int(claims.get("sub")) if claims.get("sub") else current_user_obj.id
    service.delete_doctor(doctor_id, request_ip=client_ip, acting_user_id=acting_user_id)


# --- Weekly Availabilities Endpoints ---
@router.post("/{doctor_id}/availability", response_model=DoctorAvailabilityOut, status_code=status.HTTP_201_CREATED)
def add_availability(
    doctor_id: int,
    schema: DoctorAvailabilityCreate,
    request: Request,
    db: Session = Depends(get_db),
    claims: dict = Depends(get_current_user_claims),
    current_user_obj = Depends(get_current_active_user)
):
    """
    Append weekly availability window for appointments booking (e.g. Monday 09:00 - 17:00).
    """
    service = DoctorService(db)
    client_ip = request.client.host if request.client else "127.0.0.1"
    acting_user_id = int(claims.get("sub")) if claims.get("sub") else current_user_obj.id
    return service.add_availability(doctor_id, schema, request_ip=client_ip, acting_user_id=acting_user_id)

@router.put("/availability/{availability_id}", response_model=DoctorAvailabilityOut)
def update_availability(
    availability_id: int,
    schema: DoctorAvailabilityUpdate,
    request: Request,
    db: Session = Depends(get_db),
    claims: dict = Depends(get_current_user_claims),
    current_user_obj = Depends(get_current_active_user)
):
    """
    Modify boundaries, weekly day or active availability status of designated slot.
    """
    service = DoctorService(db)
    client_ip = request.client.host if request.client else "127.0.0.1"
    acting_user_id = int(claims.get("sub")) if claims.get("sub") else current_user_obj.id
    return service.update_availability(availability_id, schema, request_ip=client_ip, acting_user_id=acting_user_id)

@router.delete("/availability/{availability_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_availability(
    availability_id: int,
    request: Request,
    db: Session = Depends(get_db),
    claims: dict = Depends(get_current_user_claims),
    current_user_obj = Depends(get_current_active_user)
):
    """
    Remove weekly availability record for clinician.
    """
    service = DoctorService(db)
    client_ip = request.client.host if request.client else "127.0.0.1"
    acting_user_id = int(claims.get("sub")) if claims.get("sub") else current_user_obj.id
    service.delete_availability(availability_id, request_ip=client_ip, acting_user_id=acting_user_id)


# --- Scheduling / Appointments Endpoints ---
@router.get("/appointments/all", response_model=List[AppointmentOut])
def list_appointments(
    doctor_id: Optional[int] = Query(None, description="Retrieve sessions assigned to specific doctor"),
    patient_id: Optional[int] = Query(None, description="Retrieve sessions mapped to specific patient"),
    status: Optional[str] = Query(None, description="Filter by status (Scheduled, Completed, Cancelled, No-Show)"),
    start_date: Optional[datetime] = Query(None, description="ISO-8601 start lower bound"),
    end_date: Optional[datetime] = Query(None, description="ISO-8601 end upper bound"),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db),
    _ = Depends(get_current_active_user)
):
    """
    List and track clinical doctor schedules / patient booking calendars.
    """
    service = DoctorService(db)
    items, _ = service.list_appointments(
        doctor_id=doctor_id,
        patient_id=patient_id,
        status_filter=status,
        start_date=start_date,
        end_date=end_date,
        skip=skip,
        limit=limit
    )
    return items

@router.post("/appointments", response_model=AppointmentOut, status_code=status.HTTP_201_CREATED)
def schedule_appointment(
    schema: AppointmentCreate,
    request: Request,
    db: Session = Depends(get_db),
    claims: dict = Depends(get_current_user_claims),
    current_user_obj = Depends(get_current_active_user)
):
    """
    Reserve a new slot on the clinician's calendar. Performs automatic cross-collision validation.
    """
    service = DoctorService(db)
    client_ip = request.client.host if request.client else "127.0.0.1"
    acting_user_id = int(claims.get("sub")) if claims.get("sub") else current_user_obj.id
    return service.schedule_appointment(schema, request_ip=client_ip, acting_user_id=acting_user_id)

@router.put("/appointments/{appointment_id}", response_model=AppointmentOut)
def update_appointment(
    appointment_id: int,
    schema: AppointmentUpdate,
    request: Request,
    db: Session = Depends(get_db),
    claims: dict = Depends(get_current_user_claims),
    current_user_obj = Depends(get_current_active_user)
):
    """
    Reschedule or adjust description indices for scheduled consultation slot. Check conflict loops.
    """
    service = DoctorService(db)
    client_ip = request.client.host if request.client else "127.0.0.1"
    acting_user_id = int(claims.get("sub")) if claims.get("sub") else current_user_obj.id
    return service.update_appointment(appointment_id, schema, request_ip=client_ip, acting_user_id=acting_user_id)

@router.post("/appointments/{appointment_id}/cancel", response_model=AppointmentOut)
def cancel_appointment(
    appointment_id: int,
    request: Request,
    db: Session = Depends(get_db),
    claims: dict = Depends(get_current_user_claims),
    current_user_obj = Depends(get_current_active_user)
):
    """
    Toggle appointment calendar slot to 'Cancelled' category. Securely logged.
    """
    service = DoctorService(db)
    client_ip = request.client.host if request.client else "127.0.0.1"
    acting_user_id = int(claims.get("sub")) if claims.get("sub") else current_user_obj.id
    return service.cancel_appointment(appointment_id, request_ip=client_ip, acting_user_id=acting_user_id)
