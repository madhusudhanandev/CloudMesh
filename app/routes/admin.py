from fastapi import APIRouter, Depends

from .. import auth, models, schemas

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/operations", response_model=schemas.AdminOperationsOut)
def operations_access(_admin: models.User = Depends(auth.get_current_admin)):
    """Admin-only placeholder until real monitoring sources are configured."""
    return {
        "status": "authorized",
        "message": "Infrastructure monitoring is not configured yet.",
    }
