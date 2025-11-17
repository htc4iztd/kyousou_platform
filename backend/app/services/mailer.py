import os
import asyncio
import logging
from typing import Optional
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

# SMTP imports
try:
    import aiosmtplib  # type: ignore
except Exception:
    aiosmtplib = None

# AWS SES imports
try:
    import boto3
    from botocore.exceptions import ClientError, NoCredentialsError
except Exception:
    boto3 = None

logger = logging.getLogger(__name__)

# ======================================
# Configuration
# ======================================
USE_SES = os.getenv("USE_SES", "true").lower() == "true"   # デフォルトSES利用
AWS_REGION = os.getenv("AWS_REGION", "ap-southeast-2")
FROM_ADDRESS = os.getenv("MAIL_FROM", "no-reply@creative-dot-hack.com")

# SMTP (fallback) config
SMTP_HOST = os.getenv("SMTP_HOST", "localhost")
SMTP_PORT = int(os.getenv("SMTP_PORT", "1025"))
SMTP_USER = os.getenv("SMTP_USER", "")
SMTP_PASS = os.getenv("SMTP_PASS", "")
SMTP_USE_TLS = os.getenv("SMTP_USE_TLS", "false").lower() == "true"


# Email mode and failure strategy
# EMAIL_MODE:
#   - 'auto' (default): try SES if enabled/available, then SMTP if available, else console
#   - 'ses': force SES
#   - 'smtp': force SMTP
#   - 'console': do not send; log contents to console
#   - 'disabled': do nothing
EMAIL_MODE = os.getenv("EMAIL_MODE", "auto").lower()
# EMAIL_FAIL_STRATEGY:
#   - 'log' (default): do not raise on failure; log and optionally fallback to console
#   - 'raise': raise exception on failure
EMAIL_FAIL_STRATEGY = os.getenv("EMAIL_FAIL_STRATEGY", "log").lower()


# ======================================
# Utilities
# ======================================
def _ensure_aiosmtplib():
    if aiosmtplib is None:
        raise RuntimeError(
            "aiosmtplib not installed. Please add 'aiosmtplib' to requirements.txt"
        )

def _ensure_boto3():
    if boto3 is None:
        raise RuntimeError(
            "boto3 not installed. Please add 'boto3' to requirements.txt"
        )


def _log_email_to_console(
    to_address: str,
    subject: str,
    html_body: str,
    text_body: Optional[str] = None,
) -> None:
    """
    Fallback/console mode: log email contents instead of sending.
    """
    preview = text_body or ""
    logger.warning(
        "EMAIL_MODE=console (or fallback): Email not sent via SMTP/SES. Logging instead.\n"
        f"To: {to_address}\n"
        f"Subject: {subject}\n"
        f"Text:\n{preview}\n"
        f"HTML:\n{html_body}\n"
    )


# ======================================
# SES (Amazon Simple Email Service)
# ======================================
async def send_email_ses(
    to_address: str,
    subject: str,
    html_body: str,
    text_body: Optional[str] = None,
) -> None:
    """
    Send an email using Amazon SES (non-blocking with asyncio.to_thread).
    """
    _ensure_boto3()

    def _send():
        ses_client = boto3.client("ses", region_name=AWS_REGION)

        destination = {"ToAddresses": [to_address]}
        message = {
            "Subject": {"Data": subject, "Charset": "UTF-8"},
            "Body": {"Html": {"Data": html_body, "Charset": "UTF-8"}},
        }
        if text_body:
            message["Body"]["Text"] = {"Data": text_body, "Charset": "UTF-8"}

        return ses_client.send_email(
            Source=FROM_ADDRESS,
            Destination=destination,
            Message=message,
        )

    try:
        response = await asyncio.to_thread(_send)
        logger.info(f"SES: Email sent successfully. MessageId={response['MessageId']}")

    except NoCredentialsError:
        raise RuntimeError("AWS credentials not configured. Did you run `aws configure`?")
    except ClientError as e:
        error_code = e.response["Error"]["Code"]
        error_message = e.response["Error"]["Message"]
        if error_code == "MessageRejected":
            raise RuntimeError(f"Email rejected by SES: {error_message}")
        elif error_code == "MailFromDomainNotVerified":
            raise RuntimeError(f"Sender email not verified in SES: {FROM_ADDRESS}")
        else:
            raise RuntimeError(f"SES error: {error_message}")
    except Exception as e:
        raise RuntimeError(f"Unexpected SES error: {str(e)}")


# ======================================
# SMTP (fallback, e.g. local dev)
# ======================================
async def send_email_smtp(
    to_address: str,
    subject: str,
    html_body: str,
    text_body: Optional[str] = None,
) -> None:
    """
    Send an email using SMTP.
    """
    _ensure_aiosmtplib()

    message = MIMEMultipart("alternative")
    message["From"] = FROM_ADDRESS
    message["To"] = to_address
    message["Subject"] = subject

    if text_body:
        message.attach(MIMEText(text_body, "plain", "utf-8"))
    message.attach(MIMEText(html_body, "html", "utf-8"))

    await aiosmtplib.send(
        message,
        hostname=SMTP_HOST,
        port=SMTP_PORT,
        username=SMTP_USER or None,
        password=SMTP_PASS or None,
        start_tls=SMTP_USE_TLS,
    )


# ======================================
# Unified send function
# ======================================
async def send_email(
    to_address: str,
    subject: str,
    html_body: str,
    text_body: Optional[str] = None,
) -> None:
    """
    Send email via mode selection with safe fallbacks.
    Modes:
      - EMAIL_MODE=ses|smtp|console|disabled|auto (default auto)
      - On failure, default behavior is to log and fallback to console (EMAIL_FAIL_STRATEGY=log).
        Set EMAIL_FAIL_STRATEGY=raise to propagate exceptions.
    """
    mode = EMAIL_MODE

    # Disabled mode: do nothing
    if mode == "disabled":
        logger.info(f"Email sending disabled; to={to_address}, subject={subject}")
        return

    async def _try_ses() -> bool:
        if boto3 is None:
            return False
        try:
            logger.info(f"Using Amazon SES to send email to {to_address}")
            await send_email_ses(to_address, subject, html_body, text_body)
            logger.info(f"Email sent successfully to {to_address} via SES")
            return True
        except Exception as e:
            logger.error(f"SES send failed: {e}")
            return False

    async def _try_smtp() -> bool:
        if aiosmtplib is None:
            return False
        try:
            logger.info(f"Using SMTP to send email to {to_address} (host={SMTP_HOST}, port={SMTP_PORT}, tls={SMTP_USE_TLS})")
            await send_email_smtp(to_address, subject, html_body, text_body)
            logger.info(f"Email sent successfully to {to_address} via SMTP")
            return True
        except Exception as e:
            logger.error(f"SMTP send failed: {e}")
            return False

    try:
        if mode == "ses":
            ok = await _try_ses()
            if ok:
                return
        elif mode == "smtp":
            ok = await _try_smtp()
            if ok:
                return
        elif mode == "console":
            _log_email_to_console(to_address, subject, html_body, text_body)
            return
        else:
            # auto mode
            sent = False
            if USE_SES:
                sent = await _try_ses()
            if not sent:
                sent = await _try_smtp()
            if sent:
                return
            # fall through to console

        # If we reach here, sending was not successful or mode forces fallback
        if EMAIL_FAIL_STRATEGY == "raise" and mode in ("ses", "smtp"):
            raise RuntimeError("Email send failed and EMAIL_FAIL_STRATEGY=raise")
        _log_email_to_console(to_address, subject, html_body, text_body)

    except Exception as e:
        # Final safeguard: honor fail strategy
        logger.error(f"Failed to send email to {to_address}: {e}")
        if EMAIL_FAIL_STRATEGY == "raise":
            raise
        # Otherwise, ensure at least console output was produced
        if mode not in ("console", "disabled"):
            _log_email_to_console(to_address, subject, html_body, text_body)


# ======================================
# Template renderers
# ======================================
def render_notify_team_join(plan_title: str, joiner_name: str, detail_url: str) -> str:
    return f"""
    <html>
      <body>
        <p>チーム参加通知</p>
        <p>{joiner_name} さんが、あなたのプラン「{plan_title}」のチームに参加しました。</p>
        <p><a href="{detail_url}">詳細を確認</a></p>
      </body>
    </html>
    """

def render_notify_vote(plan_title: str, voter_name: str, detail_url: str) -> str:
    return f"""
    <html>
      <body>
        <p>投票通知</p>
        <p>{voter_name} さんが、あなたのプラン「{plan_title}」に投票しました。</p>
        <p><a href="{detail_url}">詳細を確認</a></p>
      </body>
    </html>
    """

def render_email_verification(verification_url: str) -> tuple[str, str, str]:
    subject = "Creative.hackプラットフォーム - メールアドレス確認 / Please verify your email"

    html_body = f"""
    <html>
      <body>
        <h2>Creative.hackプラットフォーム - メールアドレス確認</h2>
        <p>アカウントを有効化するには、下記のリンクをクリックしてください：</p>
        <p><a href="{verification_url}" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">メールアドレスを確認</a></p>
        <p>または、以下のURLをブラウザにコピー＆ペーストしてください：</p>
        <p>{verification_url}</p>
        <hr>
        <p><small>このメールに心当たりがない場合は、無視してください。</small></p>
      </body>
    </html>
    """

    text_body = f"""
Creative.hackプラットフォーム - メールアドレス確認

アカウントを有効化するには、下記のリンクにアクセスしてください：
{verification_url}

このメールに心当たりがない場合は、無視してください。
    """

    return subject, html_body, text_body
