from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from .. import auth, models, schemas
from ..database import get_db

router = APIRouter(prefix="/inventory", tags=["inventory"])


@router.post("", response_model=schemas.InventoryItemOut, status_code=status.HTTP_201_CREATED)
def create_item(
    item_in: schemas.InventoryItemCreate,
    db: Session = Depends(get_db),
    _username: str = Depends(auth.get_current_username),
):
    item = models.InventoryItem(**item_in.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.get("", response_model=list[schemas.InventoryItemOut])
def list_items(
    db: Session = Depends(get_db),
    _username: str = Depends(auth.get_current_username),
):
    return db.query(models.InventoryItem).all()


@router.get("/{item_id}", response_model=schemas.InventoryItemOut)
def get_item(
    item_id: int,
    db: Session = Depends(get_db),
    _username: str = Depends(auth.get_current_username),
):
    item = db.get(models.InventoryItem, item_id)
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Inventory item not found")
    return item


@router.put("/{item_id}", response_model=schemas.InventoryItemOut)
def update_item(
    item_id: int,
    item_in: schemas.InventoryItemUpdate,
    db: Session = Depends(get_db),
    _username: str = Depends(auth.get_current_username),
):
    item = db.get(models.InventoryItem, item_id)
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Inventory item not found")
    for field, value in item_in.model_dump().items():
        setattr(item, field, value)
    db.commit()
    db.refresh(item)
    return item


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_item(
    item_id: int,
    db: Session = Depends(get_db),
    _username: str = Depends(auth.get_current_username),
):
    item = db.get(models.InventoryItem, item_id)
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Inventory item not found")
    db.delete(item)
    db.commit()
    return None
