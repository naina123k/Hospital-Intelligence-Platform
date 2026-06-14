from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import Optional

from ...db.session import get_db
from ...schemas.notification import NotificationOut, NotificationListResponse, NotificationUpdate
from ...repositories.notification_repository import NotificationRepository
from .auth import get_current_active_user

router = APIRouter(prefix="/notifications", tags=["Transactional Notifications"])

@router.get("", response_model=NotificationListResponse)
def list_notifications(
    user_id: Optional[int] = Query(None, description="Filter by coupled User ID"),
    patient_id: Optional[int] = Query(None, description="Filter by coupled Patient ID"),
    is_read: Optional[bool] = Query(None, description="Filter by read/unread status"),
    skip: int = Query(0, ge=0, description="Offset prefix for pagination"),
    limit: int = Query(50, ge=1, le=100, description="Max batch size for load"),
    db: Session = Depends(get_db),
    _ = Depends(get_current_active_user)
):
    """
    Query, filter, and paginate through transactional clinical notification alerts.
    """
    repo = NotificationRepository(db)
    items, total = repo.get_filtered_notifications(
        user_id=user_id,
        patient_id=patient_id,
        is_read=is_read,
        skip=skip,
        limit=limit
    )
    return {"items": items, "total": total}

@router.put("/read-all")
def mark_all_as_read(
    user_id: Optional[int] = Query(None, description="Filter by User ID to mark read"),
    patient_id: Optional[int] = Query(None, description="Filter by Patient ID to mark read"),
    db: Session = Depends(get_db),
    _ = Depends(get_current_active_user)
):
    """
    Mark all unread notifications matching filters as read.
    """
    repo = NotificationRepository(db)
    count = repo.mark_all_as_read(user_id=user_id, patient_id=patient_id)
    return {"status": "SUCCESS", "message": f"Successfully marked {count} notifications as read."}

@router.put("/{notification_id}", response_model=NotificationOut)
def update_notification_status(
    notification_id: int,
    schema: NotificationUpdate,
    db: Session = Depends(get_db),
    _ = Depends(get_current_active_user)
):
    """
    Update specific notification parameters (e.g. read toggles).
    """
    repo = NotificationRepository(db)
    notif = repo.get_by_id(notification_id)
    if not notif:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Notification ID [{notification_id}] not found."
        )
    
    if schema.is_read is not None:
        notif.is_read = schema.is_read
        repo.update(notif)
    
    return notif

@router.delete("/{notification_id}")
def delete_notification(
    notification_id: int,
    db: Session = Depends(get_db),
    _ = Depends(get_current_active_user)
):
    """
    Permanently purge a clinical notification from archives.
    """
    repo = NotificationRepository(db)
    notif = repo.get_by_id(notification_id)
    if not notif:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Notification ID [{notification_id}] not found."
        )
    
    repo.delete(notif)
    return {"status": "SUCCESS", "details": f"Purged notification ID [{notification_id}]"}
