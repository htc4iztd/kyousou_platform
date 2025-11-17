import os
import logging
from typing import Optional

# Ensure env vars (DATABASE_URL etc.) are loaded if present
try:
    from dotenv import load_dotenv
    load_dotenv()
except Exception:
    pass

import sys
from pathlib import Path
# Ensure 'backend' (which contains the 'app' package) is on sys.path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.database import SessionLocal
from app.models.models import BusinessReformProposal, TeamMember

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("backfill_brp_team_members")

def backfill() -> int:
    """
    For each BusinessReformProposal that has no team_members,
    add the creator as a TeamMember(role='creator').
    Returns the number of BRPs updated.
    """
    db = SessionLocal()
    added = 0
    try:
        proposals = db.query(BusinessReformProposal).all()
        for p in proposals:
            cnt = db.query(TeamMember).filter(TeamMember.business_reform_proposal_id == p.id).count()
            if cnt == 0:
                if p.creator_id is None:
                    logger.warning(f"BRP id={p.id} has no creator_id; skipping")
                    continue
                tm = TeamMember(
                    business_reform_proposal_id=p.id,
                    user_id=p.creator_id,
                    role="creator",
                )
                db.add(tm)
                added += 1
        db.commit()
        return added
    finally:
        db.close()

if __name__ == "__main__":
    n = backfill()
    logger.info(f"Backfill complete. Added creator as team member to {n} business_reform_proposals.")
