from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session
from typing import List
from ...db.session import get_db
from ...schemas.user import UserCreate, UserLogin, Token, UserOut, AuditLogOut, TokenRefreshRequest
from ...services.auth_service import AuthService
from ...repositories.user_repository import UserRepository, AuditLogRepository
from ...core.security import decode_token

router = APIRouter(prefix="/auth", tags=["Authentication"])

def get_current_user_claims(request: Request) -> dict:
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session authorization credentials missing",
            headers={"WWW-Authenticate": "Bearer"}
        )
    
    token = auth_header.split(" ")[1]
    claims = decode_token(token)
    if not claims:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Expired or corrupted active security key",
            headers={"WWW-Authenticate": "Bearer"}
        )
    return claims

def get_current_active_user(
    claims: dict = Depends(get_current_user_claims),
    db: Session = Depends(get_db)
) -> UserOut:
    user_id = int(claims.get("sub")) if claims.get("sub") else None
    if not user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token claims structure")
    repo = UserRepository(db)
    user = repo.get_by_id(user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User account not found")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Inactive user account")
    return user

class PermissionChecker:
    def __init__(self, required_permission: str):
        self.required_permission = required_permission

    def __call__(self, claims: dict = Depends(get_current_user_claims)) -> None:
        permissions = claims.get("permissions", [])
        if self.required_permission not in permissions:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access Denied. Deficient privileges: Requires [{self.required_permission}] permission level."
            )

class RoleChecker:
    def __init__(self, allowed_roles: List[str]):
        self.allowed_roles = allowed_roles

    def __call__(self, claims: dict = Depends(get_current_user_claims)) -> None:
        role = claims.get("role")
        if role not in self.allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access Denied. Deficient privileges: Requires one of {self.allowed_roles} roles."
            )

@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(schema: UserCreate, request: Request, db: Session = Depends(get_db)):
    service = AuthService(db)
    client_ip = request.client.host if request.client else "127.0.0.1"
    return service.register_user(schema, request_ip=client_ip)

@router.post("/login", response_model=Token)
def login(schema: UserLogin, request: Request, db: Session = Depends(get_db)):
    service = AuthService(db)
    client_ip = request.client.host if request.client else "127.0.0.1"
    return service.authenticate_user(schema, request_ip=client_ip)

@router.post("/logout", status_code=status.HTTP_200_OK)
def logout(
    request: Request,
    claims: dict = Depends(get_current_user_claims),
    db: Session = Depends(get_db)
):
    """Terminates active session and blacklists client token."""
    auth_header = request.headers.get("Authorization")
    token = auth_header.split(" ")[1]
    
    service = AuthService(db)
    client_ip = request.client.host if request.client else "127.0.0.1"
    service.logout_user(token, claims, request_ip=client_ip)
    return {"message": "Session logged out cleanly and active security token blacklisted."}

@router.get("/me", response_model=UserOut)
def get_current_user_profile(
    current_user = Depends(get_current_active_user)
):
    """Retrieve profile data for currently authenticated clinic user."""
    return current_user

@router.post("/refresh", response_model=Token)
def refresh_token(
    payload: TokenRefreshRequest,
    request: Request,
    db: Session = Depends(get_db)
):
    """Exchanges an active refresh token for a pair of renewed access & refresh tokens."""
    service = AuthService(db)
    client_ip = request.client.host if request.client else "127.0.0.1"
    return service.refresh_session(payload.refresh_token, request_ip=client_ip)

@router.get("/audit-logs", response_model=List[AuditLogOut])
def get_audit_trail(
    db: Session = Depends(get_db),
    _ = Depends(PermissionChecker("p_admin_access"))
):
    """Retrieve full clinical activity trail. Accessible only to Security Admins."""
    repo = AuditLogRepository(db)
    return repo.get_all(limit=100)
