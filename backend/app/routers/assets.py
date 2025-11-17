from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models.models import Asset, AssetRelation
from app.schemas.schemas import (
    AssetCreate,
    AssetUpdate,
    AssetResponse,
    AssetDetailResponse,
    AssetRelationCreate,
    AssetRelationResponse,
)
from app.auth_logic import get_current_active_user, get_current_admin_user

router = APIRouter(tags=["assets"])

# 一覧取得
@router.get("/", response_model=List[AssetDetailResponse])
def read_assets(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user)
):
    assets = db.query(Asset).offset(skip).limit(limit).all()
    for asset in assets:
        asset.related_assets = db.query(AssetRelation).filter(AssetRelation.asset_id == asset.id).all()
        asset.related_to_assets = db.query(AssetRelation).filter(AssetRelation.related_asset_id == asset.id).all()
    return assets

# 詳細取得
@router.get("/{asset_id}", response_model=AssetDetailResponse)
def read_asset(
    asset_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user)
):
    asset = db.query(Asset).filter(Asset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    asset.related_assets = db.query(AssetRelation).filter(AssetRelation.asset_id == asset.id).all()
    asset.related_to_assets = db.query(AssetRelation).filter(AssetRelation.related_asset_id == asset.id).all()
    return asset

# 作成
@router.post("/", response_model=AssetResponse, status_code=status.HTTP_201_CREATED)
def create_asset(
    asset: AssetCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user)
):
    db_asset = Asset(**asset.dict())
    db.add(db_asset)
    db.commit()
    db.refresh(db_asset)
    return db_asset

# 更新
@router.put("/{asset_id}", response_model=AssetResponse)
def update_asset(
    asset_id: int,
    update: AssetUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user)
):
    db_asset = db.query(Asset).filter(Asset.id == asset_id).first()
    if not db_asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    for field, value in update.dict(exclude_unset=True).items():
        setattr(db_asset, field, value)
    db.commit()
    db.refresh(db_asset)
    return db_asset

# 削除
@router.delete("/{asset_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_asset(
    asset_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user)
):
    db_asset = db.query(Asset).filter(Asset.id == asset_id).first()
    if not db_asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    db.delete(db_asset)
    db.commit()
    return None

# 関連アセット追加
@router.post("/relations/", response_model=AssetRelationResponse, status_code=status.HTTP_201_CREATED)
def create_asset_relation(
    relation: AssetRelationCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user)
):
    db_relation = AssetRelation(**relation.dict())
    db.add(db_relation)
    db.commit()
    db.refresh(db_relation)
    return db_relation

# 関連アセット削除
@router.delete("/relations/{relation_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_asset_relation(
    relation_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user)
):
    db_relation = db.query(AssetRelation).filter(AssetRelation.id == relation_id).first()
    if not db_relation:
        raise HTTPException(status_code=404, detail="Relation not found")
    db.delete(db_relation)
    db.commit()
    return None
