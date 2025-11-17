from sqlalchemy import Boolean, Column, ForeignKey, Integer, String, Text, DateTime, Table, Enum as PgEnum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from app.database import Base

# User role enum
class UserRole(enum.Enum):
    USER = "user"
    ADMIN = "admin"

# User model
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    username = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    full_name = Column(String)
    department = Column(String)
    role = Column(PgEnum("user", "admin", name="userrole", create_type=False), nullable=False)
    is_active = Column(Boolean, default=True)
    is_email_verified = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationships
    business_plans = relationship("BusinessPlan", back_populates="creator")
    business_reform_proposals = relationship("BusinessReformProposal", back_populates="creator")
    poc_plans = relationship("PoCPlan", back_populates="creator")
    votes = relationship("Vote", back_populates="user")
    team_memberships = relationship("TeamMember", back_populates="user")
    notifications = relationship("Notification", back_populates="user")
    sessions = relationship("UserSession", back_populates="user")
    login_histories = relationship("UserLoginHistory", back_populates="user")
    email_verification_tokens = relationship("EmailVerificationToken", back_populates="user")
    comments = relationship("Comment", back_populates="user")

# Business Plan model
class BusinessPlan(Base):
    __tablename__ = "business_plans"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True)
    description = Column(Text)
    problem_statement = Column(Text)
    solution = Column(Text)
    target_market = Column(Text)
    business_model = Column(Text)
    competition = Column(Text)
    implementation_plan = Column(Text)
    creator_name = Column(Text)
    creator_id = Column(Integer, ForeignKey("users.id"))
    is_selected = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationships
    creator = relationship("User", back_populates="business_plans")
    votes = relationship("Vote", back_populates="business_plan")
    poc_plans = relationship("PoCPlan", back_populates="business_plan")
    comments = relationship("Comment", back_populates="business_plan")
    team_members = relationship("TeamMember", back_populates="business_plan")

# Business Reform Proposal model (業務改革案)
class BusinessReformProposal(Base):
    __tablename__ = "business_reform_proposals"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True)
    description = Column(Text)
    current_situation = Column(Text)
    problem_analysis = Column(Text)
    proposed_solution = Column(Text)
    expected_benefits = Column(Text)
    implementation_approach = Column(Text)
    required_resources = Column(Text)
    timeline = Column(Text)
    risk_assessment = Column(Text)
    success_metrics = Column(Text)
    creator_name = Column(Text)
    creator_id = Column(Integer, ForeignKey("users.id"))
    is_selected = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationships
    creator = relationship("User", back_populates="business_reform_proposals")
    votes = relationship("Vote", back_populates="business_reform_proposal")
    comments = relationship("Comment", back_populates="business_reform_proposal")
    team_members = relationship("TeamMember", back_populates="business_reform_proposal")
    poc_plans = relationship("PoCPlan", back_populates="business_reform_proposal")

# Vote model
class Vote(Base):
    __tablename__ = "votes"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    business_plan_id = Column(Integer, ForeignKey("business_plans.id"), nullable=True)
    poc_plan_id = Column(Integer, ForeignKey("poc_plans.id"), nullable=True)
    business_reform_proposal_id = Column(Integer, ForeignKey("business_reform_proposals.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    user = relationship("User", back_populates="votes")
    business_plan = relationship("BusinessPlan", back_populates="votes")
    poc_plan = relationship("PoCPlan", back_populates="votes")
    business_reform_proposal = relationship("BusinessReformProposal", back_populates="votes")

# PoC Plan model
class PoCPlan(Base):
    __tablename__ = "poc_plans"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True)
    description = Column(Text)
    technical_requirements = Column(Text)
    implementation_details = Column(Text)
    timeline = Column(Text)
    resources_needed = Column(Text)
    expected_outcomes = Column(Text)
    creator_name = Column(Text)
    creator_id = Column(Integer, ForeignKey("users.id"))
    business_plan_id = Column(Integer, ForeignKey("business_plans.id"), nullable=True)
    business_reform_proposal_id = Column(Integer, ForeignKey("business_reform_proposals.id"), nullable=True)
    is_technical_only = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    creator = relationship("User", back_populates="poc_plans")
    business_plan = relationship("BusinessPlan", back_populates="poc_plans")
    business_reform_proposal = relationship("BusinessReformProposal", back_populates="poc_plans")
    team_members = relationship("TeamMember", back_populates="poc_plan")
    comments = relationship("Comment", back_populates="poc_plan")
    votes = relationship("Vote", back_populates="poc_plan")

# Team Member model
class TeamMember(Base):
    __tablename__ = "team_members"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    poc_plan_id = Column(Integer, ForeignKey("poc_plans.id"), nullable=True)
    business_plan_id = Column(Integer, ForeignKey("business_plans.id"), nullable=True)
    business_reform_proposal_id = Column(Integer, ForeignKey("business_reform_proposals.id"), nullable=True)
    role = Column(String)  # e.g., "technical", "support", "business"
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    user = relationship("User", back_populates="team_memberships")
    poc_plan = relationship("PoCPlan", back_populates="team_members")
    business_plan = relationship("BusinessPlan", back_populates="team_members")
    business_reform_proposal = relationship("BusinessReformProposal", back_populates="team_members")

# Notification model
class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    title = Column(String)
    message = Column(Text)
    is_read = Column(Boolean, default=False)
    notification_type = Column(String)  # e.g., "vote", "team_join", "selection"
    related_id = Column(Integer)  # ID of related entity (business plan, poc plan, etc.)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    user = relationship("User", back_populates="notifications")

# Password Reset Token model
class PasswordResetToken(Base):
    __tablename__ = "password_reset_tokens"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    token = Column(String, unique=True, index=True, nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    user = relationship("User", backref="password_reset_tokens")

class UserSession(Base):
    __tablename__ = "user_sessions"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    token = Column(String, nullable=False, unique=True)
    device_info = Column(String)
    ip_address = Column(String)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    user = relationship("User", back_populates="sessions")

class UserLoginHistory(Base):
    __tablename__ = "user_login_history"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    ip_address = Column(String)
    user_agent = Column(String)
    login_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    user = relationship("User", back_populates="login_histories")

class EmailVerificationToken(Base):
    __tablename__ = "email_verification_tokens"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    token = Column(String, nullable=False, unique=True)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    user = relationship("User", back_populates="email_verification_tokens")

# Comment model
class Comment(Base):
    __tablename__ = "comments"

    id = Column(Integer, primary_key=True, index=True)
    content = Column(Text, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    business_plan_id = Column(Integer, ForeignKey("business_plans.id", ondelete="CASCADE"), nullable=True)
    poc_plan_id = Column(Integer, ForeignKey("poc_plans.id", ondelete="CASCADE"), nullable=True)
    business_reform_proposal_id = Column(Integer, ForeignKey("business_reform_proposals.id", ondelete="CASCADE"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationships
    user = relationship("User", back_populates="comments")
    business_plan = relationship("BusinessPlan", back_populates="comments")
    poc_plan = relationship("PoCPlan", back_populates="comments")
    business_reform_proposal = relationship("BusinessReformProposal", back_populates="comments")

# Asset model
class Asset(Base):
    __tablename__ = "assets"

    id = Column(Integer, primary_key=True, index=True)
    group_id = Column(Integer, nullable=True)
    name = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    department = Column(String, nullable=True)
    use_case = Column(Text, nullable=True)
    contact_name = Column(String, nullable=True)
    contact_employee_number = Column(String, nullable=True)
    contact_email = Column(String, nullable=True)
    document_url = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationships
    related_assets = relationship(
        "AssetRelation",
        foreign_keys="[AssetRelation.asset_id]",
        back_populates="asset",
        cascade="all, delete-orphan"
    )
    related_to_assets = relationship(
        "AssetRelation",
        foreign_keys="[AssetRelation.related_asset_id]",
        back_populates="related_asset",
        cascade="all, delete-orphan"
    )

# AssetRelation model (for related assets, many-to-many)
class AssetRelation(Base):
    __tablename__ = "asset_relations"

    id = Column(Integer, primary_key=True, index=True)
    asset_id = Column(Integer, ForeignKey("assets.id", ondelete="CASCADE"))
    related_asset_id = Column(Integer, ForeignKey("assets.id", ondelete="CASCADE"))

    asset = relationship("Asset", foreign_keys=[asset_id], back_populates="related_assets")
    related_asset = relationship("Asset", foreign_keys=[related_asset_id], back_populates="related_to_assets")
