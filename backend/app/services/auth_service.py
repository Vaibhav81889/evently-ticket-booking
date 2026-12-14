import secrets
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException, status
from sqlalchemy import func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.security import create_access_token, hash_password, verify_password
from app.models.otp import OTPCode
from app.models.user import User
from app.schemas.auth import (
    ForgotPasswordResetRequest,
    ForgotPasswordSendOtpRequest,
    LoginRequest,
    RegisterRequest,
    SignupSendOtpRequest,
    SignupVerifyRequest,
)
from app.services.email_service import send_otp_email

OTP_TTL_SECONDS = 300
MAX_OTP_ATTEMPTS = 5


def register_user(db: Session, payload: RegisterRequest) -> User:
    """Create a new regular user account with a hashed password."""
    existing = db.execute(
        select(User).where(func.lower(User.email) == payload.email)
    ).scalar_one_or_none()
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = User(
        name=payload.name,
        email=payload.email,
        password_hash=hash_password(payload.password),
        role="user",
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        ) from exc

    db.refresh(user)
    return user


def login_user(db: Session, payload: LoginRequest) -> dict:
    """Authenticate credentials and return a JWT access token and user."""
    user = db.execute(
        select(User).where(func.lower(User.email) == payload.email)
    ).scalar_one_or_none()

    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    access_token = create_access_token(user_id=user.id, role=user.role)
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user,
    }


def _issue_otp(db: Session, *, email: str, purpose: str) -> dict:
    db.execute(
        update(OTPCode)
        .where(
            func.lower(OTPCode.email) == email,
            OTPCode.purpose == purpose,
            OTPCode.is_used.is_(False),
        )
        .values(is_used=True)
    )

    otp_code = f"{secrets.randbelow(1_000_000):06d}"
    otp_record = OTPCode(
        email=email,
        code_hash=hash_password(otp_code),
        purpose=purpose,
        expires_at=datetime.now(timezone.utc) + timedelta(seconds=OTP_TTL_SECONDS),
        attempts=0,
        is_used=False,
    )
    db.add(otp_record)
    db.commit()

    sent = send_otp_email(to_email=email, otp_code=otp_code, purpose=purpose)
    return {
        "message": "OTP sent successfully",
        "expires_in_seconds": OTP_TTL_SECONDS,
        "demo_otp": None if sent else otp_code,
    }


def _verify_and_consume_otp(
    db: Session, *, email: str, purpose: str, otp: str
) -> None:
    record = db.execute(
        select(OTPCode)
        .where(
            func.lower(OTPCode.email) == email,
            OTPCode.purpose == purpose,
            OTPCode.is_used.is_(False),
        )
        .order_by(OTPCode.created_at.desc(), OTPCode.id.desc())
    ).scalar_one_or_none()

    if record is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired OTP.",
        )

    expires_at = (
        record.expires_at
        if record.expires_at.tzinfo is not None
        else record.expires_at.replace(tzinfo=timezone.utc)
    )
    if expires_at <= datetime.now(timezone.utc):
        record.is_used = True
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="OTP has expired. Please request a new one.",
        )

    if record.attempts >= MAX_OTP_ATTEMPTS:
        record.is_used = True
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Too many failed attempts. Please request a new OTP.",
        )

    if not verify_password(otp, record.code_hash):
        record.attempts += 1
        if record.attempts >= MAX_OTP_ATTEMPTS:
            record.is_used = True
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid OTP code.",
        )

    record.is_used = True
    db.flush()


def signup_send_otp(db: Session, payload: SignupSendOtpRequest) -> dict:
    """Validate signup email availability and issue a 5-minute signup OTP."""
    existing = db.execute(
        select(User).where(func.lower(User.email) == payload.email)
    ).scalar_one_or_none()
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )
    return _issue_otp(db, email=payload.email, purpose="signup")


def signup_verify_otp(db: Session, payload: SignupVerifyRequest) -> dict:
    """Verify signup OTP, create the user, and return JWT + user metadata."""
    existing = db.execute(
        select(User).where(func.lower(User.email) == payload.email)
    ).scalar_one_or_none()
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    _verify_and_consume_otp(
        db, email=payload.email, purpose="signup", otp=payload.otp
    )

    user = User(
        name=payload.name,
        email=payload.email,
        password_hash=hash_password(payload.password),
        role="user",
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        ) from exc

    db.refresh(user)
    access_token = create_access_token(user_id=user.id, role=user.role)
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user,
    }


def forgot_password_send_otp(
    db: Session, payload: ForgotPasswordSendOtpRequest
) -> dict:
    """Issue a 5-minute password reset OTP for an existing user email."""
    user = db.execute(
        select(User).where(func.lower(User.email) == payload.email)
    ).scalar_one_or_none()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No account found with this email",
        )
    return _issue_otp(db, email=payload.email, purpose="reset")


def forgot_password_reset(
    db: Session, payload: ForgotPasswordResetRequest
) -> dict:
    """Verify reset OTP and update the user's password hash."""
    user = db.execute(
        select(User).where(func.lower(User.email) == payload.email)
    ).scalar_one_or_none()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No account found with this email",
        )

    _verify_and_consume_otp(
        db, email=payload.email, purpose="reset", otp=payload.otp
    )

    user.password_hash = hash_password(payload.new_password)
    db.commit()
    return {"message": "Password updated successfully"}
