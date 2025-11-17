from fastapi import APIRouter, Depends, HTTPException, status, Query, BackgroundTasks
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from app.database import get_db
from app.models.models import PoCPlan, TeamMember, User, Notification, BusinessPlan, BusinessReformProposal, Comment, Vote
from app.schemas.schemas import (
    PoCPlanCreate, 
    PoCPlanResponse, 
    PoCPlanUpdate, 
    PoCPlanDetailResponse,
    TeamMemberCreate,
    TeamMemberResponse,
    CommentCreate,
    CommentResponse,
    VoteCreate,
    VoteResponse
)
from app.auth_logic import get_current_active_user, get_current_admin_user
from app.websocket_manager import manager
from app.services import mailer
import os
import json

router = APIRouter()

@router.post("/", response_model=PoCPlanResponse)
def create_poc_plan(
    poc_plan: PoCPlanCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Create a new PoC plan
    """
    # Validate parent plan references
    if poc_plan.business_plan_id and poc_plan.business_reform_proposal_id:
        raise HTTPException(status_code=400, detail="Cannot specify both business_plan_id and business_reform_proposal_id")
    
    # If business_plan_id is provided, check if it exists (selection status is not required)
    if poc_plan.business_plan_id:
        business_plan = db.query(BusinessPlan).filter(BusinessPlan.id == poc_plan.business_plan_id).first()
        if not business_plan:
            raise HTTPException(status_code=404, detail="Business plan not found")
        # Allow using business plans regardless of selection status
    
    # If business_reform_proposal_id is provided, check if it exists
    if poc_plan.business_reform_proposal_id:
        business_reform_proposal = db.query(BusinessReformProposal).filter(BusinessReformProposal.id == poc_plan.business_reform_proposal_id).first()
        if not business_reform_proposal:
            raise HTTPException(status_code=404, detail="Business reform proposal not found")
        # Business reform proposals don't need to be "selected" - they can be used directly
    
    db_poc_plan = PoCPlan(
        **poc_plan.dict(),
        creator_id=current_user.id,
        creator_name=current_user.full_name
    )
    db.add(db_poc_plan)
    db.commit()
    db.refresh(db_poc_plan)
    
    # Automatically add creator as a team member
    team_member = TeamMember(
        user_id=current_user.id,
        poc_plan_id=db_poc_plan.id,
        role="creator"
    )
    db.add(team_member)
    db.commit()
    
    return db_poc_plan

@router.get("/", response_model=List[PoCPlanDetailResponse])
def read_poc_plans(
    skip: int = 0,
    limit: int = 100,
    search: Optional[str] = None,
    technical_only: Optional[bool] = None,
    business_plan_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Get all PoC plans with optional filters
    """
    query = db.query(PoCPlan)
    
    if search:
        search_term = f"%{search}%"
        query = query.filter(
            (PoCPlan.title.ilike(search_term)) |
            (PoCPlan.description.ilike(search_term))
        )
    
    if technical_only is not None:
        query = query.filter(PoCPlan.is_technical_only == technical_only)
    
    if business_plan_id:
        query = query.filter(PoCPlan.business_plan_id == business_plan_id)
    
    poc_plans = query.offset(skip).limit(limit).all()
    
    # Add team member count and vote count to each PoC plan
    for plan in poc_plans:
        plan.team_member_count = db.query(TeamMember).filter(TeamMember.poc_plan_id == plan.id).count()
        plan.vote_count = db.query(Vote).filter(Vote.poc_plan_id == plan.id).count()
    
    return poc_plans

@router.get("/{poc_plan_id}", response_model=PoCPlanDetailResponse)
def read_poc_plan(
    poc_plan_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Get a specific PoC plan by ID
    """
    poc_plan = db.query(PoCPlan).filter(PoCPlan.id == poc_plan_id).first()
    if poc_plan is None:
        raise HTTPException(status_code=404, detail="PoC plan not found")
    
    # Add team member count and vote count
    poc_plan.team_member_count = db.query(TeamMember).filter(TeamMember.poc_plan_id == poc_plan.id).count()
    poc_plan.vote_count = db.query(Vote).filter(Vote.poc_plan_id == poc_plan.id).count()
    
    return poc_plan

@router.put("/{poc_plan_id}", response_model=PoCPlanResponse)
def update_poc_plan(
    poc_plan_id: int,
    poc_plan_update: PoCPlanUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Update a PoC plan
    """
    db_poc_plan = db.query(PoCPlan).filter(PoCPlan.id == poc_plan_id).first()
    if db_poc_plan is None:
        raise HTTPException(status_code=404, detail="PoC plan not found")
    
    # Check if user is the creator or an admin
    if db_poc_plan.creator_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized to update this PoC plan")
    
    # Validate parent plan references if being updated
    update_data = poc_plan_update.dict(exclude_unset=True)
    if update_data.get('business_plan_id') and update_data.get('business_reform_proposal_id'):
        raise HTTPException(status_code=400, detail="Cannot specify both business_plan_id and business_reform_proposal_id")
    
    # If business_plan_id is being updated, check if it exists (selection status is not required)
    if poc_plan_update.business_plan_id:
        business_plan = db.query(BusinessPlan).filter(BusinessPlan.id == poc_plan_update.business_plan_id).first()
        if not business_plan:
            raise HTTPException(status_code=404, detail="Business plan not found")
        # Allow using business plans regardless of selection status
    
    # If business_reform_proposal_id is being updated, check if it exists
    if poc_plan_update.business_reform_proposal_id:
        business_reform_proposal = db.query(BusinessReformProposal).filter(BusinessReformProposal.id == poc_plan_update.business_reform_proposal_id).first()
        if not business_reform_proposal:
            raise HTTPException(status_code=404, detail="Business reform proposal not found")
    
    # Update PoC plan fields
    for field, value in poc_plan_update.dict(exclude_unset=True).items():
        if value is not None:
            setattr(db_poc_plan, field, value)
    
    db.commit()
    db.refresh(db_poc_plan)
    return db_poc_plan

@router.delete("/{poc_plan_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_poc_plan(
    poc_plan_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Delete a PoC plan
    """
    db_poc_plan = db.query(PoCPlan).filter(PoCPlan.id == poc_plan_id).first()
    if db_poc_plan is None:
        raise HTTPException(status_code=404, detail="PoC plan not found")
    
    # Check if user is the creator or an admin
    if db_poc_plan.creator_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized to delete this PoC plan")
    
    db.delete(db_poc_plan)
    db.commit()
    return None


# -----------------------------------------------------------------------------
# 投票機能
# -----------------------------------------------------------------------------
async def broadcast_vote_update(poc_plan_id: int, vote_count: int):
    """
    投票数が更新されたときに、WebSocket クライアントへ通知を行う
    """
    message = json.dumps({
        "type": "vote_update",
        "poc_plan_id": poc_plan_id,
        "vote_count": vote_count
    })
    await manager.broadcast(message)


@router.post("/{poc_plan_id}/vote", response_model=VoteResponse)
async def vote_for_poc_plan(
    poc_plan_id: int,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Vote for a PoC plan
    """
    plan = (
        db.query(PoCPlan)
        .filter(PoCPlan.id == poc_plan_id)
        .first()
    )
    if not plan:
        raise HTTPException(status_code=404, detail="PoC plan not found")

    existing = (
        db.query(Vote)
        .filter(
            Vote.user_id == current_user.id,
            Vote.poc_plan_id == poc_plan_id
        )
        .first()
    )
    if existing:
        raise HTTPException(status_code=400, detail="Already voted")

    vote = Vote(user_id=current_user.id, poc_plan_id=poc_plan_id)
    db.add(vote)

    notification = Notification(
        user_id=plan.creator_id,
        title="New Vote",
        message=f"{current_user.full_name} voted for your PoC plan: {plan.title}",
        notification_type="vote",
        related_id=poc_plan_id
    )
    db.add(notification)

    db.commit()
    db.refresh(vote)

    # Real-time targeted notification to plan owner
    payload = {
        "type": "new_notification",
        "notification_data": {
            "id": notification.id,
            "title": notification.title,
            "message": notification.message,
            "is_read": notification.is_read,
            "created_at": notification.created_at.isoformat(),
            "notification_type": notification.notification_type,
            "related_id": notification.related_id,
            "applicant_id": current_user.id,
            "applicant_name": current_user.full_name
        }
    }
    await manager.send_notification_to_user(plan.creator_id, payload)

    # Email notification to plan owner
    base_url = os.getenv("FRONTEND_BASE_URL", "https://localhost")
    detail_url = f"{base_url}/poc-plans/{poc_plan_id}"
    owner = db.query(User).filter(User.id == plan.creator_id).first()
    if owner and owner.email:
        subject = "New Vote on your PoC Plan"
        html = mailer.render_notify_vote(plan.title, current_user.full_name, detail_url)
        try:
            background_tasks.add_task(mailer.send_email, owner.email, subject, html)
        except Exception:
            import asyncio
            asyncio.create_task(mailer.send_email(owner.email, subject, html))

    new_count = (
        db.query(Vote)
        .filter(Vote.poc_plan_id == poc_plan_id)
        .count()
    )
    background_tasks.add_task(broadcast_vote_update, poc_plan_id, new_count)

    return vote


@router.delete("/{poc_plan_id}/vote", status_code=status.HTTP_204_NO_CONTENT)
def remove_vote_from_poc_plan(
    poc_plan_id: int,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Remove vote from a PoC plan
    """
    plan = (
        db.query(PoCPlan)
        .filter(PoCPlan.id == poc_plan_id)
        .first()
    )
    if not plan:
        raise HTTPException(status_code=404, detail="PoC plan not found")

    vote = (
        db.query(Vote)
        .filter(
            Vote.user_id == current_user.id,
            Vote.poc_plan_id == poc_plan_id
        )
        .first()
    )
    if not vote:
        raise HTTPException(status_code=400, detail="You have not voted")

    db.delete(vote)
    db.commit()

    new_count = (
        db.query(Vote)
        .filter(Vote.poc_plan_id == poc_plan_id)
        .count()
    )
    background_tasks.add_task(broadcast_vote_update, poc_plan_id, new_count)

    return None


@router.get("/{poc_plan_id}/user-vote", response_model=bool)
def check_user_vote(
    poc_plan_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Check if the current user has voted for a specific PoC plan
    """
    plan = (
        db.query(PoCPlan)
        .filter(PoCPlan.id == poc_plan_id)
        .first()
    )
    if not plan:
        raise HTTPException(status_code=404, detail="PoC plan not found")
    vote = (
        db.query(Vote)
        .filter(
            Vote.user_id == current_user.id,
            Vote.poc_plan_id == poc_plan_id
        )
        .first()
    )
    return vote is not None


@router.get("/{poc_plan_id}/votes", response_model=List[VoteResponse])
def get_poc_plan_votes(
    poc_plan_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    """
    Get all votes for a PoC plan (admin only)
    """
    plan = (
        db.query(PoCPlan)
        .filter(PoCPlan.id == poc_plan_id)
        .first()
    )
    if not plan:
        raise HTTPException(status_code=404, detail="PoC plan not found")
    return (
        db.query(Vote)
        .filter(Vote.poc_plan_id == poc_plan_id)
        .all()
    )


# -----------------------------------------------------------------------------
# コメント機能
# -----------------------------------------------------------------------------
@router.post("/{poc_plan_id}/comments", response_model=CommentResponse)
def create_comment(
    poc_plan_id: int,
    comment: CommentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Create a comment for a PoC plan
    """
    # PoCプランの存在確認
    poc_plan = (
        db.query(PoCPlan)
        .filter(PoCPlan.id == poc_plan_id)
        .first()
    )
    if not poc_plan:
        raise HTTPException(status_code=404, detail="PoC plan not found")

    # コメント作成
    db_comment = Comment(
        content=comment.content,
        user_id=current_user.id,
        poc_plan_id=poc_plan_id
    )
    db.add(db_comment)
    db.commit()
    db.refresh(db_comment)

    # 通知作成（自分のプランでない場合）
    if poc_plan.creator_id != current_user.id:
        notification = Notification(
            user_id=poc_plan.creator_id,
            title="新しいコメント",
            message=f"{current_user.full_name}さんがあなたのPoCプラン「{poc_plan.title}」にコメントしました。",
            notification_type="comment",
            related_id=poc_plan_id
        )
        db.add(notification)
        db.commit()

    return db_comment


@router.get("/{poc_plan_id}/comments", response_model=List[CommentResponse])
def get_comments(
    poc_plan_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Get all comments for a PoC plan
    """
    # PoCプランの存在確認
    poc_plan = (
        db.query(PoCPlan)
        .filter(PoCPlan.id == poc_plan_id)
        .first()
    )
    if not poc_plan:
        raise HTTPException(status_code=404, detail="PoC plan not found")

    comments = (
        db.query(Comment)
        .filter(Comment.poc_plan_id == poc_plan_id)
        .order_by(Comment.created_at.desc())
        .all()
    )
    return comments


@router.delete("/{poc_plan_id}/comments/{comment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_comment(
    poc_plan_id: int,
    comment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Delete a comment (only by comment author or admin)
    """
    comment = (
        db.query(Comment)
        .filter(
            Comment.id == comment_id,
            Comment.poc_plan_id == poc_plan_id
        )
        .first()
    )
    if not comment:
        raise HTTPException(status_code=404, detail="Comment not found")

    # 権限チェック（コメント作成者または管理者のみ）
    if comment.user_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized to delete this comment")

    db.delete(comment)
    db.commit()
    return None

@router.post("/{poc_plan_id}/team", response_model=TeamMemberResponse)
async def join_poc_team(
    poc_plan_id: int,
    team_member: TeamMemberCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Join a PoC team
    """
    # Check if PoC plan exists
    poc_plan = db.query(PoCPlan).filter(PoCPlan.id == poc_plan_id).first()
    if poc_plan is None:
        raise HTTPException(status_code=404, detail="PoC plan not found")
    
    # Check if user is already a team member
    existing_member = db.query(TeamMember).filter(
        TeamMember.user_id == current_user.id,
        TeamMember.poc_plan_id == poc_plan_id
    ).first()
    
    if existing_member:
        raise HTTPException(status_code=400, detail="You are already a member of this team")
    
    # Create new team member
    db_team_member = TeamMember(
        user_id=current_user.id,
        poc_plan_id=poc_plan_id,
        role=team_member.role
    )
    db.add(db_team_member)
    
    # Create notification for PoC plan creator
    notification = Notification(
        user_id=poc_plan.creator_id,
        title="New Team Member",
        message=f"{current_user.full_name} joined your PoC team for: {poc_plan.title}",
        notification_type="team_join",
        related_id=poc_plan_id
    )
    db.add(notification)
    
    db.commit()
    db.refresh(db_team_member)

    # Real-time targeted notification to plan owner
    payload = {
        "type": "new_notification",
        "notification_data": {
            "title": notification.title,
            "message": notification.message,
            "is_read": notification.is_read,
            "created_at": notification.created_at.isoformat(),
            "notification_type": notification.notification_type,
            "related_id": notification.related_id,
            "applicant_id": current_user.id,
            "applicant_name": current_user.full_name
        }
    }
    await manager.send_notification_to_user(poc_plan.creator_id, payload)

    # Email notification to plan owner
    base_url = os.getenv("FRONTEND_BASE_URL", "https://localhost")
    detail_url = f"{base_url}/poc-plans/{poc_plan_id}"
    owner = db.query(User).filter(User.id == poc_plan.creator_id).first()
    if owner and owner.email:
        subject = "New Team Member joined your PoC Plan"
        html = mailer.render_notify_team_join(poc_plan.title, current_user.full_name, detail_url)
        try:
            import asyncio
            asyncio.create_task(mailer.send_email(owner.email, subject, html))
        except Exception:
            pass

    return db_team_member

@router.delete("/{poc_plan_id}/team", status_code=status.HTTP_204_NO_CONTENT)
def leave_poc_team(
    poc_plan_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Leave a PoC team
    """
    # Check if PoC plan exists
    poc_plan = db.query(PoCPlan).filter(PoCPlan.id == poc_plan_id).first()
    if poc_plan is None:
        raise HTTPException(status_code=404, detail="PoC plan not found")
    
    # Check if user is a team member
    team_member = db.query(TeamMember).filter(
        TeamMember.user_id == current_user.id,
        TeamMember.poc_plan_id == poc_plan_id
    ).first()
    
    if not team_member:
        raise HTTPException(status_code=400, detail="You are not a member of this team")
    
    # Don't allow the creator to leave
    if team_member.role == "creator":
        raise HTTPException(status_code=400, detail="As the creator, you cannot leave the team")
    
    db.delete(team_member)
    
    # Create notification for PoC plan creator
    if current_user.id != poc_plan.creator_id:
        notification = Notification(
            user_id=poc_plan.creator_id,
            title="Team Member Left",
            message=f"{current_user.full_name} left your PoC team for: {poc_plan.title}",
            notification_type="team_leave",
            related_id=poc_plan_id
        )
        db.add(notification)
    
    db.commit()
    return None

@router.get("/{poc_plan_id}/team", response_model=List[TeamMemberResponse])
def get_poc_team_members(
    poc_plan_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Get all team members for a PoC plan
    """
    # Check if PoC plan exists
    poc_plan = db.query(PoCPlan).filter(PoCPlan.id == poc_plan_id).first()
    if poc_plan is None:
        raise HTTPException(status_code=404, detail="PoC plan not found")
    
    team_members = db.query(TeamMember).filter(TeamMember.poc_plan_id == poc_plan_id).all()
    return team_members

@router.delete("/{poc_plan_id}/team/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_team_member(
    poc_plan_id: int,
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Remove a team member (creator or admin only)
    """
    # Check if PoC plan exists
    poc_plan = db.query(PoCPlan).filter(PoCPlan.id == poc_plan_id).first()
    if poc_plan is None:
        raise HTTPException(status_code=404, detail="PoC plan not found")
    
    # Check if user is the creator or an admin
    if poc_plan.creator_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized to remove team members")
    
    # Check if user is a team member
    team_member = db.query(TeamMember).filter(
        TeamMember.user_id == user_id,
        TeamMember.poc_plan_id == poc_plan_id
    ).first()
    
    if not team_member:
        raise HTTPException(status_code=404, detail="User is not a member of this team")
    
    # Don't allow removing the creator
    if team_member.role == "creator":
        raise HTTPException(status_code=400, detail="Cannot remove the creator from the team")
    
    db.delete(team_member)
    
    # Create notification for removed user
    notification = Notification(
        user_id=user_id,
        title="Removed from Team",
        message=f"You have been removed from the PoC team for: {poc_plan.title}",
        notification_type="team_remove",
        related_id=poc_plan_id
    )
    db.add(notification)
    
    db.commit()
    return None
