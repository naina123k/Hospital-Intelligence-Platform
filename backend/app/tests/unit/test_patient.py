import pytest
from datetime import datetime
from unittest.mock import MagicMock
from fastapi import HTTPException, status

from ...services.patient_service import PatientService
from ...schemas.patient import (
    PatientCreate, PatientUpdate,
    MedicalHistoryCreate, MedicalHistoryUpdate,
    VitalsCreate, VitalsUpdate,
    EmergencyContactCreate, EmergencyContactUpdate
)
from ...models.user import Patient, MedicalHistory, Vitals, EmergencyContact, PatientDocument

# --- Patient Core Tests ---
def test_get_patient_success():
    mock_db = MagicMock()
    service = PatientService(db=mock_db)
    
    mock_patient = Patient(id=1, name="Arthur Dent", age=42, gender="Male", room_number="101A")
    service.patient_repo.get_by_id = MagicMock(return_value=mock_patient)

    result = service.get_patient(1)
    
    assert result.id == 1
    assert result.name == "Arthur Dent"
    service.patient_repo.get_by_id.assert_called_once_with(1)

def test_get_patient_not_found():
    mock_db = MagicMock()
    service = PatientService(db=mock_db)
    service.patient_repo.get_by_id = MagicMock(return_value=None)

    with pytest.raises(HTTPException) as exc_info:
        service.get_patient(99)
        
    assert exc_info.value.status_code == status.HTTP_404_NOT_FOUND
    assert "not found" in exc_info.value.detail

def test_list_patients_filtering():
    mock_db = MagicMock()
    service = PatientService(db=mock_db)
    
    mock_list = [Patient(id=1, name="Arthur Dent")]
    service.patient_repo.get_filtered_patients = MagicMock(return_value=(mock_list, 1))

    items, total = service.list_patients(
        search="Dent",
        status_filter="Observation",
        risk_filter="Low",
        gender_filter="Male",
        blood_type_filter="A+",
        skip=0,
        limit=20
    )

    assert total == 1
    assert len(items) == 1
    assert items[0].name == "Arthur Dent"
    service.patient_repo.get_filtered_patients.assert_called_once_with(
        search="Dent",
        status="Observation",
        readmission_risk="Low",
        gender="Male",
        blood_type="A+",
        skip=0,
        limit=20
    )

def test_create_patient_success():
    mock_db = MagicMock()
    service = PatientService(db=mock_db)
    
    new_patient = Patient(id=2, name="Tricia McMillan", age=35, gender="Female")
    service.patient_repo.create = MagicMock(return_value=new_patient)
    service.audit_repo.create = MagicMock()

    schema = PatientCreate(
        name="Tricia McMillan",
        age=35,
        gender="Female",
        blood_type="O-",
        status="Stable",
        room_number="404B",
        primary_doctor="Dr. Stephen Falken",
        severity_score=23,
        readmission_risk="Low"
    )

    result = service.create_patient(schema, request_ip="127.0.0.1", acting_user_id=10)
    
    assert result.id == 2
    assert result.name == "Tricia McMillan"
    service.patient_repo.create.assert_called_once()
    service.audit_repo.create.assert_called_once()

def test_update_patient_with_changes():
    mock_db = MagicMock()
    service = PatientService(db=mock_db)
    
    existing = Patient(id=5, name="Ford Prefect", age=200, status="Observation", room_number="300C")
    service.patient_repo.get_by_id = MagicMock(return_value=existing)
    service.patient_repo.update = MagicMock(return_value=existing)
    service.audit_repo.create = MagicMock()

    schema = PatientUpdate(
        name="Ford Perfect",
        status="Critical",
        room_number="ICU-1"
    )

    result = service.update_patient(patient_id=5, schema=schema, request_ip="127.0.0.1", acting_user_id=12)
    
    assert result.name == "Ford Perfect"
    assert result.status == "Critical"
    assert result.room_number == "ICU-1"
    service.patient_repo.update.assert_called_once()
    service.audit_repo.create.assert_called_once()

def test_delete_patient_success():
    mock_db = MagicMock()
    service = PatientService(db=mock_db)
    
    existing = Patient(id=8, name="Zaphod Beeblebrox")
    service.patient_repo.get_by_id = MagicMock(return_value=existing)
    service.patient_repo.delete = MagicMock()
    service.audit_repo.create = MagicMock()

    service.delete_patient(patient_id=8, request_ip="192.168.0.5", acting_user_id=1)
    
    service.patient_repo.delete.assert_called_once_with(existing)
    service.audit_repo.create.assert_called_once()


# --- Medical History Tests ---
def test_add_medical_history():
    mock_db = MagicMock()
    service = PatientService(db=mock_db)
    
    service.get_patient = MagicMock()
    mock_history = MedicalHistory(id=100, patient_id=1, condition="Chronic Hyperdrive Shock", status="Active")
    service.patient_repo.add_medical_history = MagicMock(return_value=mock_history)
    service.audit_repo.create = MagicMock()

    schema = MedicalHistoryCreate(
        condition="Chronic Hyperdrive Shock",
        status="Active",
        notes="Experiencing warp lag"
    )

    result = service.add_medical_history(patient_id=1, schema=schema, request_ip="127.0.0.1", acting_user_id=2)
    
    assert result.id == 100
    assert result.condition == "Chronic Hyperdrive Shock"
    service.patient_repo.add_medical_history.assert_called_once()
    service.audit_repo.create.assert_called_once()

def test_update_medical_history():
    mock_db = MagicMock()
    service = PatientService(db=mock_db)
    
    existing_history = MedicalHistory(id=100, patient_id=1, condition="Flu", status="Active")
    service.patient_repo.get_medical_history_by_id = MagicMock(return_value=existing_history)
    service.patient_repo.update_medical_history = MagicMock(return_value=existing_history)
    service.audit_repo.create = MagicMock()

    schema = MedicalHistoryUpdate(
        status="Resolved",
        notes="Recovered completely after treatment."
    )

    result = service.update_medical_history(history_id=100, schema=schema, request_ip="127.0.0.1", acting_user_id=2)
    
    assert result.status == "Resolved"
    assert result.notes == "Recovered completely after treatment."
    service.patient_repo.update_medical_history.assert_called_once()
    service.audit_repo.create.assert_called_once()

def test_delete_medical_history():
    mock_db = MagicMock()
    service = PatientService(db=mock_db)
    
    existing_history = MedicalHistory(id=100, patient_id=1, condition="Flu")
    service.patient_repo.get_medical_history_by_id = MagicMock(return_value=existing_history)
    service.patient_repo.delete_medical_history = MagicMock()
    service.audit_repo.create = MagicMock()

    service.delete_medical_history(history_id=100, request_ip="127.0.0.1", acting_user_id=2)
    
    service.patient_repo.delete_medical_history.assert_called_once_with(existing_history)
    service.audit_repo.create.assert_called_once()


# --- Vitals Tests ---
def test_add_vitals_reading():
    mock_db = MagicMock()
    service = PatientService(db=mock_db)
    
    service.get_patient = MagicMock()
    mock_vitals = Vitals(id=200, patient_id=3, blood_pressure="120/80", heart_rate=72)
    service.patient_repo.add_vitals = MagicMock(return_value=mock_vitals)
    service.audit_repo.create = MagicMock()

    schema = VitalsCreate(
        blood_pressure="120/80",
        heart_rate=72,
        temperature=36.6,
        respiratory_rate=14,
        oxygen_saturation=98
    )

    result = service.add_vitals_reading(
        patient_id=3,
        schema=schema,
        recorder_name="Nurse Marvin",
        request_ip="127.0.0.1",
        acting_user_id=5
    )

    assert result.id == 200
    assert result.blood_pressure == "120/80"
    service.patient_repo.add_vitals.assert_called_once()
    service.audit_repo.create.assert_called_once()

def test_update_vitals_reading():
    mock_db = MagicMock()
    service = PatientService(db=mock_db)
    
    existing_vitals = Vitals(id=200, patient_id=3, blood_pressure="120/80", heart_rate=72)
    service.patient_repo.get_vitals_by_id = MagicMock(return_value=existing_vitals)
    service.patient_repo.update_vitals = MagicMock(return_value=existing_vitals)
    service.audit_repo.create = MagicMock()

    schema = VitalsUpdate(
        blood_pressure="140/90",
        heart_rate=88
    )

    result = service.update_vitals_reading(vitals_id=200, schema=schema, request_ip="127.0.0.1", acting_user_id=5)

    assert result.blood_pressure == "140/90"
    assert result.heart_rate == 88
    service.patient_repo.update_vitals.assert_called_once()
    service.audit_repo.create.assert_called_once()

def test_delete_vitals_reading():
    mock_db = MagicMock()
    service = PatientService(db=mock_db)
    
    existing_vitals = Vitals(id=200, patient_id=3)
    service.patient_repo.get_vitals_by_id = MagicMock(return_value=existing_vitals)
    service.patient_repo.delete_vitals = MagicMock()
    service.audit_repo.create = MagicMock()

    service.delete_vitals_reading(vitals_id=200, request_ip="127.0.0.1", acting_user_id=5)

    service.patient_repo.delete_vitals.assert_called_once_with(existing_vitals)
    service.audit_repo.create.assert_called_once()


# --- Emergency Contact Tests ---
def test_add_emergency_contact():
    mock_db = MagicMock()
    service = PatientService(db=mock_db)
    
    service.get_patient = MagicMock()
    mock_contact = EmergencyContact(id=300, patient_id=1, name="Slartibartfast", relationship="Designer")
    service.patient_repo.add_emergency_contact = MagicMock(return_value=mock_contact)
    service.audit_repo.create = MagicMock()

    schema = EmergencyContactCreate(
        name="Slartibartfast",
        relationship="Designer",
        phone="+42 000-FJORD",
        email="slarti@magrathea.org"
    )

    result = service.add_emergency_contact(patient_id=1, schema=schema, request_ip="127.0.0.1", acting_user_id=1)
    
    assert result.id == 300
    assert result.name == "Slartibartfast"
    service.patient_repo.add_emergency_contact.assert_called_once()
    service.audit_repo.create.assert_called_once()


# --- Document Registration Tests ---
def test_register_document():
    mock_db = MagicMock()
    service = PatientService(db=mock_db)
    
    service.get_patient = MagicMock()
    mock_doc = PatientDocument(
        id=400,
        patient_id=1,
        title="Insurance Policy",
        file_name="insurance.pdf",
        file_path="/backend/uploads/p_1_test_insurance.pdf",
        file_type="application/pdf"
    )
    service.patient_repo.add_document = MagicMock(return_value=mock_doc)
    service.audit_repo.create = MagicMock()

    result = service.register_document(
        patient_id=1,
        title="Insurance Policy",
        file_name="insurance.pdf",
        file_path="/backend/uploads/p_1_test_insurance.pdf",
        file_type="application/pdf",
        uploader_name="Dr. Jenkins",
        request_ip="192.168.1.1",
        acting_user_id=2
    )

    assert result.id == 400
    assert result.title == "Insurance Policy"
    service.patient_repo.add_document.assert_called_once()
    service.audit_repo.create.assert_called_once()

def test_delete_document():
    mock_db = MagicMock()
    service = PatientService(db=mock_db)
    
    mock_doc = PatientDocument(id=400, patient_id=1, title="Insurance Policy")
    service.patient_repo.get_document_by_id = MagicMock(return_value=mock_doc)
    service.patient_repo.delete_document = MagicMock()
    service.audit_repo.create = MagicMock()

    service.delete_document(document_id=400, request_ip="127.0.0.1", acting_user_id=2)
    
    service.patient_repo.delete_document.assert_called_once_with(mock_doc)
    service.audit_repo.create.assert_called_once()
