from sqlalchemy.orm import Session
from typing import List, Optional, Tuple
from datetime import datetime
from ..models.user import Notification

class NotificationRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, notification_id: int) -> Optional[Notification]:
        return self.db.query(Notification).filter(Notification.id == notification_id).first()

    def create(self, notification: Notification) -> Notification:
        self.db.add(notification)
        self.db.commit()
        self.db.refresh(notification)
        return notification

    def update(self, notification: Notification) -> Notification:
        self.db.add(notification)
        self.db.commit()
        self.db.refresh(notification)
        return notification

    def delete(self, notification: Notification) -> None:
        self.db.delete(notification)
        self.db.commit()

    def get_filtered_notifications(
        self,
        user_id: Optional[int] = None,
        patient_id: Optional[int] = None,
        is_read: Optional[bool] = None,
        skip: int = 0,
        limit: int = 50
    ) -> Tuple[List[Notification], int]:
        query = self.db.query(Notification)

        if user_id is not None:
            query = query.filter(Notification.user_id == user_id)
        if patient_id is not None:
            query = query.filter(Notification.patient_id == patient_id)
        if is_read is not None:
            query = query.filter(Notification.is_read == is_read)

        total = query.count()
        items = query.order_by(Notification.created_at.desc()).offset(skip).limit(limit).all()
        return items, total

    def mark_all_as_read(self, user_id: Optional[int] = None, patient_id: Optional[int] = None) -> int:
        query = self.db.query(Notification).filter(Notification.is_read == False)
        
        if user_id is not None:
            query = query.filter(Notification.user_id == user_id)
        if patient_id is not None:
            query = query.filter(Notification.patient_id == patient_id)
            
        count = 0
        for item in query.all():
            item.is_read = True
            count += 1
            
        if count > 0:
            self.db.commit()
        return count
