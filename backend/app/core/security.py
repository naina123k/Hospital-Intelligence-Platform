from datetime import datetime, timedelta, timezone
from typing import Any, Union, Optional
from jose import jwt, JWTError
from passlib.context import CryptContext
from .config import settings
from .redis import RedisCacheManager

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

ALGORITHM = "HS256"

def create_access_token(
    subject: Union[str, Any], 
    role: str,
    permissions: list[str],
    expires_delta: Optional[timedelta] = None
) -> str:
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    
    to_encode = {
        "exp": expire,
        "sub": str(subject),
        "role": role,
        "permissions": permissions,
        "type": "access"
    }
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def create_refresh_token(
    subject: Union[str, Any],
    expires_delta: Optional[timedelta] = None
) -> str:
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    
    to_encode = {
        "exp": expire,
        "sub": str(subject),
        "type": "refresh"
    }
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

def is_token_blacklisted(token: str) -> bool:
    try:
        val = RedisCacheManager.get(f"revoked_token:{token}")
        return val is not None
    except Exception:
        return False

def blacklist_token(token: str, exp_timestamp: int) -> bool:
    try:
        now = datetime.now(timezone.utc).timestamp()
        remaining_ttl = int(exp_timestamp - now)
        if remaining_ttl > 0:
            return RedisCacheManager.set(f"revoked_token:{token}", "revoked", ex_seconds=remaining_ttl)
        return False
    except Exception:
        return False

def decode_token(token: str) -> Optional[dict]:
    if is_token_blacklisted(token):
        return None
    try:
        decoded_payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[ALGORITHM])
        return decoded_payload
    except JWTError:
        return None
