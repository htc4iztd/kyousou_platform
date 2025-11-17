from fastapi import FastAPI, Depends, WebSocket, WebSocketDisconnect, Request
from .routers import business_plans, notifications, poc_plans, users
from .routers.assets import router as assets_router
from .routers.business_reform_proposals import router as business_reform_proposals_router
from app.websocket_manager import manager
from app.auth import router as auth_router
from app.auth_logic import get_current_active_user, get_current_admin_user
from app.models.models import User
import logging
from fastapi.middleware.cors import CORSMiddleware
import os

# === ロギング設定 ===
logging.basicConfig(level=logging.DEBUG)
logger = logging.getLogger(__name__)

# === FastAPI アプリケーション作成 ===
app = FastAPI(
    title="Creative.hack Platform",
    description="Platform for KDDI's in-house ideathon and technical contest",
    version="1.0.0",
    redirect_slashes=False
)

# CORS (front-end served via Nginx at https://localhost)
origins = []
frontend_base = os.getenv("FRONTEND_BASE_URL")
if frontend_base:
    origins.append(frontend_base)
# sensible defaults for local/dev
origins += [
    "http://localhost",
    "https://localhost",
    "http://localhost:3000",
    "https://localhost:3000",
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=list(set(origins)),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    logger.debug("GET / called")
    return {"message": "Welcome to Creative.hack Platform API"}

@app.get("/health")
def health_check():
    logger.debug("GET /health called")
    return {"status": "healthy"}

# === 各ルーターをインクルード ===
logger.debug("Including routers")
app.include_router(business_plans, prefix="/business-plans", tags=["Business Plan"])
app.include_router(business_reform_proposals_router, prefix="/business-reform-proposals", tags=["Business Reform Proposal"])
app.include_router(auth_router, prefix="/auth", tags=["Authentication"])
app.include_router(notifications, prefix="/notifications", tags=["Notifications"])
app.include_router(poc_plans, prefix="/poc-plans", tags=["PoC Plan"])
app.include_router(users, prefix="/users", tags=["Users"])
app.include_router(assets_router, prefix="/assets", tags=["Assets"])

# === WebSocket エンドポイント ===
@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    """
    WebSocket endpoint that authenticates via ?token=... query parameter.
    This supports browser-native WebSocket (no custom headers) using local JWT authentication.
    """
    # Extract token from query parameter
    token = websocket.query_params.get("token")
    if not token:
        await websocket.close()
        return

    # Lazy import to avoid circulars
    from app.database import get_db
    from app.auth_logic import _get_user_from_local_token

    # Open DB session
    db_gen = get_db()
    db = next(db_gen)
    user = None
    try:
        # Authenticate using local JWT token
        user = _get_user_from_local_token(token, db)

        if user is None or not getattr(user, "is_active", False):
            await websocket.close()
            return

        user_id = user.id
        logger.debug(f"WebSocket connection start: user_id={user_id}")
        await manager.connect(websocket, user_id)
        try:
            while True:
                data = await websocket.receive_text()
                logger.debug(f"WebSocket message from user {user_id}: {data}")
        except WebSocketDisconnect:
            logger.debug(f"WebSocket disconnected: user_id={user_id}")
            await manager.disconnect(websocket, user_id)
        except Exception as e:
            logger.error(f"WebSocket error for user {user_id}: {e}")
            await manager.disconnect(websocket, user_id)
    finally:
        try:
            db.close()
        except Exception:
            pass
