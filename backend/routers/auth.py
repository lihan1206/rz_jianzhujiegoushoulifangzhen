import logging

from fastapi import APIRouter, Depends, Header, HTTPException, status
from sqlalchemy.orm import Session

from database import get_db
from models import AuthToken
from schemas import AuthLoginRequest, AuthLoginResponse, AuthUserResponse
from security import authenticate_user, create_access_token, create_expiry, get_current_user, revoke_token

router = APIRouter(prefix="/api/auth", tags=["认证"])
logger = logging.getLogger(__name__)


@router.post("/login", response_model=AuthLoginResponse)
def login(payload: AuthLoginRequest, db: Session = Depends(get_db)):
    user = authenticate_user(db, payload.username, payload.password)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="用户名或密码错误")

    token_value = create_access_token()
    token = AuthToken(token=token_value, user_id=user.id, expires_at=create_expiry())
    db.add(token)
    db.commit()

    logger.info("用户登录成功 username=%s", user.username)
    return AuthLoginResponse(
        token=token_value,
        expires_at=token.expires_at,
        user=AuthUserResponse(
            id=user.id,
            username=user.username,
            display_name=user.display_name,
        ),
    )


@router.get("/me", response_model=AuthUserResponse)
def me(current_user=Depends(get_current_user)):
    return AuthUserResponse(
        id=current_user.id,
        username=current_user.username,
        display_name=current_user.display_name,
    )


@router.post("/logout")
def logout(
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
):
    if not authorization or not authorization.startswith("Bearer "):
        return {"message": "已退出登录"}
    revoke_token(db, authorization.removeprefix("Bearer ").strip())
    return {"message": "已退出登录"}
