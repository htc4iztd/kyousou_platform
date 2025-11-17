from pydantic import BaseModel, EmailStr, Field
from typing import List, Optional, Union
from datetime import datetime
from enum import Enum
from app.models.models import UserRole

# User role enum
class UserRole(str, Enum):
    USER = "user"
    ADMIN = "admin"

# Base schemas
class UserBase(BaseModel):
    email: EmailStr
    username: str
    full_name: str
    department: str

class BusinessPlanBase(BaseModel):
    title: str
    description: str
    problem_statement: str
    solution: str
    target_market: str
    business_model: str
    competition: str
    implementation_plan: str

class PoCPlanBase(BaseModel):
    title: str
    description: str
    technical_requirements: str
    implementation_details: str
    timeline: str
    resources_needed: str
    expected_outcomes: str
    business_plan_id: Optional[int] = None
    business_reform_proposal_id: Optional[int] = None
    is_technical_only: bool = False

class VoteBase(BaseModel):
    business_plan_id: Optional[int] = None
    poc_plan_id: Optional[int] = None
    business_reform_proposal_id: Optional[int] = None

class TeamMemberBase(BaseModel):
    poc_plan_id: Optional[int] = None
    business_plan_id: Optional[int] = None
    business_reform_proposal_id: Optional[int] = None
    role: str = "technical"  # Default role is technical

class NotificationBase(BaseModel):
    title: str
    message: str
    notification_type: str
    related_id: Optional[int] = None

class CommentBase(BaseModel):
    content: str
    business_plan_id: Optional[int] = None
    poc_plan_id: Optional[int] = None
    business_reform_proposal_id: Optional[int] = None

class BusinessReformProposalBase(BaseModel):
    plan_type: str = "business_reform_proposal"
    title: str
    description: str
    current_situation: str
    problem_analysis: str
    proposed_solution: str
    expected_benefits: str
    implementation_approach: str
    required_resources: str
    timeline: str
    risk_assessment: str
    success_metrics: str

# Create schemas
class UserCreate(UserBase):
    password: str
    role: UserRole

class BusinessPlanCreate(BusinessPlanBase):
    pass

class PoCPlanCreate(PoCPlanBase):
    pass

class VoteCreate(VoteBase):
    pass

class TeamMemberCreate(TeamMemberBase):
    pass

class NotificationCreate(NotificationBase):
    user_id: int

class CommentCreate(CommentBase):
    pass

class BusinessReformProposalCreate(BusinessReformProposalBase):
    pass

# Update schemas
class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    username: Optional[str] = None
    full_name: Optional[str] = None
    department: Optional[str] = None
    division: Optional[str] = None
    password: Optional[str] = None
    role: Optional[UserRole] = None
    is_active: Optional[bool] = None

class BusinessPlanUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    problem_statement: Optional[str] = None
    solution: Optional[str] = None
    target_market: Optional[str] = None
    business_model: Optional[str] = None
    competition: Optional[str] = None
    implementation_plan: Optional[str] = None
    is_selected: Optional[bool] = None

class PoCPlanUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    technical_requirements: Optional[str] = None
    implementation_details: Optional[str] = None
    timeline: Optional[str] = None
    resources_needed: Optional[str] = None
    expected_outcomes: Optional[str] = None
    business_plan_id: Optional[int] = None
    business_reform_proposal_id: Optional[int] = None
    is_technical_only: Optional[bool] = None

class NotificationUpdate(BaseModel):
    is_read: Optional[bool] = None

class BusinessReformProposalUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    current_situation: Optional[str] = None
    problem_analysis: Optional[str] = None
    proposed_solution: Optional[str] = None
    expected_benefits: Optional[str] = None
    implementation_approach: Optional[str] = None
    required_resources: Optional[str] = None
    timeline: Optional[str] = None
    risk_assessment: Optional[str] = None
    success_metrics: Optional[str] = None

# Response schemas
class UserResponse(UserBase):
    id: int
    role: UserRole
    is_active: bool
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class BusinessPlanResponse(BusinessPlanBase):
    id: int
    creator_id: int
    creator_name: Optional[str] = None
    is_selected: bool
    created_at: datetime
    updated_at: Optional[datetime] = None
    vote_count: Optional[int] = None

    class Config:
        from_attributes = True

class PoCPlanResponse(PoCPlanBase):
    id: int
    creator_id: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    team_member_count: Optional[int] = None
    vote_count: Optional[int] = None

    class Config:
        from_attributes = True

class VoteResponse(VoteBase):
    id: int
    user_id: int
    created_at: datetime

    class Config:
        from_attributes = True

class TeamMemberResponse(TeamMemberBase):
    id: int
    user_id: int
    created_at: datetime
    user: Optional[UserResponse] = None

    class Config:
        from_attributes = True

class NotificationResponse(NotificationBase):
    id: int
    user_id: int
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True

class CommentResponse(CommentBase):
    id: int
    user_id: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    user: UserResponse

    class Config:
        from_attributes = True

class BusinessReformProposalResponse(BusinessReformProposalBase):
    id: int
    creator_id: int
    creator_name: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    vote_count: Optional[int] = None

    class Config:
        from_attributes = True

# Detailed response schemas with relationships
class BusinessPlanDetailResponse(BusinessPlanResponse):
    creator: UserResponse
    votes: List[VoteResponse] = []
    poc_plans: List[PoCPlanResponse] = []
    comments: List[CommentResponse] = []
    team_members: List[TeamMemberResponse] = []

    class Config:
        from_attributes = True

class PoCPlanDetailResponse(PoCPlanResponse):
    creator: UserResponse
    business_plan: Optional[BusinessPlanResponse] = None
    business_reform_proposal: Optional[BusinessReformProposalResponse] = None
    team_members: List[TeamMemberResponse] = []
    comments: List[CommentResponse] = []
    votes: List[VoteResponse] = []

    class Config:
        from_attributes = True

class BusinessReformProposalDetailResponse(BusinessReformProposalResponse):
    creator: UserResponse
    votes: List[VoteResponse] = []
    comments: List[CommentResponse] = []
    team_members: List[TeamMemberResponse] = []

    class Config:
        from_attributes = True

class UserDetailResponse(UserResponse):
    business_plans: List[BusinessPlanResponse] = []
    poc_plans: List[PoCPlanResponse] = []
    business_reform_proposals: List[BusinessReformProposalResponse] = []
    votes: List[VoteResponse] = []
    team_memberships: List[TeamMemberResponse] = []
    notifications: List[NotificationResponse] = []

    class Config:
        from_attributes = True

# Authentication schemas
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: Optional[str] = None
    role: Optional[UserRole] = None

# =========================
# Asset/AssetRelation Schemas
# =========================

class AssetBase(BaseModel):
    group_id: Optional[int] = None
    name: str
    description: Optional[str] = None
    department: Optional[str] = None
    use_case: Optional[str] = None
    contact_name: Optional[str] = None
    contact_employee_number: Optional[str] = None
    contact_email: Optional[str] = None
    document_url: Optional[str] = None

class AssetCreate(AssetBase):
    pass

class AssetUpdate(BaseModel):
    group_id: Optional[int] = None
    name: Optional[str] = None
    description: Optional[str] = None
    department: Optional[str] = None
    use_case: Optional[str] = None
    contact_name: Optional[str] = None
    contact_employee_number: Optional[str] = None
    contact_email: Optional[str] = None
    document_url: Optional[str] = None

class AssetRelationBase(BaseModel):
    asset_id: int
    related_asset_id: int

class AssetRelationCreate(AssetRelationBase):
    pass

class AssetRelationResponse(AssetRelationBase):
    id: int

    class Config:
        from_attributes = True

class AssetResponse(AssetBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class AssetDetailResponse(AssetResponse):
    related_assets: Optional[list[AssetRelationResponse]] = []
    related_to_assets: Optional[list[AssetRelationResponse]] = []

    class Config:
        from_attributes = True
