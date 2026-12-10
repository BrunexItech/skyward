"""SMTP delivery, run off the asyncio event loop since smtplib is blocking.
Mirrors Tolkyn's reasoning for backgrounding a send: a few hundred
recipients can take minutes, well past a reverse proxy's request timeout,
so the campaign row is created immediately and the actual loop runs after
the HTTP response has already gone back to the browser.

Credentials are passed in explicitly (resolved per-call from the DB-stored
Settings row, falling back to .env) rather than read from a global, so a
super admin can change them from the Settings UI without restarting the
service."""
import asyncio
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from functools import partial


class SmtpNotConfigured(Exception):
    pass


def _send_one_sync(
    to_email: str, subject: str, html_body: str, *,
    host: str, port: int, user: str, password: str, use_tls: bool, from_email: str, from_name: str,
) -> None:
    if not (host and user and password):
        raise SmtpNotConfigured("SMTP host/user/password not configured")

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = f"{from_name} <{from_email}>"
    msg["To"] = to_email
    msg.attach(MIMEText("This email requires an HTML-capable mail client.", "plain"))
    msg.attach(MIMEText(html_body, "html"))

    with smtplib.SMTP(host, port, timeout=20) as server:
        if use_tls:
            server.starttls()
        server.login(user, password)
        server.sendmail(from_email, [to_email], msg.as_string())


async def send_one(
    to_email: str, subject: str, html_body: str, *,
    host: str, port: int, user: str, password: str, use_tls: bool, from_email: str, from_name: str,
) -> None:
    fn = partial(
        _send_one_sync, to_email, subject, html_body,
        host=host, port=port, user=user, password=password, use_tls=use_tls,
        from_email=from_email, from_name=from_name,
    )
    await asyncio.get_running_loop().run_in_executor(None, fn)
