from datetime import datetime
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from typing import List, Optional, Tuple

from ..repositories.user_repository import UserRepository, AuditLogRepository
from ..core import security
from ..schemas.user import UserCreate, UserUpdate
from ..models.user import User, AuditLog, Role

class UserService:
    def __init__(self, db: Session):
        self.db = db
        self.user_repo = UserRepository(db)
        self.audit_repo = AuditLogRepository(db)

    def get_user_by_id(self, user_id: int) -> User:
        user = self.user_repo.get_by_id(user_id)
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"User with identifier {user_id} not found inside Aegis cluster"
            )
        return user

    def list_users(
        self,
        search: Optional[str] = None,
        department: Optional[str] = None,
        is_active: Optional[bool] = None,
        role_name: Optional[str] = None,
        skip: int = 0,
        limit: int = 100
    ) -> Tuple[List[User], int]:
        return self.user_repo.get_filtered_users(
            search=search,
            department=department,
            is_active=is_active,
            role_name=role_name,
            skip=skip,
            limit=limit
        )

    def create_user_admin(self, schema: UserCreate, request_ip: str, acting_user_id: int) -> User:
        existing = self.user_repo.get_by_email(schema.email)
        if existing:
            self._log_action(
                user_id=acting_user_id,
                action="ADMIN_CREATE_USER_DENIED",
                status="DENIED",
                details=f"Admin tried to register already existing email: {schema.email}",
                ip=request_ip
            )
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email address already registered inside Aegis domain"
            )

        hashed = security.get_password_hash(schema.password)
        db_user = User(
            email=schema.email,
            hashed_password=hashed,
            full_name=schema.full_name,
            department=schema.department,
            is_active=schema.is_active
        )

        role_name = "DOCTOR" if schema.department else "RECEPTIONIST"
        db_role = self.user_repo.get_role_by_name(role_name)
        if db_role:
            db_user.roles.append(db_role)

        created = self.user_repo.create(db_user)

        self._log_action(
            user_id=acting_user_id,
            action="ADMIN_CREATE_USER",
            status="SUCCESS",
            details=f"Admin successfully created user profile for User ID: {created.id} (Email: {created.email})",
            ip=request_ip
        )
        return created

    def update_user(self, user_id: int, schema: UserUpdate, request_ip: str, acting_user_id: int) -> User:
        user = self.get_user_by_id(user_id)
        
        # Track logging details for updates
        changes_tracked = []

        if schema.email is not None and schema.email != user.email:
            existing = self.user_repo.get_by_email(schema.email)
            if existing:
                self._log_action(
                    user_id=acting_user_id,
                    action="USER_UPDATE_FAILED",
                    status="DENIED",
                    details=f"Email collision: Tried changing email of User ID {user.id} to already occupied {schema.email}",
                    ip=request_ip
                )
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Email address is already in use by another Aegis profile"
                )
            changes_tracked.append(f"email: {user.email} -> {schema.email}")
            user.email = schema.email

        if schema.full_name is not None and schema.full_name != user.full_name:
            changes_tracked.append(f"full_name: {user.full_name} -> {schema.full_name}")
            user.full_name = schema.full_name

        if schema.department is not None and schema.department != user.department:
            changes_tracked.append(f"department: {user.department} -> {schema.department}")
            user.department = schema.department

        if schema.is_active is not None and schema.is_active != user.is_active:
            changes_tracked.append(f"is_active: {user.is_active} -> {schema.is_active}")
            user.is_active = schema.is_active

        if schema.password is not None:
            user.hashed_password = security.get_password_hash(schema.password)
            changes_tracked.append("password changed/rotated")

        if schema.roles is not None:
            # Reassign user roles
            new_roles = []
            for role_name in schema.roles:
                rObj = self.user_repo.get_role_by_name(role_name)
                if not rObj:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail=f"Role system parameter {role_name} is undefined"
                    )
                new_roles.append(rObj)
            old_role_names = [r.name for r in user.roles]
            user.roles = new_roles
            changes_tracked.append(f"roles: {', '.join(old_role_names)} -> {', '.join(schema.roles)}")

        if changes_tracked:
            user.updated_at = datetime.utcnow()
            self.user_repo.update(user)
            self._log_action(
                user_id=acting_user_id,
                action="USER_UPDATED",
                status="SUCCESS",
                details=f"Modified user record ID {user.id}. Changes: {'; '.join(changes_tracked)}",
                ip=request_ip
            )
        return user

    def delete_user(self, user_id: int, request_ip: str, acting_user_id: int) -> None:
        user = self.get_user_by_id(user_id)
        
        # Self deletion guard to prevent locks
        if user.id == acting_user_id:
            logger_details = "Attempted suicidal self-removal on administrative profile blocked."
            self._log_action(
                user_id=acting_user_id,
                action="USER_DELETE_DENIED",
                status="DENIED",
                details=logger_details,
                ip=request_ip
            )
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Safety constraint: Disallowing direct self-deletion of acting administrator profiles."
            )

        email = user.email
        self.user_repo.delete(user)

        self._log_action(
            user_id=acting_user_id,
            action="USER_DELETED",
            status="SUCCESS",
            details=f"Removed user record. ID: {user_id}, Email: {email}",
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
