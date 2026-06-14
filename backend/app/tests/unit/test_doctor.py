import pytest
from datetime import datetime, timedelta
from unittest.mock import MagicMock
from fastapi import HTTPException, status

from ...services.doctor_service import DoctorService
from ...schemas.doctor import (
    DoctorCreate, DoctorUpdate,
    DoctorAvailabilityCreate, DoctorAvailabilityUpdate,
    AppointmentCreate, AppointmentUpdate
)
from ...models.user import Doctor, DoctorAvailability, Appointment, Patient

# --- Doctor Core Tests ---
def test_get_doctor_success():
    mock_db = MagicMock()
    service = DoctorService(db=mock_db)
    
    mock_doc = Doctor(id=1, name="Dr. Beverly Crusher", email="crusher@starfleet.org", specialization="General Medicine")
    service.doctor_repo.get_by_id = MagicMock(return_value=mock_doc)

    result = service.get_doctor(1)
    
    assert result.id == 1
    assert result.name == "Dr. Beverly Crusher"
    assert result.specialization == "General Medicine"
    service.doctor_repo.get_by_id.assert_called_once_with(1)

def test_get_doctor_not_found():
    mock_db = MagicMock()
    service = DoctorService(db=mock_db)
    service.doctor_repo.get_by_id = MagicMock(return_value=None)

    with pytest.raises(HTTPException) as exc_info:
        service.get_doctor(99)
        
    assert exc_info.value.status_code == status.HTTP_404_NOT_FOUND
    assert "not found" in exc_info.value.detail

def test_create_doctor_success():
    mock_db = MagicMock()
    service = DoctorService(db=mock_db)
    
    service.doctor_repo.get_by_email = MagicMock(return_value=None)
    service.doctor_repo.get_by_license = MagicMock(return_value=None)
    
    new_doc = Doctor(id=2, name="Dr. Leonard McCoy", email="bones@starfleet.org", license_number="NCC-1701")
    service.doctor_repo.create = MagicMock(return_value=new_doc)
    service.audit_repo.create = MagicMock()

    schema = DoctorCreate(
        name="Dr. Leonard McCoy",
        email="bones@starfleet.org",
        phone="555-BONES",
        specialization="Xenobiology",
        license_number="NCC-1701",
        department="Medical",
        bio="He's a doctor, not a bricklayer.",
        is_active=True
    )

    result = service.create_doctor(schema, request_ip="127.0.0.1", acting_user_id=12)
    
    assert result.id == 2
    assert result.name == "Dr. Leonard McCoy"
    service.doctor_repo.create.assert_called_once()
    service.audit_repo.create.assert_called_once()

def test_create_doctor_duplicate_email():
    mock_db = MagicMock()
    service = DoctorService(db=mock_db)
    
    existing = Doctor(id=4, name="Duplicate", email="bones@starfleet.org")
    service.doctor_repo.get_by_email = MagicMock(return_value=existing)

    schema = DoctorCreate(
        name="Dr. Leonard McCoy",
        email="bones@starfleet.org",
        specialization="Trauma",
        license_number="NCC-1701-A"
    )

    with pytest.raises(HTTPException) as exc_info:
        service.create_doctor(schema, request_ip="127.0.0.1", acting_user_id=12)

    assert exc_info.value.status_code == status.HTTP_400_BAD_REQUEST
    assert "already registered" in exc_info.value.detail

def test_update_doctor_success():
    mock_db = MagicMock()
    service = DoctorService(db=mock_db)
    
    existing = Doctor(id=5, name="Dr. Phlox", email="phlox@denobula.org", license_number="L-432")
    service.doctor_repo.get_by_id = MagicMock(return_value=existing)
    service.doctor_repo.get_by_email = MagicMock(return_value=None)
    service.doctor_repo.get_by_license = MagicMock(return_value=None)
    service.doctor_repo.update = MagicMock(return_value=existing)
    service.audit_repo.create = MagicMock()

    schema = DoctorUpdate(
        name="Dr. Pholx The Great",
        specialization="Exotic Medicine"
    )

    result = service.update_doctor(doctor_id=5, schema=schema, request_ip="127.0.0.1", acting_user_id=15)
    
    assert result.name == "Dr. Pholx The Great"
    assert result.specialization == "Exotic Medicine"
    service.doctor_repo.update.assert_called_once()
    service.audit_repo.create.assert_called_once()


# --- Availability Tests ---
def test_add_availability_success():
    mock_db = MagicMock()
    service = DoctorService(db=mock_db)
    
    mock_doc = Doctor(id=1, name="Dr. Crusher")
    service.doctor_repo.get_by_id = MagicMock(return_value=mock_doc)
    
    mock_avail = DoctorAvailability(id=10, doctor_id=1, day_of_week="Monday", start_time="09:00", end_time="17:00")
    service.doctor_repo.add_availability = MagicMock(return_value=mock_avail)
    service.audit_repo.create = MagicMock()

    schema = DoctorAvailabilityCreate(
        day_of_week="Monday",
        start_time="09:00",
        end_time="17:00",
        is_available=True
    )

    result = service.add_availability(doctor_id=1, schema=schema, request_ip="127.0.0.1", acting_user_id=3)
    
    assert result.id == 10
    assert result.day_of_week == "Monday"
    assert result.start_time == "09:00"
    service.doctor_repo.add_availability.assert_called_once()
    service.audit_repo.create.assert_called_once()

def test_add_availability_invalid_times():
    mock_db = MagicMock()
    service = DoctorService(db=mock_db)
    
    mock_doc = Doctor(id=1, name="Dr. Crusher")
    service.doctor_repo.get_by_id = MagicMock(return_value=mock_doc)

    schema = DoctorAvailabilityCreate(
        day_of_week="Monday",
        start_time="17:00",
        end_time="09:00" # Invalid start >= end
    )

    with pytest.raises(HTTPException) as exc_info:
        service.add_availability(doctor_id=1, schema=schema, request_ip="127.0.0.1", acting_user_id=3)

    assert exc_info.value.status_code == status.HTTP_400_BAD_REQUEST
    assert "Invalid availability times" in exc_info.value.detail


# --- Appointment / Scheduling Tests ---
def test_schedule_appointment_success():
    mock_db = MagicMock()
    service = DoctorService(db=mock_db)
    
    mock_doc = Doctor(id=3, name="Dr. Crusher", is_active=True)
    service.doctor_repo.get_by_id = MagicMock(return_value=mock_doc)
    
    mock_patient = Patient(id=10, name="Jean-Luc Picard")
    service.patient_repo.get_by_id = MagicMock(return_value=mock_patient)
    
    service.doctor_repo.get_filtered_appointments = MagicMock(return_value=([], 0))
    
    now = datetime.utcnow()
    start = now + timedelta(days=1)
    end = start + timedelta(hours=1)
    
    mock_appt = Appointment(id=99, doctor_id=3, patient_id=10, start_time=start, end_time=end, status="Scheduled")
    service.doctor_repo.add_appointment = MagicMock(return_value=mock_appt)
    service.audit_repo.create = MagicMock()

    schema = AppointmentCreate(
        doctor_id=3,
        patient_id=10,
        start_time=start,
        end_time=end,
        reason="Annual checkup"
    )

    result = service.schedule_appointment(schema=schema, request_ip="127.0.0.1", acting_user_id=1)
    
    assert result.id == 99
    assert result.patient_id == 10
    service.doctor_repo.add_appointment.assert_called_once()
    service.audit_repo.create.assert_called_once()

def test_schedule_appointment_inactive_doctor():
    mock_db = MagicMock()
    service = DoctorService(db=mock_db)
    
    mock_doc = Doctor(id=3, name="Dr. Crusher", is_active=False) # Inactive
    service.doctor_repo.get_by_id = MagicMock(return_value=mock_doc)

    schema = AppointmentCreate(
        doctor_id=3,
        patient_id=10,
        start_time=datetime.utcnow(),
        end_time=datetime.utcnow() + timedelta(hours=1)
    )

    with pytest.raises(HTTPException) as exc_info:
        service.schedule_appointment(schema=schema, request_ip="127.0.0.1", acting_user_id=1)

    assert exc_info.value.status_code == status.HTTP_400_BAD_REQUEST
    assert "inactive" in exc_info.value.detail

def test_schedule_appointment_conflict_overlap():
    mock_db = MagicMock()
    service = DoctorService(db=mock_db)
    
    mock_doc = Doctor(id=3, name="Dr. Crusher", is_active=True)
    service.doctor_repo.get_by_id = MagicMock(return_value=mock_doc)
    
    mock_patient = Patient(id=10, name="Jean-Luc Picard")
    service.patient_repo.get_by_id = MagicMock(return_value=mock_patient)
    
    now = datetime.utcnow()
    existing_start = now + timedelta(hours=2)
    existing_end = existing_start + timedelta(hours=1)
    
    existing_appts = [
        Appointment(id=80, doctor_id=3, start_time=existing_start, end_time=existing_end, status="Scheduled")
    ]
    service.doctor_repo.get_filtered_appointments = MagicMock(return_value=(existing_appts, 1))

    # Try booking overlapping slot (1.5 hours in to 2.5 hours in)
    overlap_start = existing_start - timedelta(minutes=30)
    overlap_end = existing_start + timedelta(minutes=30)

    schema = AppointmentCreate(
        doctor_id=3,
        patient_id=10,
        start_time=overlap_start,
        end_time=overlap_end,
        reason="Emergency overlap"
    )

    with pytest.raises(HTTPException) as exc_info:
        service.schedule_appointment(schema=schema, request_ip="127.0.0.1", acting_user_id=1)

    assert exc_info.value.status_code == status.HTTP_409_CONFLICT
    assert "Scheduling Conflict" in exc_info.value.detail

def test_cancel_appointment_success():
    mock_db = MagicMock()
    service = DoctorService(db=mock_db)
    
    existing = Appointment(id=42, doctor_id=3, patient_name="Worf", status="Scheduled")
    service.doctor_repo.get_appointment_by_id = MagicMock(return_value=existing)
    service.doctor_repo.update_appointment = MagicMock(return_value=existing)
    service.audit_repo.create = MagicMock()
    # Mocking internal notification emission to avoid complex DB setup in unit tests
    service._trigger_appointment_notification = MagicMock()

    result = service.cancel_appointment(appointment_id=42, request_ip="127.0.0.1", acting_user_id=5)
    
    assert result.status == "Cancelled"
    service.doctor_repo.update_appointment.assert_called_once()
    service.audit_repo.create.assert_called_once()
    service._trigger_appointment_notification.assert_called_once()

def test_schedule_appointment_availability_success():
    mock_db = MagicMock()
    service = DoctorService(db=mock_db)
    
    # Doctor has weekly availability on Wednesday 09:00 - 17:00
    mock_av = DoctorAvailability(doctor_id=3, day_of_week="Wednesday", start_time="09:00", end_time="17:00", is_available=True)
    mock_doc = Doctor(id=3, name="Dr. Crusher", is_active=True, availabilities=[mock_av])
    service.doctor_repo.get_by_id = MagicMock(return_value=mock_doc)
    
    mock_patient = Patient(id=10, name="Jean-Luc Picard")
    service.patient_repo.get_by_id = MagicMock(return_value=mock_patient)
    service.doctor_repo.get_filtered_appointments = MagicMock(return_value=([], 0))
    
    # 2026-06-17 is a Wednesday. Booking 10:00 - 11:00 (fully within 09:00 - 17:00)
    start_time = datetime(2026, 6, 17, 10, 0)
    end_time = datetime(2026, 6, 17, 11, 0)
    
    mock_appt = Appointment(id=101, doctor_id=3, patient_id=10, start_time=start_time, end_time=end_time, status="Scheduled")
    service.doctor_repo.add_appointment = MagicMock(return_value=mock_appt)
    service.audit_repo.create = MagicMock()
    service._trigger_appointment_notification = MagicMock()

    schema = AppointmentCreate(
        doctor_id=3,
        patient_id=10,
        start_time=start_time,
        end_time=end_time,
        reason="Checkup inside availability window"
    )

    result = service.schedule_appointment(schema=schema, request_ip="127.0.0.1", acting_user_id=1)
    
    assert result.id == 101
    service.doctor_repo.add_appointment.assert_called_once()
    service._trigger_appointment_notification.assert_called_once_with(
        title="Appointment Scheduled",
        message="Booked appointment ID [101] with Dr. Dr. Crusher for patient [Jean-Luc Picard] starting at 2026-06-17 10:00",
        user_id=None, # no user bound for this doctor mock
        patient_id=10
    )

def test_schedule_appointment_availability_failure():
    mock_db = MagicMock()
    service = DoctorService(db=mock_db)
    
    # Doctor has weekly availability on Wednesday ONLY
    mock_av = DoctorAvailability(doctor_id=3, day_of_week="Wednesday", start_time="09:00", end_time="17:00", is_available=True)
    mock_doc = Doctor(id=3, name="Dr. Crusher", is_active=True, availabilities=[mock_av])
    service.doctor_repo.get_by_id = MagicMock(return_value=mock_doc)
    
    mock_patient = Patient(id=10, name="Jean-Luc Picard")
    service.patient_repo.get_by_id = MagicMock(return_value=mock_patient)
    
    # 2026-06-16 is a Tuesday! Scheduling here should fail because Crusher is not available on Tuesdays.
    tuesday_start = datetime(2026, 6, 16, 10, 0)
    tuesday_end = datetime(2026, 6, 16, 11, 0)

    schema = AppointmentCreate(
        doctor_id=3,
        patient_id=10,
        start_time=tuesday_start,
        end_time=tuesday_end,
        reason="Off-hours checkup"
    )

    with pytest.raises(HTTPException) as exc_info:
        service.schedule_appointment(schema=schema, request_ip="127.0.0.1", acting_user_id=1)

    assert exc_info.value.status_code == status.HTTP_400_BAD_REQUEST
    assert "Scheduling Rejected: Dr. Dr. Crusher is not available on Tuesday" in exc_info.value.detail

