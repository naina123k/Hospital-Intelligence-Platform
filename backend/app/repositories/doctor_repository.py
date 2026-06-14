from sqlalchemy.orm import Session
from sqlalchemy import or_
from typing import List, Optional, Tuple, Any
from datetime import datetime
from ..models.user import Doctor, DoctorAvailability, Appointment

class DoctorRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, doctor_id: int) -> Optional[Doctor]:
        return self.db.query(Doctor).filter(Doctor.id == doctor_id).first()

    def get_by_email(self, email: str) -> Optional[Doctor]:
        return self.db.query(Doctor).filter(Doctor.email == email).first()

    def get_by_license(self, license_number: str) -> Optional[Doctor]:
        return self.db.query(Doctor).filter(Doctor.license_number == license_number).first()

    def get_filtered_doctors(
        self,
        search: Optional[str] = None,
        specialization: Optional[str] = None,
        department: Optional[str] = None,
        is_active: Optional[bool] = None,
        skip: int = 0,
        limit: int = 20
    ) -> Tuple[List[Doctor], int]:
        query = self.db.query(Doctor)

        if search:
            search_pattern = f"%{search}%"
            query = query.filter(
                or_(
                    Doctor.name.ilike(search_pattern),
                    Doctor.email.ilike(search_pattern),
                    Doctor.phone.ilike(search_pattern)
                )
            )

        if specialization:
            query = query.filter(Doctor.specialization == specialization)

        if department:
            query = query.filter(Doctor.department == department)

        if is_active is not None:
            query = query.filter(Doctor.is_active == is_active)

        total = query.count()
        items = query.order_by(Doctor.name.asc()).offset(skip).limit(limit).all()
        return items, total

    def create(self, doctor: Doctor) -> Doctor:
        self.db.add(doctor)
        self.db.commit()
        self.db.refresh(doctor)
        return doctor

    def update(self, doctor: Doctor) -> Doctor:
        self.db.add(doctor)
        self.db.commit()
        self.db.refresh(doctor)
        return doctor

    def delete(self, doctor: Doctor) -> None:
        self.db.delete(doctor)
        self.db.commit()

    # --- Doctor Availability Operations ---
    def get_availability_by_id(self, availability_id: int) -> Optional[DoctorAvailability]:
        return self.db.query(DoctorAvailability).filter(DoctorAvailability.id == availability_id).first()

    def add_availability(self, availability: DoctorAvailability) -> DoctorAvailability:
        self.db.add(availability)
        self.db.commit()
        self.db.refresh(availability)
        return availability

    def update_availability(self, availability: DoctorAvailability) -> DoctorAvailability:
        self.db.add(availability)
        self.db.commit()
        self.db.refresh(availability)
        return availability

    def delete_availability(self, availability: DoctorAvailability) -> None:
        self.db.delete(availability)
        self.db.commit()

    # --- Appointment / Scheduling Operations ---
    def get_appointment_by_id(self, appointment_id: int) -> Optional[Appointment]:
        return self.db.query(Appointment).filter(Appointment.id == appointment_id).first()

    def get_filtered_appointments(
        self,
        doctor_id: Optional[int] = None,
        patient_id: Optional[int] = None,
        status: Optional[str] = None,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        skip: int = 0,
        limit: int = 50
    ) -> Tuple[List[Appointment], int]:
        query = self.db.query(Appointment)

        if doctor_id is not None:
            query = query.filter(Appointment.doctor_id == doctor_id)

        if patient_id is not None:
            query = query.filter(Appointment.patient_id == patient_id)

        if status:
            query = query.filter(Appointment.status == status)

        if start_date:
            query = query.filter(Appointment.start_time >= start_date)

        if end_date:
            query = query.filter(Appointment.end_time <= end_date)

        total = query.count()
        items = query.order_by(Appointment.start_time.asc()).offset(skip).limit(limit).all()
        return items, total

    def add_appointment(self, appointment: Appointment) -> Appointment:
        self.db.add(appointment)
        self.db.commit()
        self.db.refresh(appointment)
        return appointment

    def update_appointment(self, appointment: Appointment) -> Appointment:
        self.db.add(appointment)
        self.db.commit()
        self.db.refresh(appointment)
        return appointment

    def delete_appointment(self, appointment: Appointment) -> None:
        self.db.delete(appointment)
        self.db.commit()
