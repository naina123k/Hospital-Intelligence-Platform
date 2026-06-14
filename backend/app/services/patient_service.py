from datetime import datetime
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from typing import List, Optional, Tuple

from ..repositories.patient_repository import PatientRepository
from ..repositories.user_repository import AuditLogRepository
from ..schemas.patient import (
    PatientCreate, PatientUpdate,
    MedicalHistoryCreate, MedicalHistoryUpdate,
    VitalsCreate, VitalsUpdate,
    EmergencyContactCreate, EmergencyContactUpdate
)
from ..models.user import Patient, MedicalHistory, Vitals, EmergencyContact, PatientDocument, AuditLog

class PatientService:
    def __init__(self, db: Session):
        self.db = db
        self.patient_repo = PatientRepository(db)
        self.audit_repo = AuditLogRepository(db)

    # --- Patient core methods ---
    def get_patient(self, patient_id: int) -> Patient:
        patient = self.patient_repo.get_by_id(patient_id)
        if not patient:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Patient profile ID [{patient_id}] not found in Aegis database."
            )
        return patient

    def list_patients(
        self,
        search: Optional[str] = None,
        status_filter: Optional[str] = None,
        risk_filter: Optional[str] = None,
        gender_filter: Optional[str] = None,
        blood_type_filter: Optional[str] = None,
        skip: int = 0,
        limit: int = 20
    ) -> Tuple[List[Patient], int]:
        return self.patient_repo.get_filtered_patients(
            search=search,
            status=status_filter,
            readmission_risk=risk_filter,
            gender=gender_filter,
            blood_type=blood_type_filter,
            skip=skip,
            limit=limit
        )

    def create_patient(self, schema: PatientCreate, request_ip: str, acting_user_id: int) -> Patient:
        try:
            db_patient = Patient(
                name=schema.name,
                age=schema.age,
                gender=schema.gender,
                blood_type=schema.blood_type,
                status=schema.status,
                room_number=schema.room_number,
                primary_doctor=schema.primary_doctor,
                severity_score=schema.severity_score,
                readmission_risk=schema.readmission_risk,
                admission_date=datetime.utcnow()
            )
            created = self.patient_repo.create(db_patient)

            self._log_action(
                user_id=acting_user_id,
                action="PATIENT_CREATED",
                status="SUCCESS",
                details=f"Clinical user registered new patient: {created.name} (Assigned ID: {created.id})",
                ip=request_ip
            )
            return created
        except Exception as err:
            self._log_action(
                user_id=acting_user_id,
                action="PATIENT_CREATION_FAILED",
                status="ERROR",
                details=f"Database insertion failed: {str(err)}",
                ip=request_ip
            )
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Failed database write on Patient registry"
            )

    def update_patient(self, patient_id: int, schema: PatientUpdate, request_ip: str, acting_user_id: int) -> Patient:
        patient = self.get_patient(patient_id)
        changes = []

        if schema.name is not None and schema.name != patient.name:
            changes.append(f"name: {patient.name} -> {schema.name}")
            patient.name = schema.name

        if schema.age is not None and schema.age != patient.age:
            changes.append(f"age: {patient.age} -> {schema.age}")
            patient.age = schema.age

        if schema.gender is not None and schema.gender != patient.gender:
            changes.append(f"gender: {patient.gender} -> {schema.gender}")
            patient.gender = schema.gender

        if schema.blood_type is not None and schema.blood_type != patient.blood_type:
            changes.append(f"blood_type: {patient.blood_type} -> {schema.blood_type}")
            patient.blood_type = schema.blood_type

        if schema.status is not None and schema.status != patient.status:
            changes.append(f"status: {patient.status} -> {schema.status}")
            patient.status = schema.status

        if schema.room_number is not None and schema.room_number != patient.room_number:
            changes.append(f"room_number: {patient.room_number} -> {schema.room_number}")
            patient.room_number = schema.room_number

        if schema.primary_doctor is not None and schema.primary_doctor != patient.primary_doctor:
            changes.append(f"primary_doctor: {patient.primary_doctor} -> {schema.primary_doctor}")
            patient.primary_doctor = schema.primary_doctor

        if schema.severity_score is not None and schema.severity_score != patient.severity_score:
            changes.append(f"severity_score: {patient.severity_score} -> {schema.severity_score}")
            patient.severity_score = schema.severity_score

        if schema.readmission_risk is not None and schema.readmission_risk != patient.readmission_risk:
            changes.append(f"readmission_risk: {patient.readmission_risk} -> {schema.readmission_risk}")
            patient.readmission_risk = schema.readmission_risk

        if changes:
            updated = self.patient_repo.update(patient)
            self._log_action(
                user_id=acting_user_id,
                action="PATIENT_UPDATED",
                status="SUCCESS",
                details=f"Updated properties for Patient ID {patient.id}: {', '.join(changes)}",
                ip=request_ip
            )
            return updated
        return patient

    def delete_patient(self, patient_id: int, request_ip: str, acting_user_id: int) -> None:
        patient = self.get_patient(patient_id)
        patient_name = patient.name
        
        self.patient_repo.delete(patient)

        self._log_action(
            user_id=acting_user_id,
            action="PATIENT_DELETED",
            status="SUCCESS",
            details=f"Completely removed patient profile: name=[{patient_name}], ID=[{patient_id}]",
            ip=request_ip
        )


    # --- Medical History methods ---
    def add_medical_history(self, patient_id: int, schema: MedicalHistoryCreate, request_ip: str, acting_user_id: int) -> MedicalHistory:
        # Validate patient exists
        self.get_patient(patient_id)
        
        db_history = MedicalHistory(
            patient_id=patient_id,
            condition=schema.condition,
            status=schema.status,
            notes=schema.notes,
            diagnosis_date=schema.diagnosis_date or datetime.utcnow()
        )
        created = self.patient_repo.add_medical_history(db_history)
        self._log_action(
            user_id=acting_user_id,
            action="PATIENT_HISTORY_CREATED",
            status="SUCCESS",
            details=f"Added medical history [{created.condition}] for Patient ID {patient_id}",
            ip=request_ip
        )
        return created

    def update_medical_history(self, history_id: int, schema: MedicalHistoryUpdate, request_ip: str, acting_user_id: int) -> MedicalHistory:
        history = self.patient_repo.get_medical_history_by_id(history_id)
        if not history:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Medical history record [{history_id}] not found."
            )

        changes = []
        if schema.condition is not None and schema.condition != history.condition:
            changes.append(f"condition: {history.condition} -> {schema.condition}")
            history.condition = schema.condition
        if schema.status is not None and schema.status != history.status:
            changes.append(f"status: {history.status} -> {schema.status}")
            history.status = schema.status
        if schema.notes is not None and schema.notes != history.notes:
            changes.append("notes updated")
            history.notes = schema.notes
        if schema.diagnosis_date is not None and schema.diagnosis_date != history.diagnosis_date:
            history.diagnosis_date = schema.diagnosis_date
            changes.append("diagnosis_date adjusted")

        if changes:
            updated = self.patient_repo.update_medical_history(history)
            self._log_action(
                user_id=acting_user_id,
                action="PATIENT_HISTORY_UPDATED",
                status="SUCCESS",
                details=f"Updated history record [{history_id}] for Patient [{history.patient_id}]: {', '.join(changes)}",
                ip=request_ip
            )
            return updated
        return history

    def delete_medical_history(self, history_id: int, request_ip: str, acting_user_id: int) -> None:
        history = self.patient_repo.get_medical_history_by_id(history_id)
        if not history:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Medical history record [{history_id}] not found."
            )
        patient_id = history.patient_id
        condition_name = history.condition
        self.patient_repo.delete_medical_history(history)
        self._log_action(
            user_id=acting_user_id,
            action="PATIENT_HISTORY_DELETED",
            status="SUCCESS",
            details=f"Removed medical history [{condition_name}] for Patient ID {patient_id}",
            ip=request_ip
        )


    # --- Vitals methods ---
    def add_vitals_reading(self, patient_id: int, schema: VitalsCreate, recorder_name: str, request_ip: str, acting_user_id: int) -> Vitals:
        self.get_patient(patient_id)
        db_vitals = Vitals(
            patient_id=patient_id,
            blood_pressure=schema.blood_pressure,
            heart_rate=schema.heart_rate,
            temperature=schema.temperature,
            respiratory_rate=schema.respiratory_rate,
            oxygen_saturation=schema.oxygen_saturation,
            recorded_by=recorder_name,
            recorded_at=datetime.utcnow()
        )
        created = self.patient_repo.add_vitals(db_vitals)
        self._log_action(
            user_id=acting_user_id,
            action="PATIENT_VITALS_ADDED",
            status="SUCCESS",
            details=f"Logged new vitals set for Patient ID {patient_id} (BP: {schema.blood_pressure}, Temp: {schema.temperature})",
            ip=request_ip
        )
        return created

    def update_vitals_reading(self, vitals_id: int, schema: VitalsUpdate, request_ip: str, acting_user_id: int) -> Vitals:
        v_record = self.patient_repo.get_vitals_by_id(vitals_id)
        if not v_record:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Vitals record [{vitals_id}] not found."
            )

        changes = []
        if schema.blood_pressure is not None and schema.blood_pressure != v_record.blood_pressure:
            changes.append(f"BP: {v_record.blood_pressure} -> {schema.blood_pressure}")
            v_record.blood_pressure = schema.blood_pressure
        if schema.heart_rate is not None and schema.heart_rate != v_record.heart_rate:
            changes.append(f"HR: {v_record.heart_rate} -> {schema.heart_rate}")
            v_record.heart_rate = schema.heart_rate
        if schema.temperature is not None and schema.temperature != v_record.temperature:
            changes.append(f"Temp: {v_record.temperature} -> {schema.temperature}")
            v_record.temperature = schema.temperature
        if schema.respiratory_rate is not None and schema.respiratory_rate != v_record.respiratory_rate:
            changes.append(f"RR: {v_record.respiratory_rate} -> {schema.respiratory_rate}")
            v_record.respiratory_rate = schema.respiratory_rate
        if schema.oxygen_saturation is not None and schema.oxygen_saturation != v_record.oxygen_saturation:
            changes.append(f"SpO2: {v_record.oxygen_saturation} -> {schema.oxygen_saturation}")
            v_record.oxygen_saturation = schema.oxygen_saturation

        if changes:
            updated = self.patient_repo.update_vitals(v_record)
            self._log_action(
                user_id=acting_user_id,
                action="PATIENT_VITALS_UPDATED",
                status="SUCCESS",
                details=f"Updated vitals [{vitals_id}] for Patient [{v_record.patient_id}]: {', '.join(changes)}",
                ip=request_ip
            )
            return updated
        return v_record

    def delete_vitals_reading(self, vitals_id: int, request_ip: str, acting_user_id: int) -> None:
        v_record = self.patient_repo.get_vitals_by_id(vitals_id)
        if not v_record:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Vitals record [{vitals_id}] not found."
            )
        patient_id = v_record.patient_id
        self.patient_repo.delete_vitals(v_record)
        self._log_action(
            user_id=acting_user_id,
            action="PATIENT_VITALS_DELETED",
            status="SUCCESS",
            details=f"Deleted vitals entry index [{vitals_id}] from Patient ID {patient_id}",
            ip=request_ip
        )


    # --- Emergency Contact methods ---
    def add_emergency_contact(self, patient_id: int, schema: EmergencyContactCreate, request_ip: str, acting_user_id: int) -> EmergencyContact:
        self.get_patient(patient_id)
        db_contact = EmergencyContact(
            patient_id=patient_id,
            name=schema.name,
            relationship=schema.relationship,
            phone=schema.phone,
            email=schema.email
        )
        created = self.patient_repo.add_emergency_contact(db_contact)
        self._log_action(
            user_id=acting_user_id,
            action="PATIENT_CONTACT_ADDED",
            status="SUCCESS",
            details=f"Added emergency contact: {created.name} ({created.relationship}) for Patient ID {patient_id}",
            ip=request_ip
        )
        return created

    def update_emergency_contact(self, contact_id: int, schema: EmergencyContactUpdate, request_ip: str, acting_user_id: int) -> EmergencyContact:
        contact = self.patient_repo.get_emergency_contact_by_id(contact_id)
        if not contact:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Emergency contact record [{contact_id}] not found."
            )

        changes = []
        if schema.name is not None and schema.name != contact.name:
            changes.append("name changed")
            contact.name = schema.name
        if schema.relationship is not None and schema.relationship != contact.relationship:
            changes.append(f"relationship: {contact.relationship} -> {schema.relationship}")
            contact.relationship = schema.relationship
        if schema.phone is not None and schema.phone != contact.phone:
            changes.append("phone changed")
            contact.phone = schema.phone
        if schema.email is not None and schema.email != contact.email:
            changes.append("email changed")
            contact.email = schema.email

        if changes:
            updated = self.patient_repo.update_emergency_contact(contact)
            self._log_action(
                user_id=acting_user_id,
                action="PATIENT_CONTACT_UPDATED",
                status="SUCCESS",
                details=f"Updated emergency contact ID [{contact_id}] for Patient ID [{contact.patient_id}]: {', '.join(changes)}",
                ip=request_ip
            )
            return updated
        return contact

    def delete_emergency_contact(self, contact_id: int, request_ip: str, acting_user_id: int) -> None:
        contact = self.patient_repo.get_emergency_contact_by_id(contact_id)
        if not contact:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Emergency contact record [{contact_id}] not found."
            )
        patient_id = contact.patient_id
        contact_name = contact.name
        self.patient_repo.delete_emergency_contact(contact)
        self._log_action(
            user_id=acting_user_id,
            action="PATIENT_CONTACT_DELETED",
            status="SUCCESS",
            details=f"Deleted emergency contact [{contact_name}] from Patient ID {patient_id}",
            ip=request_ip
        )


    # --- Patient Document methods ---
    def register_document(
        self,
        patient_id: int,
        title: str,
        file_name: str,
        file_path: str,
        file_type: str,
        uploader_name: str,
        request_ip: str,
        acting_user_id: int
    ) -> PatientDocument:
        self.get_patient(patient_id)
        db_doc = PatientDocument(
            patient_id=patient_id,
            title=title,
            file_name=file_name,
            file_path=file_path,
            file_type=file_type,
            uploaded_by=uploader_name,
            uploaded_at=datetime.utcnow()
        )
        created = self.patient_repo.add_document(db_doc)
        self._log_action(
            user_id=acting_user_id,
            action="PATIENT_DOCUMENT_UPLOADED",
            status="SUCCESS",
            details=f"Uploaded clinical file document: title=[{title}], file_name=[{file_name}] for Patient ID {patient_id}",
            ip=request_ip
        )
        return created

    def delete_document(self, document_id: int, request_ip: str, acting_user_id: int) -> None:
        doc = self.patient_repo.get_document_by_id(document_id)
        if not doc:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Patient document record [{document_id}] not found."
            )
        patient_id = doc.patient_id
        doc_title = doc.title
        self.patient_repo.delete_document(doc)
        self._log_action(
            user_id=acting_user_id,
            action="PATIENT_DOCUMENT_DELETED",
            status="SUCCESS",
            details=f"Permanently purged clinical document: title=[{doc_title}] from Patient ID {patient_id}",
            ip=request_ip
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
