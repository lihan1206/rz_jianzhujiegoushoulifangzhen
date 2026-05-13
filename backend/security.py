import hashlib
import hmac
import secrets
from datetime import datetime, timedelta

from fastapi import Depends, Header, HTTPException, status
from sqlalchemy.orm import Session

from database import get_db
from models import AuthToken, User

PASSWORD_ITERATIONS = 200_000
TOKEN_EXPIRE_DAYS = 7


def hash_password(password: str, salt: str | None = None) -> tuple[str, str]:
    salt_value = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt_value.encode("utf-8"),
        PASSWORD_ITERATIONS,
    )
    return salt_value, digest.hex()


def verify_password(password: str, salt: str, password_hash: str) -> bool:
    _, digest = hash_password(password, salt)
    return hmac.compare_digest(digest, password_hash)


def create_access_token() -> str:
    return secrets.token_urlsafe(32)


def create_expiry() -> datetime:
    return datetime.utcnow() + timedelta(days=TOKEN_EXPIRE_DAYS)


def authenticate_user(db: Session, username: str, password: str) -> User | None:
    user = db.query(User).filter(User.username == username).first()
    if not user or not user.is_active:
        return None
    if not verify_password(password, user.password_salt, user.password_hash):
        return None
    return user


def get_current_user(
    db: Session = Depends(get_db),
    authorization: str | None = Header(default=None),
) -> User:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="请先登录")

    token_value = authorization.removeprefix("Bearer ").strip()
    token = db.query(AuthToken).filter(AuthToken.token == token_value).first()
    if not token or token.expires_at <= datetime.utcnow():
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="登录已失效，请重新登录")

    user = db.query(User).filter(User.id == token.user_id).first()
    if not user or not user.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="登录已失效，请重新登录")
    return user


def revoke_token(db: Session, token_value: str) -> None:
    token = db.query(AuthToken).filter(AuthToken.token == token_value).first()
    if token:
        db.delete(token)
        db.commit()
