from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database import get_db
from app.models.models import BusinessReformProposal, User, Vote, Comment, TeamMember
from app.schemas.schemas import (
    BusinessReformProposalCreate,
    BusinessReformProposalUpdate,
    BusinessReformProposalResponse,
    BusinessReformProposalDetailResponse,
    VoteCreate,
    VoteResponse,
    CommentCreate,
    CommentResponse,
    TeamMemberCreate,
    TeamMemberResponse
)
from app.auth_logic import get_current_user
from sqlalchemy import func, desc
import os
import logging

logger = logging.getLogger(__name__)
RELAXED_COMMENT_DELETE = os.getenv("RELAXED_COMMENT_DELETE", "true").lower() == "true"

router = APIRouter()

@router.post("/", response_model=BusinessReformProposalResponse)
def create_business_reform_proposal(
    proposal: BusinessReformProposalCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Create a new business reform proposal"""
    # Extract data and exclude plan_type field for database insertion
    proposal_data = proposal.dict()
    proposal_data.pop('plan_type', None)  # Remove plan_type as it's not a database field
    
    db_proposal = BusinessReformProposal(
        **proposal_data,
        creator_id=current_user.id
    )
    db.add(db_proposal)
    db.commit()
    db.refresh(db_proposal)
    
    # Automatically add creator as a team member (parity with BusinessPlan)
    creator_team_member = TeamMember(
        user_id=current_user.id,
        business_reform_proposal_id=db_proposal.id,
        role="creator"
    )
    db.add(creator_team_member)
    db.commit()
    
    # Add creator name for response
    db_proposal.creator_name = current_user.full_name
    
    return db_proposal

@router.get("/", response_model=List[BusinessReformProposalResponse])
def get_business_reform_proposals(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get all business reform proposals with vote counts"""
    proposals = db.query(BusinessReformProposal)\
        .join(User, BusinessReformProposal.creator_id == User.id)\
        .add_columns(User.full_name.label('creator_name'))\
        .offset(skip)\
        .limit(limit)\
        .all()
    
    result = []
    for proposal, creator_name in proposals:
        # Get vote count
        vote_count = db.query(func.count(Vote.id))\
            .filter(Vote.business_reform_proposal_id == proposal.id)\
            .scalar()
        
        proposal_dict = {
            **proposal.__dict__,
            'creator_name': creator_name,
            'vote_count': vote_count
        }
        result.append(BusinessReformProposalResponse(**proposal_dict))
    
    return result

@router.get("/{proposal_id}", response_model=BusinessReformProposalDetailResponse)
def get_business_reform_proposal(
    proposal_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get a specific business reform proposal with all details"""
    proposal = db.query(BusinessReformProposal)\
        .filter(BusinessReformProposal.id == proposal_id)\
        .first()
    
    if not proposal:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Business reform proposal not found"
        )
    
    # Get creator
    creator = db.query(User).filter(User.id == proposal.creator_id).first()
    
    # Get votes
    votes = db.query(Vote)\
        .filter(Vote.business_reform_proposal_id == proposal_id)\
        .all()
    
    # Get comments with users
    comments = db.query(Comment)\
        .join(User, Comment.user_id == User.id)\
        .filter(Comment.business_reform_proposal_id == proposal_id)\
        .order_by(desc(Comment.created_at))\
        .all()
    
    # Get team members
    team_members = db.query(TeamMember)\
        .join(User, TeamMember.user_id == User.id)\
        .filter(TeamMember.business_reform_proposal_id == proposal_id)\
        .all()
    
    # Build response
    proposal_dict = proposal.__dict__
    proposal_dict['creator'] = creator
    proposal_dict['votes'] = votes
    proposal_dict['comments'] = comments
    proposal_dict['team_members'] = team_members
    proposal_dict['creator_name'] = creator.full_name if creator else None
    proposal_dict['vote_count'] = len(votes)
    
    return BusinessReformProposalDetailResponse(**proposal_dict)

@router.put("/{proposal_id}", response_model=BusinessReformProposalResponse)
def update_business_reform_proposal(
    proposal_id: int,
    proposal_update: BusinessReformProposalUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Update a business reform proposal"""
    db_proposal = db.query(BusinessReformProposal)\
        .filter(BusinessReformProposal.id == proposal_id)\
        .first()
    
    if not db_proposal:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Business reform proposal not found"
        )
    
    # Check if user is the creator
    if db_proposal.creator_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to update this proposal"
        )
    
    # Update fields
    update_data = proposal_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_proposal, field, value)
    
    db.commit()
    db.refresh(db_proposal)
    
    # Add creator name for response
    db_proposal.creator_name = current_user.full_name
    
    return db_proposal

@router.delete("/{proposal_id}")
def delete_business_reform_proposal(
    proposal_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Delete a business reform proposal"""
    db_proposal = db.query(BusinessReformProposal)\
        .filter(BusinessReformProposal.id == proposal_id)\
        .first()
    
    if not db_proposal:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Business reform proposal not found"
        )
    
    # Check if user is the creator or admin
    if db_proposal.creator_id != current_user.id and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to delete this proposal"
        )
    
    db.delete(db_proposal)
    db.commit()
    
    return {"message": "Business reform proposal deleted successfully"}

@router.post("/{proposal_id}/vote", response_model=VoteResponse)
def vote_business_reform_proposal(
    proposal_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Vote for a business reform proposal"""
    # Check if proposal exists
    proposal = db.query(BusinessReformProposal)\
        .filter(BusinessReformProposal.id == proposal_id)\
        .first()
    
    if not proposal:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Business reform proposal not found"
        )
    
    # Check if user already voted
    existing_vote = db.query(Vote)\
        .filter(
            Vote.business_reform_proposal_id == proposal_id,
            Vote.user_id == current_user.id
        )\
        .first()
    
    if existing_vote:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You have already voted for this proposal"
        )
    
    # Create vote
    vote = Vote(
        business_reform_proposal_id=proposal_id,
        user_id=current_user.id
    )
    db.add(vote)
    db.commit()
    db.refresh(vote)
    
    return vote

@router.delete("/{proposal_id}/vote")
def unvote_business_reform_proposal(
    proposal_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Remove vote from a business reform proposal"""
    vote = db.query(Vote)\
        .filter(
            Vote.business_reform_proposal_id == proposal_id,
            Vote.user_id == current_user.id
        )\
        .first()
    
    if not vote:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Vote not found"
        )
    
    db.delete(vote)
    db.commit()
    
    return {"message": "Vote removed successfully"}

@router.post("/{proposal_id}/comments", response_model=CommentResponse)
def create_comment(
    proposal_id: int,
    comment: CommentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Add a comment to a business reform proposal"""
    # Check if proposal exists
    proposal = db.query(BusinessReformProposal)\
        .filter(BusinessReformProposal.id == proposal_id)\
        .first()
    
    if not proposal:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Business reform proposal not found"
        )
    
    # Create comment
    db_comment = Comment(
        content=comment.content,
        business_reform_proposal_id=proposal_id,
        user_id=current_user.id
    )
    db.add(db_comment)
    db.commit()
    db.refresh(db_comment)
    
    # Add user info for response
    db_comment.user = current_user
    
    return db_comment

@router.delete("/{proposal_id}/comments/{comment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_comment(
    proposal_id: int,
    comment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Delete a comment on a Business Reform Proposal (only by comment author or admin)
    - Strictly targets comments belonging to the given BRP.
    - If RELAXED_COMMENT_DELETE=true, tries a fallback by comment ID for legacy/mismatch cases.
    """
    # Strict match on proposal
    comment = (
        db.query(Comment)
        .filter(
            Comment.id == comment_id,
            Comment.business_reform_proposal_id == proposal_id
        )
        .first()
    )

    # Optional relaxed fallback for legacy/mismatch data
    if not comment and RELAXED_COMMENT_DELETE:
        fallback = db.query(Comment).filter(Comment.id == comment_id).first()
        if fallback:
            logger.warning(
                f"BRP delete_comment: comment_id={comment_id} not matched with proposal_id={proposal_id}. "
                f"Found BRP id={getattr(fallback, 'business_reform_proposal_id', None)}. "
                f"Proceeding due to RELAXED_COMMENT_DELETE."
            )
            comment = fallback

    if not comment:
        raise HTTPException(status_code=404, detail="Comment not found")

    # Ensure this is a BRP comment (avoid deleting BP/PoC comments here)
    if comment.business_reform_proposal_id is None:
        raise HTTPException(status_code=404, detail="Comment not found for this proposal")

    # If relaxed mode is OFF and BRP id mismatched, block deletion
    if comment.business_reform_proposal_id != proposal_id and not RELAXED_COMMENT_DELETE:
        raise HTTPException(status_code=404, detail="Comment not found for this proposal")

    # 権限チェック（コメント作成者または管理者のみ）
    try:
        is_admin = getattr(current_user, "role", None) == "admin"
    except Exception:
        is_admin = False

    if comment.user_id != current_user.id and not is_admin:
        raise HTTPException(status_code=403, detail="Not authorized to delete this comment")

    db.delete(comment)
    db.commit()
    return None

@router.post("/{proposal_id}/team", response_model=TeamMemberResponse)
def join_team(
    proposal_id: int,
    team_member: TeamMemberCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Join a business reform proposal team"""
    # Check if proposal exists
    proposal = db.query(BusinessReformProposal)\
        .filter(BusinessReformProposal.id == proposal_id)\
        .first()
    
    if not proposal:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Business reform proposal not found"
        )
    
    # Check if user is already a team member
    existing_member = db.query(TeamMember)\
        .filter(
            TeamMember.business_reform_proposal_id == proposal_id,
            TeamMember.user_id == current_user.id
        )\
        .first()
    
    if existing_member:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You are already a team member"
        )
    
    # Create team membership
    db_team_member = TeamMember(
        business_reform_proposal_id=proposal_id,
        user_id=current_user.id,
        role=team_member.role
    )
    db.add(db_team_member)
    db.commit()
    db.refresh(db_team_member)
    
    # Add user info for response
    db_team_member.user = current_user
    
    return db_team_member

@router.get("/{proposal_id}/team", response_model=List[TeamMemberResponse])
def get_team(
    proposal_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get all team members for a business reform proposal
    """
    members = (
        db.query(TeamMember)
        .filter(TeamMember.business_reform_proposal_id == proposal_id)
        .all()
    )
    return members

@router.get("/{proposal_id}/user-vote", response_model=bool)
def check_user_vote(
    proposal_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Check if the current user has voted for a business reform proposal
    """
    vote = (
        db.query(Vote)
        .filter(
            Vote.business_reform_proposal_id == proposal_id,
            Vote.user_id == current_user.id
        )
        .first()
    )
    return vote is not None

@router.delete("/{proposal_id}/team")
def leave_team(
    proposal_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Leave a business reform proposal team"""
    team_member = db.query(TeamMember)\
        .filter(
            TeamMember.business_reform_proposal_id == proposal_id,
            TeamMember.user_id == current_user.id
        )\
        .first()
    
    if not team_member:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Team membership not found"
        )
    
    db.delete(team_member)
    db.commit()
    
    return {"message": "Left team successfully"}
