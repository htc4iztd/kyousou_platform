import os
import sys
import logging
from dotenv import load_dotenv
from logging.handlers import RotatingFileHandler

# Load env
load_dotenv()

# 環境変数系設定
os.environ.setdefault("LC_ALL", "C")
os.environ.setdefault("LANG", "C")
os.environ.setdefault("PGCLIENTENCODING", "UTF8")

# SMTP デフォルト
os.environ.setdefault("SMTP_HOST", "smtp.gmail.com")
os.environ.setdefault("SMTP_PORT", "587")
os.environ.setdefault("SMTP_USE_TLS", "true")

# ログ設定（ファイル出力）
log_dir = os.path.join(os.path.dirname(__file__), "logs")
os.makedirs(log_dir, exist_ok=True)

log_file = os.path.join(log_dir, "backend.log")
handler = RotatingFileHandler(log_file, maxBytes=5*1024*1024, backupCount=3)
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s - %(message)s",
    handlers=[handler, logging.StreamHandler(sys.stdout)]
)

# Python パス調整
current_dir = os.path.abspath(os.path.dirname(__file__))
sys.path.insert(0, current_dir)

from app.main import app
import uvicorn

if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=False,  # ← 本番は False 推奨
        log_level="info",
    )