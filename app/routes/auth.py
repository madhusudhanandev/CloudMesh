from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from .. import auth, models, schemas
from ..database import get_db

router = APIRouter(tags=["auth"])


@router.post("/register", response_model=schemas.UserOut, status_code=status.HTTP_201_CREATED)
def register(user_in: schemas.UserCreate, db: Session = Depends(get_db)):
    existing = (
        db.query(models.User)
        .filter((models.User.username == user_in.username) | (models.User.email == user_in.email))
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username or email already registered",
        )

    user = models.User(
        username=user_in.username,
        email=user_in.email,
        hashed_password=auth.hash_password(user_in.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.post("/login", response_model=schemas.LoginResponse)
def login(credentials: schemas.LoginRequest, db: Session = Depends(get_db)):
    """Authenticate user with username and password, returning JWT access token directly (OTP commented out)."""
    user = db.query(models.User).filter(models.User.username == credentials.username).first()
    if user is None or not auth.verify_password(credentials.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password",
        )

    # Simulated OTP / MFA (commented out as requested):
    # otp_token, _otp_code = auth.generate_otp(user.username)
    # return schemas.LoginResponse(
    #     message="Password verified. Check the server console for your simulated OTP, then call /verify-otp.",
    #     otp_token=otp_token,
    # )

    access_token = auth.create_access_token({"sub": user.username})
    return schemas.LoginResponse(
        message="Login successful",
        access_token=access_token,
        token_type="bearer",
        otp_token="",
    )


# Simulated OTP verification route (commented out as requested):
# @router.post("/verify-otp", response_model=schemas.TokenResponse)
# def verify_otp(payload: schemas.OTPVerifyRequest):
#     """Step 2 of login: exchange the OTP for a JWT."""
#     try:
#         username = auth.verify_otp(payload.otp_token, payload.otp_code)
#     except ValueError as exc:
#         raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(exc))
#
#     access_token = auth.create_access_token({"sub": username})
#     return schemas.TokenResponse(access_token=access_token)
