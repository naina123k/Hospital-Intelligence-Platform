from sqlalchemy.orm import Session
from sqlalchemy import or_
from typing import List, Optional, Tuple
from ..models.user import Patient, MedicalHistory, Vitals, EmergencyContact, PatientDocument

class PatientRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, patient_id: int) -> Optional[Patient]:
        return self.db.query(Patient).filter(Patient.id == patient_id).first()

    def get_filtered_patients(
        self,
        search: Optional[str] = None,
        status: Optional[str] = None,
        readmission_risk: Optional[str] = None,
        gender: Optional[str] = None,
        blood_type: Optional[str] = None,
        skip: int = 0,
        limit: int = 20
    ) -> Tuple[List[Patient], int]:
        query = self.db.query(Patient)

        if search:
            search_pattern = f"%{search}%"
            query = query.filter(
                or_(
                    Patient.name.ilike(search_pattern),
                    Patient.room_number.ilike(search_pattern),
                    Patient.primary_doctor.ilike(search_pattern)
                )
            )

        if status:
            query = query.filter(Patient.status == status)

        if readmission_risk:
            query = query.filter(Patient.readmission_risk == readmission_risk)

        if gender:
            query = query.filter(Patient.gender == gender)

        if blood_type:
            query = query.filter(Patient.blood_type == blood_type)

        total = query.count()
        items = query.order_by(Patient.id.desc()).offset(skip).limit(limit).all()
        return items, total

    def create(self, patient: Patient) -> Patient:
        self.db.add(patient)
        self.db.commit()
        self.db.refresh(patient)
        return patient

    def update(self, patient: Patient) -> Patient:
        self.db.add(patient)
        self.db.commit()
        self.db.refresh(patient)
        return patient

    def delete(self, patient: Patient) -> None:
        self.db.delete(patient)
        self.db.commit()

    # --- Medical History operations ---
    def get_medical_history_by_id(self, history_id: int) -> Optional[MedicalHistory]:
        return self.db.query(MedicalHistory).filter(MedicalHistory.id == history_id).first()

    def add_medical_history(self, history: MedicalHistory) -> MedicalHistory:
        self.db.add(history)
        self.db.commit()
        self.db.refresh(history)
        return history

    def update_medical_history(self, history: MedicalHistory) -> MedicalHistory:
        self.db.add(history)
        self.db.commit()
        self.db.refresh(history)
        return history

    def delete_medical_history(self, history: MedicalHistory) -> None:
        self.db.delete(history)
        self.db.commit()

    # --- Vitals operations ---
    def get_vitals_by_id(self, vitals_id: int) -> Optional[Vitals]:
        return self.db.query(Vitals).filter(Vitals.id == vitals_id).first()

    def add_vitals(self, vitals_record: Vitals) -> Vitals:
        self.db.add(vitals_record)
        self.db.commit()
        self.db.refresh(vitals_record)
        return vitals_record

    def update_vitals(self, vitals_record: Vitals) -> Vitals:
        self.db.add(vitals_record)
        self.db.commit()
        self.db.refresh(vitals_record)
        return vitals_record

    def delete_vitals(self, vitals_record: Vitals) -> None:
        self.db.delete(vitals_record)
        self.db.commit()

    # --- Emergency Contact operations ---
    def get_emergency_contact_by_id(self, contact_id: int) -> Optional[EmergencyContact]:
        return self.db.query(EmergencyContact).filter(EmergencyContact.id == contact_id).first()

    def add_emergency_contact(self, contact: EmergencyContact) -> EmergencyContact:
        self.db.add(contact)
        self.db.commit()
        self.db.refresh(contact)
        return contact

    def update_emergency_contact(self, contact: EmergencyContact) -> EmergencyContact:
        self.db.add(contact)
        self.db.commit()
        self.db.refresh(contact)
        return contact

    def delete_emergency_contact(self, contact: EmergencyContact) -> None:
        self.db.delete(contact)
        self.db.commit()

    # --- Patient Document operations ---
    def get_document_by_id(self, document_id: int) -> Optional[PatientDocument]:
        return self.db.query(PatientDocument).filter(PatientDocument.id == document_id).first()

    def add_document(self, document: PatientDocument) -> PatientDocument:
        self.db.add(document)
        self.db.commit()
        self.db.refresh(document)
        return document

    def delete_document(self, document: PatientDocument) -> None:
        self.db.delete(document)
        self.db.commit()
