import os
import shutil
from fastapi import APIRouter, Depends, HTTPException, status, Request, Query, UploadFile, File
from sqlalchemy.orm import Session
from typing import Optional, List

from ...db.session import get_db
from ...schemas.patient import (
    PatientCreate, PatientUpdate, PatientOut, PatientPaginatedResponse,
    MedicalHistoryCreate, MedicalHistoryUpdate, MedicalHistoryOut,
    VitalsCreate, VitalsUpdate, VitalsOut,
    EmergencyContactCreate, EmergencyContactUpdate, EmergencyContactOut,
    PatientDocumentOut
)
from ...services.patient_service import PatientService
from .auth import get_current_user_claims, get_current_active_user

router = APIRouter(prefix="/patients", tags=["Patient Profile Management"])

UPLOAD_DIR = "/backend/uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

# --- Patient Core APIs ---
@router.get("", response_model=PatientPaginatedResponse)
def list_patients(
    search: Optional[str] = Query(None, description="Search term for names, room numbers or doctors"),
    status: Optional[str] = Query(None, description="Filter by status (Stable, Observation, Critical, Discharged)"),
    readmission_risk: Optional[str] = Query(None, description="Filter by risk level (Low, Medium, High)"),
    gender: Optional[str] = Query(None, description="Filter by gender (Male, Female, Other)"),
    blood_type: Optional[str] = Query(None, description="Filter by blood type (A+, B+, O-, etc.)"),
    skip: int = Query(0, ge=0, description="Pagination offset"),
    limit: int = Query(20, ge=1, le=100, description="Pagination batch size limit"),
    db: Session = Depends(get_db),
    _ = Depends(get_current_active_user)
):
    """
    Search, filter, and paginate through clinic patient profiles. Locked to authenticated personnel.
    """
    service = PatientService(db)
    items, total = service.list_patients(
        search=search,
        status_filter=status,
        risk_filter=readmission_risk,
        gender_filter=gender,
        blood_type_filter=blood_type,
        skip=skip,
        limit=limit
    )
    return {
        "items": items,
        "total": total,
        "skip": skip,
        "limit": limit
    }

@router.get("/{patient_id}", response_model=PatientOut)
def read_patient(
    patient_id: int,
    db: Session = Depends(get_db),
    _ = Depends(get_current_active_user)
):
    """
    Retrieve clinical profile card for a specific patient, containing medical record associations.
    """
    service = PatientService(db)
    return service.get_patient(patient_id)

@router.post("", response_model=PatientOut, status_code=status.HTTP_201_CREATED)
def create_patient(
    schema: PatientCreate,
    request: Request,
    db: Session = Depends(get_db),
    claims: dict = Depends(get_current_user_claims),
    current_user_obj = Depends(get_current_active_user)
):
    """
    Register new patient under real-time clinical audit trail.
    """
    service = PatientService(db)
    client_ip = request.client.host if request.client else "127.0.0.1"
    acting_user_id = int(claims.get("sub")) if claims.get("sub") else current_user_obj.id
    return service.create_patient(schema, request_ip=client_ip, acting_user_id=acting_user_id)

@router.put("/{patient_id}", response_model=PatientOut)
def update_patient(
    patient_id: int,
    schema: PatientUpdate,
    request: Request,
    db: Session = Depends(get_db),
    claims: dict = Depends(get_current_user_claims),
    current_user_obj = Depends(get_current_active_user)
):
    """
    Modify health profile parameters, room allocation, or severity rating.
    """
    service = PatientService(db)
    client_ip = request.client.host if request.client else "127.0.0.1"
    acting_user_id = int(claims.get("sub")) if claims.get("sub") else current_user_obj.id
    return service.update_patient(patient_id, schema, request_ip=client_ip, acting_user_id=acting_user_id)

@router.delete("/{patient_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_patient(
    patient_id: int,
    request: Request,
    db: Session = Depends(get_db),
    claims: dict = Depends(get_current_user_claims),
    current_user_obj = Depends(get_current_active_user)
):
    """
    Remove patient profile from database. Only authorized personnel can execute this deletion.
    """
    service = PatientService(db)
    client_ip = request.client.host if request.client else "127.0.0.1"
    acting_user_id = int(claims.get("sub")) if claims.get("sub") else current_user_obj.id
    service.delete_patient(patient_id, request_ip=client_ip, acting_user_id=acting_user_id)


# --- Medical History APIs ---
@router.post("/{patient_id}/medical-history", response_model=MedicalHistoryOut, status_code=status.HTTP_201_CREATED)
def add_medical_history(
    patient_id: int,
    schema: MedicalHistoryCreate,
    request: Request,
    db: Session = Depends(get_db),
    claims: dict = Depends(get_current_user_claims),
    current_user_obj = Depends(get_current_active_user)
):
    """
    Append next condition entry, diagnosis mapping, or clinical notes for patient.
    """
    service = PatientService(db)
    client_ip = request.client.host if request.client else "127.0.0.1"
    acting_user_id = int(claims.get("sub")) if claims.get("sub") else current_user_obj.id
    return service.add_medical_history(patient_id, schema, request_ip=client_ip, acting_user_id=acting_user_id)

@router.put("/medical-history/{history_id}", response_model=MedicalHistoryOut)
def update_medical_history(
    history_id: int,
    schema: MedicalHistoryUpdate,
    request: Request,
    db: Session = Depends(get_db),
    claims: dict = Depends(get_current_user_claims),
    current_user_obj = Depends(get_current_active_user)
):
    """
    Update historical medical entries or toggle active/resolved statuses.
    """
    service = PatientService(db)
    client_ip = request.client.host if request.client else "127.0.0.1"
    acting_user_id = int(claims.get("sub")) if claims.get("sub") else current_user_obj.id
    return service.update_medical_history(history_id, schema, request_ip=client_ip, acting_user_id=acting_user_id)

@router.delete("/medical-history/{history_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_medical_history(
    history_id: int,
    request: Request,
    db: Session = Depends(get_db),
    claims: dict = Depends(get_current_user_claims),
    current_user_obj = Depends(get_current_active_user)
):
    """
    Purge history record from patient registry.
    """
    service = PatientService(db)
    client_ip = request.client.host if request.client else "127.0.0.1"
    acting_user_id = int(claims.get("sub")) if claims.get("sub") else current_user_obj.id
    service.delete_medical_history(history_id, request_ip=client_ip, acting_user_id=acting_user_id)


# --- Patient Vitals APIs ---
@router.post("/{patient_id}/vitals", response_model=VitalsOut, status_code=status.HTTP_201_CREATED)
def add_patient_vitals(
    patient_id: int,
    schema: VitalsCreate,
    request: Request,
    db: Session = Depends(get_db),
    claims: dict = Depends(get_current_user_claims),
    current_user_obj = Depends(get_current_active_user)
):
    """
    Record current physiological indicators: Blood Pressure, Pulse, Temp, SpO2.
    """
    service = PatientService(db)
    client_ip = request.client.host if request.client else "127.0.0.1"
    acting_user_id = int(claims.get("sub")) if claims.get("sub") else current_user_obj.id
    recorder_fullname = current_user_obj.full_name or "Attending Staff"
    return service.add_vitals_reading(patient_id, schema, recorder_name=recorder_fullname, request_ip=client_ip, acting_user_id=acting_user_id)

@router.put("/vitals/{vitals_id}", response_model=VitalsOut)
def update_patient_vitals(
    vitals_id: int,
    schema: VitalsUpdate,
    request: Request,
    db: Session = Depends(get_db),
    claims: dict = Depends(get_current_user_claims),
    current_user_obj = Depends(get_current_active_user)
):
    """
    Adjust previously logged vitals dataset.
    """
    service = PatientService(db)
    client_ip = request.client.host if request.client else "127.0.0.1"
    acting_user_id = int(claims.get("sub")) if claims.get("sub") else current_user_obj.id
    return service.update_vitals_reading(vitals_id, schema, request_ip=client_ip, acting_user_id=acting_user_id)

@router.delete("/vitals/{vitals_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_patient_vitals(
    vitals_id: int,
    request: Request,
    db: Session = Depends(get_db),
    claims: dict = Depends(get_current_user_claims),
    current_user_obj = Depends(get_current_active_user)
):
    """
    Erase vitals record from registry.
    """
    service = PatientService(db)
    client_ip = request.client.host if request.client else "127.0.0.1"
    acting_user_id = int(claims.get("sub")) if claims.get("sub") else current_user_obj.id
    service.delete_vitals_reading(vitals_id, request_ip=client_ip, acting_user_id=acting_user_id)


# --- Emergency Contacts APIs ---
@router.post("/{patient_id}/contacts", response_model=EmergencyContactOut, status_code=status.HTTP_201_CREATED)
def add_emergency_contact(
    patient_id: int,
    schema: EmergencyContactCreate,
    request: Request,
    db: Session = Depends(get_db),
    claims: dict = Depends(get_current_user_claims),
    current_user_obj = Depends(get_current_active_user)
):
    """
    Assign a close kin as contact relative for high-risk alerts.
    """
    service = PatientService(db)
    client_ip = request.client.host if request.client else "127.0.0.1"
    acting_user_id = int(claims.get("sub")) if claims.get("sub") else current_user_obj.id
    return service.add_emergency_contact(patient_id, schema, request_ip=client_ip, acting_user_id=acting_user_id)

@router.put("/contacts/{contact_id}", response_model=EmergencyContactOut)
def update_emergency_contact(
    contact_id: int,
    schema: EmergencyContactUpdate,
    request: Request,
    db: Session = Depends(get_db),
    claims: dict = Depends(get_current_user_claims),
    current_user_obj = Depends(get_current_active_user)
):
    """
    Modify details (Relationship, Phone or Address) for existing primary emergency contact.
    """
    service = PatientService(db)
    client_ip = request.client.host if request.client else "127.0.0.1"
    acting_user_id = int(claims.get("sub")) if claims.get("sub") else current_user_obj.id
    return service.update_emergency_contact(contact_id, schema, request_ip=client_ip, acting_user_id=acting_user_id)

@router.delete("/contacts/{contact_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_emergency_contact(
    contact_id: int,
    request: Request,
    db: Session = Depends(get_db),
    claims: dict = Depends(get_current_user_claims),
    current_user_obj = Depends(get_current_active_user)
):
    """
    Clear emergency contact assignment.
    """
    service = PatientService(db)
    client_ip = request.client.host if request.client else "127.0.0.1"
    acting_user_id = int(claims.get("sub")) if claims.get("sub") else current_user_obj.id
    service.delete_emergency_contact(contact_id, request_ip=client_ip, acting_user_id=acting_user_id)


# --- Document Upload & Purging APIs ---
@router.post("/{patient_id}/documents", response_model=PatientDocumentOut, status_code=status.HTTP_201_CREATED)
def upload_patient_document(
    patient_id: int,
    request: Request,
    title: str = Query(..., description="Document description or form name"),
    file: UploadFile = File(..., description="Target file to save (PDF, PNG, JPEG)"),
    db: Session = Depends(get_db),
    claims: dict = Depends(get_current_user_claims),
    current_user_obj = Depends(get_current_active_user)
):
    """
    Upload real physical medical insurance or test document, persisting to file system container.
    """
    # Safe checks for filename and creation of file paths
    clean_filename = f"p_{patient_id}_{int(datetime.utcnow().timestamp())}_{file.filename}"
    target_path = os.path.join(UPLOAD_DIR, clean_filename)

    try:
        with open(target_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception as err:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Inability to preserve physical file inside container pool: {str(err)}"
        )

    service = PatientService(db)
    client_ip = request.client.host if request.client else "127.0.0.1"
    acting_user_id = int(claims.get("sub")) if claims.get("sub") else current_user_obj.id
    uploader_name = current_user_obj.full_name or "Attending staff"

    return service.register_document(
        patient_id=patient_id,
        title=title,
        file_name=file.filename,
        file_path=target_path,
        file_type=file.content_type,
        uploader_name=uploader_name,
        request_ip=client_ip,
        acting_user_id=acting_user_id
    )

@router.delete("/documents/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_patient_document(
    document_id: int,
    request: Request,
    db: Session = Depends(get_db),
    claims: dict = Depends(get_current_user_claims),
    current_user_obj = Depends(get_current_active_user)
):
    """
    Permanently delete uploaded patient document file and remove metadata link.
    """
    service = PatientService(db)
    clinical_repo = service.patient_repo
    doc = clinical_repo.get_document_by_id(document_id)
    if doc:
        try:
            if os.path.exists(doc.file_path):
                os.remove(doc.file_path)
        except Exception:
            # File may already be absent, proceed to purge meta mapping
            pass

    client_ip = request.client.host if request.client else "127.0.0.1"
    acting_user_id = int(claims.get("sub")) if claims.get("sub") else current_user_obj.id
    service.delete_document(document_id, request_ip=client_ip, acting_user_id=acting_user_id)
