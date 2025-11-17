from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from sqlalchemy.engine import URL
import os
from urllib.parse import urlparse, urlunparse
import traceback
import sys

# Database components (env or defaults)
db_user = os.getenv("DB_USER", "postgres")
db_password = os.getenv("DB_PASSWORD", "postgres")
db_host = os.getenv("DB_HOST", "localhost")
db_port = os.getenv("DB_PORT", "5432")
db_name = os.getenv("DB_NAME", "postgres")

def mask_dsn(dsn: str) -> str:
    try:
        p = urlparse(dsn)
        if p.netloc and (p.username or p.password):
            username = p.username or ""
            password = p.password or ""
            if password:
                hostport = p.hostname or ""
                if p.port:
                    hostport = f"{hostport}:{p.port}"
                if username:
                    masked_netloc = f"{username}:****@{hostport}"
                else:
                    masked_netloc = hostport
                return urlunparse(p._replace(netloc=masked_netloc))
    except Exception:
        pass
    return dsn

# If a full DATABASE_URL is provided, prefer it; otherwise build safely
raw_url = os.getenv("DATABASE_URL")
if raw_url:
    SQLALCHEMY_DATABASE_URL = raw_url
else:
    SQLALCHEMY_DATABASE_URL = URL.create(
        drivername="postgresql+psycopg2",
        username=db_user,
        password=db_password,
        host=db_host,
        port=int(db_port) if db_port.isdigit() else db_port,
        database=db_name,
    )

# DEBUG: safe repr + bytes dump just before first DB use
_debug = str(SQLALCHEMY_DATABASE_URL) if SQLALCHEMY_DATABASE_URL else ""
print("DEBUG: SQLALCHEMY_DATABASE_URL masked:", repr(mask_dsn(_debug)))

# Create SQLAlchemy engine
engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"options": "-c client_encoding=utf8"},
    pool_pre_ping=True
)

# Create SessionLocal class
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Create Base class for models
Base = declarative_base()

# Dependency to get DB session (add connection-time diagnostics)
def get_db():
    db = SessionLocal()
    try:
        # Try a quick connect to surface errors here and log useful debug info
        try:
            # this will raise if connect fails
            conn = engine.raw_connection()
            conn.close()
        except Exception as e:
            # Log masked DSN repr and raw bytes from env (if any) for diagnosis (no plaintext password)
            try:
                from os import getenv
                raw_env = getenv("DATABASE_URL")
                env_repr = repr(raw_env)
                env_bytes = None
                if raw_env is not None:
                    env_bytes = raw_env.encode("utf-8", errors="surrogateescape")
                print("DB CONNECT ERROR:", repr(e))
                print("Masked DSN:", repr(mask_dsn(str(SQLALCHEMY_DATABASE_URL))))
                print("DATABASE_URL env repr:", env_repr)
                if env_bytes is not None:
                    print("DATABASE_URL env bytes (first 200):", env_bytes[:200])
            except Exception:
                print("Failed to dump env/debug info:", traceback.format_exc(), file=sys.stderr)
            # re-raise to allow existing error handling / trace
            raise
        yield db
    finally:
        db.close()