from datetime import timedelta
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from ..repositories.user_repository import UserRepository, AuditLogRepository
from ..core import security
from ..core.config import settings
from ..schemas.user import UserCreate, UserLogin, Token, AuditLogCreate
from ..models.user import User, AuditLog

class AuthService:
    def __init__(self, db: Session):
        self.db = db
        self.user_repo = UserRepository(db)
        self.audit_repo = AuditLogRepository(db)

    def register_user(self, schema: UserCreate, request_ip: str) -> User:
        existing = self.user_repo.get_by_email(schema.email)
        if existing:
            # Track audit log for failed registration
            self._log_action(
                action="USER_REGISTRATION_FAILED",
                status="DENIED",
                details=f"Email collision for registration attempt: {schema.email}",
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
            is_active=True
        )
        
        # Assign DOCTOR role by default when registering clinical departments (demo fallback)
        role_name = "DOCTOR" if schema.department else "RECEPTIONIST"
        db_role = self.user_repo.get_role_by_name(role_name)
        if db_role:
            db_user.roles.append(db_role)

        registered = self.user_repo.create(db_user)
        
        # Log Audit Trail
        self._log_action(
            user_id=registered.id,
            action="USER_REGISTERED",
            status="SUCCESS",
            details=f"New account created. User assigned to Department {schema.department} as role {role_name}.",
            ip=request_ip
        )
        return registered

    def authenticate_user(self, schema: UserLogin, request_ip: str) -> Token:
        user = self.user_repo.get_by_email(schema.email)
        if not user or not security.verify_password(schema.password, user.hashed_password):
            self._log_action(
                action="USER_LOGIN_FAILED",
                status="DENIED",
                details=f"Failed login attempt for account: {schema.email}. Password or email mismatch.",
                ip=request_ip
            )
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect email or password",
                headers={"WWW-Authenticate": "Bearer"},
            )
        
        if not user.is_active:
            self._log_action(
                user_id=user.id,
                action="USER_LOGIN_BLOCKED",
                status="DENIED",
                details=f"Inactive database account requested session.",
                ip=request_ip
            )
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Your user record has been set to INACTIVE. Please contact Aegis Chief Information Officer."
            )
        
        # Accumulate role names and permissions for claims
        role_names = [role.name for role in user.roles]
        primary_role = role_names[0] if role_names else "RECEPTIONIST"
        
        permissions = []
        for role in user.roles:
            permissions.extend([p.name for p in role.permissions])
        
        # Generate Access and Refresh JWT Tokens
        access = security.create_access_token(
            subject=user.id,
            role=primary_role,
            permissions=permissions,
            expires_delta=timedelta(minutes=15)
        )
        refresh = security.create_refresh_token(subject=user.id)
        
        # Log Audit Trail
        self._log_action(
            user_id=user.id,
            action="USER_LOGIN_SUCCESS",
            status="SUCCESS",
            details=f"Credentials verified. Issuing secure JWT with active roles: {', '.join(role_names)}",
            ip=request_ip
        )
        
        return Token(
            access_token=access,
            refresh_token=refresh,
            user=user
        )

    def logout_user(self, token: str, claims: dict, request_ip: str) -> None:
        exp = claims.get("exp")
        user_id = int(claims.get("sub")) if claims.get("sub") else None
        
        if exp:
            security.blacklist_token(token, exp)
            
        self._log_action(
            user_id=user_id,
            action="USER_LOGOUT",
            status="SUCCESS",
            details="User session explicitly terminated. Token blacklisted in Redis pool.",
            ip=request_ip
        )

    def refresh_session(self, refresh_token: str, request_ip: str) -> Token:
        claims = security.decode_token(refresh_token)
        if not claims or claims.get("type") != "refresh":
            self._log_action(
                action="TOKEN_REFRESH_FAILED",
                status="DENIED",
                details="Expired or corrupted refresh token token exchange attempted.",
                ip=request_ip
            )
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired active refresh token",
                headers={"WWW-Authenticate": "Bearer"}
            )
            
        user_id = int(claims.get("sub")) if claims.get("sub") else None
        user = self.user_repo.get_by_id(user_id) if user_id else None
        
        if not user or not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User account associated with this token is inactive or not found"
            )
            
        role_names = [role.name for role in user.roles]
        primary_role = role_names[0] if role_names else "RECEPTIONIST"
        
        permissions = []
        for role in user.roles:
            permissions.extend([p.name for p in role.permissions])
            
        # Rotate access and refresh tokens
        access = security.create_access_token(
            subject=user.id,
            role=primary_role,
            permissions=permissions,
            expires_delta=timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
        )
        refresh = security.create_refresh_token(subject=user.id)
        
        self._log_action(
            user_id=user.id,
            action="TOKEN_REFRESH_SUCCESS",
            status="SUCCESS",
            details="Successfully rotated access credentials and active security keys.",
            ip=request_ip
        )
        
        return Token(
            access_token=access,
            refresh_token=refresh,
            user=user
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
