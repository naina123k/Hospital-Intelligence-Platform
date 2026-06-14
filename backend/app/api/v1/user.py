from fastapi import APIRouter, Depends, HTTPException, status, Request, Query
from sqlalchemy.orm import Session
from typing import Optional, List

from ...db.session import get_db
from ...schemas.user import UserCreate, UserUpdate, UserOut, UserPaginatedResponse
from ...services.user_service import UserService
from .auth import get_current_user_claims, get_current_active_user, PermissionChecker

router = APIRouter(prefix="/users", tags=["User Management"])

# Setup core permissions
admin_checker = PermissionChecker("p_admin_access")

@router.get("", response_model=UserPaginatedResponse)
def list_users(
    search: Optional[str] = Query(None, description="Terms matching user email, full name or department"),
    department: Optional[str] = Query(None, description="Target hospital department"),
    is_active: Optional[bool] = Query(None, description="Filter for user status"),
    role_name: Optional[str] = Query(None, description="Exact role associated to user"),
    skip: int = Query(0, ge=0, description="Pagination skip index"),
    limit: int = Query(20, ge=1, le=100, description="Pagination volume size limit"),
    db: Session = Depends(get_db),
    _ = Depends(admin_checker)
):
    """
    Search, filter, and paginate through clinical personnel. Restricted to Security Administrators.
    """
    service = UserService(db)
    items, total = service.list_users(
        search=search,
        department=department,
        is_active=is_active,
        role_name=role_name,
        skip=skip,
        limit=limit
    )
    return {
        "items": items,
        "total": total,
        "skip": skip,
        "limit": limit
    }

@router.get("/{user_id}", response_model=UserOut)
def read_user(
    user_id: int,
    db: Session = Depends(get_db),
    claims: dict = Depends(get_current_user_claims)
):
    """
    View details for a specific user ID. Restricted to target user profile or Security Administrators.
    """
    acting_cohort_str = claims.get("sub")
    acting_id = int(acting_cohort_str) if acting_cohort_str else None
    permissions = claims.get("permissions", [])

    if acting_id != user_id and "p_admin_access" not in permissions:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access Denied: You cannot view user details of another personnel profile."
        )

    service = UserService(db)
    return service.get_user_by_id(user_id)

@router.post("", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def create_user(
    schema: UserCreate,
    request: Request,
    db: Session = Depends(get_db),
    claims: dict = Depends(get_current_user_claims),
    _ = Depends(admin_checker)
):
    """
    Register next clinic personnel under structural audit logs. Restricted to Security Administrators.
    """
    service = UserService(db)
    client_ip = request.client.host if request.client else "127.0.0.1"
    acting_user_id = int(claims.get("sub")) if claims.get("sub") else 0
    return service.create_user_admin(schema, request_ip=client_ip, acting_user_id=acting_user_id)

@router.put("/{user_id}", response_model=UserOut)
def update_user(
    user_id: int,
    schema: UserUpdate,
    request: Request,
    db: Session = Depends(get_db),
    claims: dict = Depends(get_current_user_claims)
):
    """
    Update clinical personnel profile properties. Self-updates or Admin overrides permitted.
    """
    acting_cohort_str = claims.get("sub")
    acting_id = int(acting_cohort_str) if acting_cohort_str else None
    permissions = claims.get("permissions", [])

    # Self updates cannot escalate roles
    is_admin = "p_admin_access" in permissions
    if acting_id != user_id and not is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access Denied: You cannot update details of another personnel profile."
        )

    if schema.roles is not None and not is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access Denied: Self-escalation is blocked. Roles can only be assigned by security administrators."
        )

    service = UserService(db)
    client_ip = request.client.host if request.client else "127.0.0.1"
    return service.update_user(user_id, schema, request_ip=client_ip, acting_user_id=acting_id or 0)

@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(
    user_id: int,
    request: Request,
    db: Session = Depends(get_db),
    claims: dict = Depends(get_current_user_claims),
    _ = Depends(admin_checker)
):
    """
    Remove personnel record inside the Aegis context. Restricted to Security Administrators.
    """
    service = UserService(db)
    client_ip = request.client.host if request.client else "127.0.0.1"
    acting_user_id = int(claims.get("sub")) if claims.get("sub") else 0
    service.delete_user(user_id, request_ip=client_ip, acting_user_id=acting_user_id)
