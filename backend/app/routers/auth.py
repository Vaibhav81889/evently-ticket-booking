from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.schemas.auth import (
    ForgotPasswordResetRequest,
    ForgotPasswordSendOtpRequest,
    LoginRequest,
    MessageResponse,
    OtpSendResponse,
    RegisterRequest,
    SignupSendOtpRequest,
    SignupVerifyRequest,
    TokenResponse,
    UserResponse,
)
from app.services import auth_service

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> UserResponse:
    return auth_service.register_user(db, payload)


@router.post("/login", response_model=TokenResponse, status_code=status.HTTP_200_OK)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> TokenResponse:
    return auth_service.login_user(db, payload)


@router.get("/me", response_model=UserResponse, status_code=status.HTTP_200_OK)
def read_current_user(current_user: User = Depends(get_current_user)) -> UserResponse:
    return current_user


@router.post(
    "/signup/send-otp",
    response_model=OtpSendResponse,
    status_code=status.HTTP_200_OK,
)
def signup_send_otp(
    payload: SignupSendOtpRequest, db: Session = Depends(get_db)
) -> OtpSendResponse:
    return auth_service.signup_send_otp(db, payload)


@router.post(
    "/signup/verify",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
)
def signup_verify(
    payload: SignupVerifyRequest, db: Session = Depends(get_db)
) -> TokenResponse:
    return auth_service.signup_verify_otp(db, payload)


@router.post(
    "/forgot-password/send-otp",
    response_model=OtpSendResponse,
    status_code=status.HTTP_200_OK,
)
def forgot_password_send_otp(
    payload: ForgotPasswordSendOtpRequest, db: Session = Depends(get_db)
) -> OtpSendResponse:
    return auth_service.forgot_password_send_otp(db, payload)


@router.post(
    "/forgot-password/reset",
    response_model=MessageResponse,
    status_code=status.HTTP_200_OK,
)
def forgot_password_reset(
    payload: ForgotPasswordResetRequest, db: Session = Depends(get_db)
) -> MessageResponse:
    return auth_service.forgot_password_reset(db, payload)
