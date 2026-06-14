import pytest
from unittest.mock import MagicMock
from fastapi import HTTPException, status
from ...services.user_service import UserService
from ...schemas.user import UserCreate, UserUpdate
from ...models.user import User, Role

def test_get_user_by_id_success():
    mock_db = MagicMock()
    service = UserService(db=mock_db)
    
    mock_user = User(id=42, email="jenkins@aegis.org", full_name="Sarah Jenkins")
    service.user_repo.get_by_id = MagicMock(return_value=mock_user)

    result = service.get_user_by_id(42)
    assert result.id == 42
    assert result.email == "jenkins@aegis.org"
    service.user_repo.get_by_id.assert_called_once_with(42)

def test_get_user_by_id_not_found():
    mock_db = MagicMock()
    service = UserService(db=mock_db)
    service.user_repo.get_by_id = MagicMock(return_value=None)

    with pytest.raises(HTTPException) as exc_info:
        service.get_user_by_id(999)
        
    assert exc_info.value.status_code == status.HTTP_404_NOT_FOUND
    assert "not found" in exc_info.value.detail

def test_list_users_filtering_and_pagination():
    mock_db = MagicMock()
    service = UserService(db=mock_db)
    
    mock_users = [
        User(id=1, email="u1@aegis.org"),
        User(id=2, email="u2@aegis.org")
    ]
    service.user_repo.get_filtered_users = MagicMock(return_value=(mock_users, 2))

    users, total = service.list_users(
        search="aegis",
        department="Cardiology",
        is_active=True,
        role_name="DOCTOR",
        skip=0,
        limit=10
    )

    assert total == 2
    assert len(users) == 2
    service.user_repo.get_filtered_users.assert_called_once_with(
        search="aegis",
        department="Cardiology",
        is_active=True,
        role_name="DOCTOR",
        skip=0,
        limit=10
    )

def test_admin_create_user_success():
    mock_db = MagicMock()
    service = UserService(db=mock_db)
    
    service.user_repo.get_by_email = MagicMock(return_value=None)
    mock_role = Role(name="DOCTOR")
    service.user_repo.get_role_by_name = MagicMock(return_value=mock_role)
    
    new_user = User(id=5, email="newbie@aegis.org", full_name="New Personnel")
    service.user_repo.create = MagicMock(return_value=new_user)
    service.audit_repo.create = MagicMock()

    schema = UserCreate(
        email="newbie@aegis.org",
        password="SecurePasswordXYZ990!",
        full_name="New Personnel",
        department="Neurology",
        is_active=True
    )

    result = service.create_user_admin(schema, request_ip="192.168.1.100", acting_user_id=1)
    
    assert result.id == 5
    service.user_repo.create.assert_called_once()
    service.audit_repo.create.assert_called_once()

def test_admin_create_user_email_collision():
    mock_db = MagicMock()
    service = UserService(db=mock_db)
    
    existing_user = User(id=3, email="collision@aegis.org")
    service.user_repo.get_by_email = MagicMock(return_value=existing_user)
    service.audit_repo.create = MagicMock()

    schema = UserCreate(
        email="collision@aegis.org",
        password="SecurePasswordXYZ990!",
        full_name="New Personnel",
        department="Neurology",
        is_active=True
    )

    with pytest.raises(HTTPException) as exc_info:
        service.create_user_admin(schema, request_ip="192.168.1.100", acting_user_id=1)
        
    assert exc_info.value.status_code == status.HTTP_400_BAD_REQUEST
    assert "already registered" in exc_info.value.detail

def test_update_user_basic_fields():
    mock_db = MagicMock()
    service = UserService(db=mock_db)
    
    mock_user = User(id=10, email="old@aegis.org", full_name="Old Name", department="Dental")
    service.user_repo.get_by_id = MagicMock(return_value=mock_user)
    service.user_repo.get_by_email = MagicMock(return_value=None)
    service.user_repo.update = MagicMock()
    service.audit_repo.create = MagicMock()

    schema = UserUpdate(
        email="new_email@aegis.org",
        full_name="Updated Name",
        department="Surgics"
    )

    result = service.update_user(user_id=10, schema=schema, request_ip="127.0.0.1", acting_user_id=1)
    
    assert result.email == "new_email@aegis.org"
    assert result.full_name == "Updated Name"
    assert result.department == "Surgics"
    service.user_repo.update.assert_called_once()
    service.audit_repo.create.assert_called_once()

def test_update_user_roles():
    mock_db = MagicMock()
    service = UserService(db=mock_db)
    
    mock_user = User(id=10, email="nurse@aegis.org")
    mock_user.roles = [Role(name="NURSE")]
    
    service.user_repo.get_by_id = MagicMock(return_value=mock_user)
    service.user_repo.update = MagicMock()
    service.audit_repo.create = MagicMock()
    
    mock_admin_role = Role(name="ADMINISTRATOR")
    service.user_repo.get_role_by_name = MagicMock(return_value=mock_admin_role)

    schema = UserUpdate(roles=["ADMINISTRATOR"])
    
    result = service.update_user(user_id=10, schema=schema, request_ip="127.0.0.1", acting_user_id=1)
    
    assert len(result.roles) == 1
    assert result.roles[0].name == "ADMINISTRATOR"
    service.user_repo.update.assert_called_once()
    service.audit_repo.create.assert_called_once()

def test_delete_user_success_path():
    mock_db = MagicMock()
    service = UserService(db=mock_db)
    
    mock_user = User(id=20, email="retiree@aegis.org")
    service.user_repo.get_by_id = MagicMock(return_value=mock_user)
    service.user_repo.delete = MagicMock()
    service.audit_repo.create = MagicMock()

    service.delete_user(user_id=20, request_ip="127.0.0.1", acting_user_id=1)
    
    service.user_repo.delete.assert_called_once_with(mock_user)
    service.audit_repo.create.assert_called_once()

def test_delete_user_self_deletion_blocking():
    mock_db = MagicMock()
    service = UserService(db=mock_db)
    
    mock_admin = User(id=1, email="admin@aegis.org")
    service.user_repo.get_by_id = MagicMock(return_value=mock_admin)
    service.audit_repo.create = MagicMock()

    with pytest.raises(HTTPException) as exc_info:
        service.delete_user(user_id=1, request_ip="127.0.0.1", acting_user_id=1)
        
    assert exc_info.value.status_code == status.HTTP_400_BAD_REQUEST
    assert "Disallowing direct self-deletion" in exc_info.value.detail
