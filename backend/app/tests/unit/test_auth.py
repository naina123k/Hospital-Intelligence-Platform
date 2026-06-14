import pytest
from datetime import datetime, timezone
from unittest.mock import MagicMock
from fastapi import HTTPException, status

from ...services.auth_service import AuthService
from ...schemas.user import UserCreate, UserLogin, TokenRefreshRequest
from ...models.user import User, Role, Permission, AuditLog
from ...core import security

def test_user_registration_success():
    mock_db = MagicMock()
    auth_service = AuthService(db=mock_db)
    
    # Setup mocks
    auth_service.user_repo.get_by_email = MagicMock(return_value=None)
    mock_role = Role(name="DOCTOR")
    auth_service.user_repo.get_role_by_name = MagicMock(return_value=mock_role)
    
    registered_user = User(
        id=1,
        email="jenkins@aegis.org",
        hashed_password="hashed_password",
        full_name="Sarah Jenkins",
        is_active=True
    )
    auth_service.user_repo.create = MagicMock(return_value=registered_user)
    auth_service.audit_repo.create = MagicMock()

    schema = UserCreate(
        email="jenkins@aegis.org",
        password="SuperPassword123!",
        full_name="Sarah Jenkins",
        department="Clinical Cardiology"
    )

    result = auth_service.register_user(schema, request_ip="127.0.0.1")
    
    assert result.id == 1
    assert result.email == "jenkins@aegis.org"
    auth_service.user_repo.create.assert_called_once()
    auth_service.audit_repo.create.assert_called_once()

def test_user_registration_collision():
    mock_db = MagicMock()
    auth_service = AuthService(db=mock_db)
    
    existing_user = User(email="duplicated@aegis.org")
    auth_service.user_repo.get_by_email = MagicMock(return_value=existing_user)
    auth_service.audit_repo.create = MagicMock()

    schema = UserCreate(
        email="duplicated@aegis.org",
        password="SuperPassword123!",
        full_name="Sarah Jenkins",
        department="Biometrics"
    )

    with pytest.raises(HTTPException) as exc_info:
        auth_service.register_user(schema, request_ip="127.0.0.1")
        
    assert exc_info.value.status_code == status.HTTP_400_BAD_REQUEST
    assert "already registered" in exc_info.value.detail
    auth_service.audit_repo.create.assert_called_once()

def test_user_authentication_success_flow():
    mock_db = MagicMock()
    mock_user = User(
        id=12,
        email="doctor.sarah@aegis-health.org",
        hashed_password="hashed_bcrypt_password_sample",
        full_name="Sarah Jenkins",
        is_active=True
    )
    mock_role = Role(name="DOCTOR")
    mock_user.roles.append(mock_role)

    auth_service = AuthService(db=mock_db)
    auth_service.user_repo.get_by_email = MagicMock(return_value=mock_user)
    auth_service.audit_repo.create = MagicMock()
    
    security.verify_password = MagicMock(return_value=True)
    security.create_access_token = MagicMock(return_value="valid_mock_jwt_access")
    security.create_refresh_token = MagicMock(return_value="valid_mock_jwt_refresh")

    login_data = UserLogin(email="doctor.sarah@aegis-health.org", password="StrongPassword123!")

    token_response = auth_service.authenticate_user(login_data, request_ip="127.0.0.1")

    assert token_response.access_token == "valid_mock_jwt_access"
    assert token_response.refresh_token == "valid_mock_jwt_refresh"
    assert token_response.user.email == "doctor.sarah@aegis-health.org"
    auth_service.audit_repo.create.assert_called()

def test_user_authentication_failed_password():
    mock_db = MagicMock()
    mock_user = User(
        id=12,
        email="doctor.sarah@aegis-health.org",
        hashed_password="hashed_bcrypt_password_sample",
        is_active=True
    )
    auth_service = AuthService(db=mock_db)
    auth_service.user_repo.get_by_email = MagicMock(return_value=mock_user)
    auth_service.audit_repo.create = MagicMock()
    
    security.verify_password = MagicMock(return_value=False)

    login_data = UserLogin(email="doctor.sarah@aegis-health.org", password="WrongPassword!")

    with pytest.raises(HTTPException) as exc_info:
        auth_service.authenticate_user(login_data, request_ip="127.0.0.1")
        
    assert exc_info.value.status_code == status.HTTP_401_UNAUTHORIZED
    auth_service.audit_repo.create.assert_called_once()

def test_user_authentication_inactive_blocked():
    mock_db = MagicMock()
    mock_user = User(
         id=14,
         email="frank@aegis.org",
         hashed_password="some_hashed_pass",
         is_active=False
    )
    auth_service = AuthService(db=mock_db)
    auth_service.user_repo.get_by_email = MagicMock(return_value=mock_user)
    auth_service.audit_repo.create = MagicMock()
    
    security.verify_password = MagicMock(return_value=True)
    login_data = UserLogin(email="frank@aegis.org", password="SomePassword")

    with pytest.raises(HTTPException) as exc_info:
        auth_service.authenticate_user(login_data, request_ip="127.0.0.1")
        
    assert exc_info.value.status_code == status.HTTP_403_FORBIDDEN
    assert "INACTIVE" in exc_info.value.detail
    auth_service.audit_repo.create.assert_called_once()

def test_user_logout_operation():
    mock_db = MagicMock()
    auth_service = AuthService(db=mock_db)
    auth_service.audit_repo.create = MagicMock()
    security.blacklist_token = MagicMock(return_value=True)

    claims = {"sub": "15", "exp": 1799999999}
    auth_service.logout_user(token="user_token_string", claims=claims, request_ip="127.0.0.1")
    
    security.blacklist_token.assert_called_once_with("user_token_string", 1799999999)
    auth_service.audit_repo.create.assert_called_once()

def test_refresh_session_token_exchange():
    mock_db = MagicMock()
    mock_user = User(
         id=10,
         email="nursing.olivia@aegis.org",
         is_active=True
    )
    auth_service = AuthService(db=mock_db)
    auth_service.user_repo.get_by_id = MagicMock(return_value=mock_user)
    auth_service.audit_repo.create = MagicMock()
    
    security.decode_token = MagicMock(return_value={"sub": "10", "type": "refresh"})
    security.create_access_token = MagicMock(return_value="new_access_token")
    security.create_refresh_token = MagicMock(return_value="new_refresh_token")

    result = auth_service.refresh_session(refresh_token="old_refresh_token", request_ip="127.0.0.1")

    assert result.access_token == "new_access_token"
    assert result.refresh_token == "new_refresh_token"
    auth_service.audit_repo.create.assert_called_once()
