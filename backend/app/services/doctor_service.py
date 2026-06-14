from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from typing import List, Optional, Tuple

from ..repositories.doctor_repository import DoctorRepository
from ..repositories.patient_repository import PatientRepository
from ..repositories.user_repository import AuditLogRepository
from ..schemas.doctor import (
    DoctorCreate, DoctorUpdate,
    DoctorAvailabilityCreate, DoctorAvailabilityUpdate,
    AppointmentCreate, AppointmentUpdate
)
from ..models.user import Doctor, DoctorAvailability, Appointment, AuditLog

class DoctorService:
    def __init__(self, db: Session):
        self.db = db
        self.doctor_repo = DoctorRepository(db)
        self.patient_repo = PatientRepository(db)
        self.audit_repo = AuditLogRepository(db)

    # --- Core Doctor Management ---
    def get_doctor(self, doctor_id: int) -> Doctor:
        doctor = self.doctor_repo.get_by_id(doctor_id)
        if not doctor:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Doctor profile ID [{doctor_id}] not found."
            )
        return doctor

    def list_doctors(
        self,
        search: Optional[str] = None,
        specialization_filter: Optional[str] = None,
        department_filter: Optional[str] = None,
        is_active_filter: Optional[bool] = None,
        skip: int = 0,
        limit: int = 20
    ) -> Tuple[List[Doctor], int]:
        return self.doctor_repo.get_filtered_doctors(
            search=search,
            specialization=specialization_filter,
            department=department_filter,
            is_active=is_active_filter,
            skip=skip,
            limit=limit
        )

    def create_doctor(self, schema: DoctorCreate, request_ip: str, acting_user_id: int) -> Doctor:
        # Check email uniqueness
        if self.doctor_repo.get_by_email(schema.email):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Doctor email [{schema.email}] already registered."
            )

        # Check license uniqueness
        if self.doctor_repo.get_by_license(schema.license_number):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Medical license [{schema.license_number}] already registered."
            )

        try:
            db_doctor = Doctor(
                user_id=schema.user_id,
                name=schema.name,
                email=schema.email,
                phone=schema.phone,
                specialization=schema.specialization,
                license_number=schema.license_number,
                department=schema.department,
                bio=schema.bio,
                is_active=schema.is_active,
                created_at=datetime.utcnow()
            )
            created = self.doctor_repo.create(db_doctor)

            self._log_action(
                user_id=acting_user_id,
                action="DOCTOR_CREATED",
                status="SUCCESS",
                details=f"Registered clinician profile: {created.name}, Specialization: {created.specialization} (Doctor ID: {created.id})",
                ip=request_ip
            )
            return created
        except Exception as err:
            self._log_action(
                user_id=acting_user_id,
                action="DOCTOR_CREATION_FAILED",
                status="ERROR",
                details=f"Failed database write: {str(err)}",
                ip=request_ip
            )
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Failed database write on Clinician Registry."
            )

    def update_doctor(self, doctor_id: int, schema: DoctorUpdate, request_ip: str, acting_user_id: int) -> Doctor:
        doctor = self.get_doctor(doctor_id)
        changes = []

        if schema.email is not None and schema.email != doctor.email:
            existing = self.doctor_repo.get_by_email(schema.email)
            if existing and existing.id != doctor_id:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Doctor email [{schema.email}] is already claimed."
                )
            changes.append(f"email: {doctor.email} -> {schema.email}")
            doctor.email = schema.email

        if schema.license_number is not None and schema.license_number != doctor.license_number:
            existing = self.doctor_repo.get_by_license(schema.license_number)
            if existing and existing.id != doctor_id:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Medical license [{schema.license_number}] is already claimed."
                )
            changes.append(f"license_number: {doctor.license_number} -> {schema.license_number}")
            doctor.license_number = schema.license_number

        if schema.name is not None and schema.name != doctor.name:
            changes.append(f"name: {doctor.name} -> {schema.name}")
            doctor.name = schema.name

        if schema.phone is not None and schema.phone != doctor.phone:
            changes.append("phone adjusted")
            doctor.phone = schema.phone

        if schema.specialization is not None and schema.specialization != doctor.specialization:
            changes.append(f"specialization: {doctor.specialization} -> {schema.specialization}")
            doctor.specialization = schema.specialization

        if schema.department is not None and schema.department != doctor.department:
            changes.append(f"department: {doctor.department} -> {schema.department}")
            doctor.department = schema.department

        if schema.bio is not None and schema.bio != doctor.bio:
            changes.append("bio updated")
            doctor.bio = schema.bio

        if schema.is_active is not None and schema.is_active != doctor.is_active:
            changes.append(f"is_active: {doctor.is_active} -> {schema.is_active}")
            doctor.is_active = schema.is_active

        if schema.user_id is not None and schema.user_id != doctor.user_id:
            changes.append(f"linked user ID: {doctor.user_id} -> {schema.user_id}")
            doctor.user_id = schema.user_id

        if changes:
            updated = self.doctor_repo.update(doctor)
            self._log_action(
                user_id=acting_user_id,
                action="DOCTOR_UPDATED",
                status="SUCCESS",
                details=f"Modified properties for Doctor ID {doctor.id}: {', '.join(changes)}",
                ip=request_ip
            )
            return updated
        return doctor

    def delete_doctor(self, doctor_id: int, request_ip: str, acting_user_id: int) -> None:
        doctor = self.get_doctor(doctor_id)
        doctor_name = doctor.name
        
        self.doctor_repo.delete(doctor)

        self._log_action(
            user_id=acting_user_id,
            action="DOCTOR_DELETED",
            status="SUCCESS",
            details=f"Completely removed doctor profile: name=[{doctor_name}], ID=[{doctor_id}]",
            ip=request_ip
        )


    # --- Doctor Availability Management ---
    def add_availability(self, doctor_id: int, schema: DoctorAvailabilityCreate, request_ip: str, acting_user_id: int) -> DoctorAvailability:
        # Validate doctor exists
        doctor = self.get_doctor(doctor_id)

        # Check formatting of HH:MM
        try:
            sh, sm = map(int, schema.start_time.split(":"))
            eh, em = map(int, schema.end_time.split(":"))
            if sh * 60 + sm >= eh * 60 + em:
                raise ValueError("Start time must be before end time.")
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid availability times. Format must be HH:MM and start_time must precede end_time."
            )

        db_avail = DoctorAvailability(
            doctor_id=doctor_id,
            day_of_week=schema.day_of_week,
            start_time=schema.start_time,
            end_time=schema.end_time,
            is_available=schema.is_available
        )
        created = self.doctor_repo.add_availability(db_avail)
        self._log_action(
            user_id=acting_user_id,
            action="DOCTOR_AVAILABILITY_CREATED",
            status="SUCCESS",
            details=f"Set weekly slot for Dr. {doctor.name}: {created.day_of_week} {created.start_time}-{created.end_time}",
            ip=request_ip
        )
        return created

    def update_availability(self, availability_id: int, schema: DoctorAvailabilityUpdate, request_ip: str, acting_user_id: int) -> DoctorAvailability:
        avail = self.doctor_repo.get_availability_by_id(availability_id)
        if not avail:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Availability slot [{availability_id}] not found."
            )

        changes = []
        if schema.day_of_week is not None and schema.day_of_week != avail.day_of_week:
            changes.append(f"day: {avail.day_of_week} -> {schema.day_of_week}")
            avail.day_of_week = schema.day_of_week

        if schema.start_time is not None and schema.start_time != avail.start_time:
            changes.append(f"start: {avail.start_time} -> {schema.start_time}")
            avail.start_time = schema.start_time

        if schema.end_time is not None and schema.end_time != avail.end_time:
            changes.append(f"end: {avail.end_time} -> {schema.end_time}")
            avail.end_time = schema.end_time

        if schema.is_available is not None and schema.is_available != avail.is_available:
            changes.append(f"is_available: {avail.is_available} -> {schema.is_available}")
            avail.is_available = schema.is_available

        # Validate resulting times
        try:
            sh, sm = map(int, avail.start_time.split(":"))
            eh, em = map(int, avail.end_time.split(":"))
            if sh * 60 + sm >= eh * 60 + em:
                raise ValueError()
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Updated range is invalid. HH:MM expected for start/end, and start must precede end."
            )

        if changes:
            updated = self.doctor_repo.update_availability(avail)
            self._log_action(
                user_id=acting_user_id,
                action="DOCTOR_AVAILABILITY_UPDATED",
                status="SUCCESS",
                details=f"Updated availability record ID [{availability_id}] for Doctor [{avail.doctor_id}]: {', '.join(changes)}",
                ip=request_ip
            )
            return updated
        return avail

    def delete_availability(self, availability_id: int, request_ip: str, acting_user_id: int) -> None:
        avail = self.doctor_repo.get_availability_by_id(availability_id)
        if not avail:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Availability slot [{availability_id}] not found."
            )
        doctor_id = avail.doctor_id
        day = avail.day_of_week
        self.doctor_repo.delete_availability(avail)
        self._log_action(
            user_id=acting_user_id,
            action="DOCTOR_AVAILABILITY_DELETED",
            status="SUCCESS",
            details=f"Removed weekly slot {day} for Doctor ID {doctor_id}",
            ip=request_ip
        )


    # --- Scheduling / Appointments Management ---
    def schedule_appointment(self, schema: AppointmentCreate, request_ip: str, acting_user_id: int) -> Appointment:
        # 1. Validate doctor exists and is active
        doctor = self.get_doctor(schema.doctor_id)
        if not doctor.is_active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Dr. {doctor.name} is currently flagged inactive and cannot accept appointment schedules."
            )

        # 2. Validate patient exists if provided
        if schema.patient_id is not None:
            patient = self.patient_repo.get_by_id(schema.patient_id)
            if not patient:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Patient ID [{schema.patient_id}] not found."
                )
            resolved_patient_name = patient.name
        else:
            if not schema.patient_name:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Either patient_id or patient_name must be supplied for reservation."
                )
            resolved_patient_name = schema.patient_name

        # 3. Time validation
        if schema.start_time >= schema.end_time:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Appointment start time must stand strictly before the end time."
            )

        # 3.5 Doctor Weekly Availability Validation (strict check if slots are configured)
        if doctor.availabilities:
            day_str = schema.start_time.strftime("%A")
            appt_start_mins = schema.start_time.hour * 60 + schema.start_time.minute
            appt_end_mins = schema.end_time.hour * 60 + schema.end_time.minute
            
            # Ensure same day appointment (can't span across multiple days)
            if schema.start_time.date() != schema.end_time.date():
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Single-session clinic appointments cannot span multiple days."
                )
                
            matched = False
            for av in doctor.availabilities:
                if av.day_of_week.strip().lower() == day_str.lower() and av.is_available:
                    try:
                        sh, sm = map(int, av.start_time.split(":"))
                        eh, em = map(int, av.end_time.split(":"))
                        if appt_start_mins >= sh * 60 + sm and appt_end_mins <= eh * 60 + em:
                            matched = True
                            break
                    except ValueError:
                        continue # Skip malformed availability time formats
            if not matched:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Scheduling Rejected: Dr. {doctor.name} is not available on {day_str} in this slot ({schema.start_time.strftime('%H:%M')} - {schema.end_time.strftime('%H:%M')}) according to set weekly availability."
                )

        # 4. Check for double-bookings / overlapping timeslots with the same doctor
        items, _ = self.doctor_repo.get_filtered_appointments(
            doctor_id=schema.doctor_id,
            status="Scheduled"
        )
        for appt in items:
            # Overlap criteria: max(start1, start2) < min(end1, end2)
            latest_start = max(schema.start_time, appt.start_time)
            earliest_end = min(schema.end_time, appt.end_time)
            if latest_start < earliest_end:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Scheduling Conflict: Doctor already has an overlapping appointment during this timeframe."
                )

        try:
            db_appt = Appointment(
                doctor_id=schema.doctor_id,
                patient_id=schema.patient_id,
                patient_name=resolved_patient_name,
                start_time=schema.start_time,
                end_time=schema.end_time,
                status=schema.status,
                reason=schema.reason,
                notes=schema.notes,
                created_at=datetime.utcnow()
            )
            created = self.doctor_repo.add_appointment(db_appt)

            self._log_action(
                user_id=acting_user_id,
                action="APPOINTMENT_SCHEDULED",
                status="SUCCESS",
                details=f"Booked appointment ID [{created.id}] with Dr. {doctor.name} for patient [{resolved_patient_name}] starting at {created.start_time}",
                ip=request_ip
            )

            # Trigger real-time transactional notification
            self._trigger_appointment_notification(
                title="Appointment Scheduled",
                message=f"Booked appointment ID [{created.id}] with Dr. {doctor.name} for patient [{resolved_patient_name}] starting at {created.start_time.strftime('%Y-%m-%d %H:%M')}",
                user_id=doctor.user_id,
                patient_id=schema.patient_id
            )

            return created
        except HTTPException:
            raise
        except Exception as err:
            self._log_action(
                user_id=acting_user_id,
                action="APPOINTMENT_SCHEDULING_FAILED",
                status="ERROR",
                details=f"Database write failure: {str(err)}",
                ip=request_ip
            )
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Could not register appointment record inside Aegis database."
            )

    def update_appointment(self, appointment_id: int, schema: AppointmentUpdate, request_ip: str, acting_user_id: int) -> Appointment:
        appt = self.doctor_repo.get_appointment_by_id(appointment_id)
        if not appt:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Appointment ID [{appointment_id}] not found."
            )

        changes = []
        if schema.status is not None and schema.status != appt.status:
            changes.append(f"status: {appt.status} -> {schema.status}")
            appt.status = schema.status

        if schema.reason is not None and schema.reason != appt.reason:
            changes.append("reason altered")
            appt.reason = schema.reason

        if schema.notes is not None and schema.notes != appt.notes:
            changes.append("notes adjusted")
            appt.notes = schema.notes

        # Validate time ranges if rescheduled
        time_changed = False
        new_start = schema.start_time if schema.start_time is not None else appt.start_time
        new_end = schema.end_time if schema.end_time is not None else appt.end_time

        if schema.start_time is not None and schema.start_time != appt.start_time:
            time_changed = True
            appt.start_time = schema.start_time
        if schema.end_time is not None and schema.end_time != appt.end_time:
            time_changed = True
            appt.end_time = schema.end_time

        if time_changed:
            if new_start >= new_end:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Requested start time sits on or past end time."
                )

            # Validate doctor availability for shifted time (if slots are configured)
            doctor = self.get_doctor(appt.doctor_id)
            if doctor.availabilities:
                day_str = new_start.strftime("%A")
                appt_start_mins = new_start.hour * 60 + new_start.minute
                appt_end_mins = new_end.hour * 60 + new_end.minute
                
                if new_start.date() != new_end.date():
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="Single-session clinic appointments cannot span multiple days."
                    )
                    
                matched = False
                for av in doctor.availabilities:
                    if av.day_of_week.strip().lower() == day_str.lower() and av.is_available:
                        try:
                            sh, sm = map(int, av.start_time.split(":"))
                            eh, em = map(int, av.end_time.split(":"))
                            if appt_start_mins >= sh * 60 + sm and appt_end_mins <= eh * 60 + em:
                                matched = True
                                break
                        except ValueError:
                            continue
                if not matched:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail=f"Rescheduling Rejected: Dr. {doctor.name} is not available on {day_str} in this slot ({new_start.strftime('%H:%M')} - {new_end.strftime('%H:%M')}) according to set weekly availability."
                    )

            # Check overlap considering reschedules (exclude current appointment)
            items, _ = self.doctor_repo.get_filtered_appointments(
                doctor_id=appt.doctor_id,
                status="Scheduled"
            )
            for other in items:
                if other.id == appointment_id:
                    continue
                latest_start = max(new_start, other.start_time)
                earliest_end = min(new_end, other.end_time)
                if latest_start < earliest_end:
                    raise HTTPException(
                        status_code=status.HTTP_409_CONFLICT,
                        detail="Conflict during reschedule timeframe with existing doctor slots."
                    )
            changes.append(f"time updated to: {new_start} - {new_end}")

        if schema.patient_id is not None and schema.patient_id != appt.patient_id:
            patient = self.patient_repo.get_by_id(schema.patient_id)
            if not patient:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Target patient does not exist."
                )
            changes.append(f"patient_id changed: {appt.patient_id} -> {schema.patient_id}")
            appt.patient_id = schema.patient_id
            appt.patient_name = patient.name

        elif schema.patient_name is not None and schema.patient_name != appt.patient_name:
            changes.append(f"patient override name: {appt.patient_name} -> {schema.patient_name}")
            appt.patient_name = schema.patient_name

        if changes:
            updated = self.doctor_repo.update_appointment(appt)
            self._log_action(
                user_id=acting_user_id,
                action="APPOINTMENT_UPDATED",
                status="SUCCESS",
                details=f"Modified Appointment record [{appointment_id}]: {', '.join(changes)}",
                ip=request_ip
            )

            # Resolve doctor info for notification
            doctor = self.get_doctor(appt.doctor_id)
            self._trigger_appointment_notification(
                title="Appointment Rescheduled",
                message=f"Rescheduled appointment ID [{appointment_id}] with Dr. {doctor.name} for patient [{appt.patient_name}] to {appt.start_time.strftime('%Y-%m-%d %H:%M')}",
                user_id=doctor.user_id,
                patient_id=appt.patient_id
            )

            return updated
        return appt

    def cancel_appointment(self, appointment_id: int, request_ip: str, acting_user_id: int) -> Appointment:
        appt = self.doctor_repo.get_appointment_by_id(appointment_id)
        if not appt:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Appointment ID [{appointment_id}] not found."
            )

        if appt.status == "Cancelled":
            return appt

        appt.status = "Cancelled"
        updated = self.doctor_repo.update_appointment(appt)

        self._log_action(
            user_id=acting_user_id,
            action="APPOINTMENT_CANCELLED",
            status="SUCCESS",
            details=f"Cancelled appointment ID [{appointment_id}] with Doctor ID [{appt.doctor_id}] for patient [{appt.patient_name}]",
            ip=request_ip
        )

        doctor = self.get_doctor(appt.doctor_id)
        self._trigger_appointment_notification(
            title="Appointment Cancelled",
            message=f"Cancelled appointment ID [{appointment_id}] with Dr. {doctor.name} for patient [{appt.patient_name}] previously scheduled at {appt.start_time.strftime('%Y-%m-%d %H:%M')}",
            user_id=doctor.user_id,
            patient_id=appt.patient_id
        )

        return updated

    def _trigger_appointment_notification(self, title: str, message: str, user_id: Optional[int] = None, patient_id: Optional[int] = None) -> None:
        try:
            from ..repositories.notification_repository import NotificationRepository
            from ..models.user import Notification
            notif_repo = NotificationRepository(self.db)
            db_notif = Notification(
                user_id=user_id,
                patient_id=patient_id,
                title=title,
                message=message,
                is_read=False,
                created_at=datetime.utcnow()
            )
            notif_repo.create(db_notif)
        except Exception as err:
            # Safe catch to ensure core transactions don't fail due to volatile notification triggers
            print(f"Non-blocking notification trigger error: {str(err)}")

    def list_appointments(
        self,
        doctor_id: Optional[int] = None,
        patient_id: Optional[int] = None,
        status_filter: Optional[str] = None,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        skip: int = 0,
        limit: int = 50
    ) -> Tuple[List[Appointment], int]:
        return self.doctor_repo.get_filtered_appointments(
            doctor_id=doctor_id,
            patient_id=patient_id,
            status=status_filter,
            start_date=start_date,
            end_date=end_date,
            skip=skip,
            limit=limit
        )


    def _log_action(self, action: str, status: str, details: str, ip: str, user_id: int = None) -> None:
        log_entry = AuditLog(
            user_id=user_id,
            action=action,
            status=status,
            details=details,
            ip_address=ip
        )
        self.audit_repo.create(log_entry)
export_doctor_service = DoctorService
