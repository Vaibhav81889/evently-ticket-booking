import argparse
import os
import sys
from pathlib import Path

from sqlalchemy import func, select
from sqlalchemy.orm import Session

# Allow running directly as `python scripts/seed_admin.py` from backend/.
BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.database import Base, SessionLocal, engine
from app.core.security import hash_password
from app.models.user import User


def seed_admin(db: Session, *, name: str, email: str, password: str) -> User:
    """Create an admin user if one with the given email does not already exist."""
    normalized_email = email.strip().lower()
    cleaned_name = name.strip()

    existing = db.execute(
        select(User).where(func.lower(User.email) == normalized_email)
    ).scalar_one_or_none()
    if existing is not None:
        return existing

    admin = User(
        name=cleaned_name,
        email=normalized_email,
        password_hash=hash_password(password),
        role="admin",
    )
    db.add(admin)
    db.commit()
    db.refresh(admin)
    return admin


def main() -> None:
    parser = argparse.ArgumentParser(description="Seed an Evently admin user.")
    parser.add_argument(
        "--name",
        default=os.getenv("ADMIN_NAME", "Evently Admin"),
        help="Admin display name (default: ADMIN_NAME env var or 'Evently Admin').",
    )
    parser.add_argument(
        "--email",
        default=os.getenv("ADMIN_EMAIL", "admin@evently.local"),
        help="Admin email address (default: ADMIN_EMAIL env var or 'admin@evently.local').",
    )
    parser.add_argument(
        "--password",
        default=os.getenv("ADMIN_PASSWORD"),
        help="Admin password (default: ADMIN_PASSWORD env var).",
    )
    args = parser.parse_args()

    if not args.password or len(args.password) < 8:
        raise SystemExit(
            "Error: provide --password (or set ADMIN_PASSWORD) with at least 8 characters."
        )

    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        admin = seed_admin(db, name=args.name, email=args.email, password=args.password)
        print(f"Admin ready: id={admin.id}, email={admin.email}, role={admin.role}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
