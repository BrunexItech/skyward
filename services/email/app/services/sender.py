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
import re
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.utils import formataddr
from functools import partial


class SmtpNotConfigured(Exception):
    pass


def _plaintext_fallback(html_body: str) -> str:
    """A real text alternative, not a placeholder — spam filters and some
    corporate mail gateways penalize HTML-only mail with no honest
    plain-text part."""
    text = re.sub(r"(?i)<br\s*/?>|</p>|</div>|</tr>", "\n", html_body)
    text = re.sub(r"(?s)<[^>]+>", "", text)
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip() or "This email requires an HTML-capable mail client."


def _build_message(
    to_email: str, subject: str, html_body: str, *,
    from_email: str, from_name: str, unsubscribe_url: str | None, cc_emails: list[str] | None = None,
    reply_to: str | None = None,
) -> MIMEMultipart:
    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = formataddr((from_name, from_email))
    msg["To"] = to_email
    if cc_emails:
        msg["Cc"] = ", ".join(cc_emails)
    if reply_to:
        msg["Reply-To"] = reply_to
    if unsubscribe_url:
        # RFC 8058 one-click unsubscribe — Gmail/Yahoo/Outlook show a native
        # "Unsubscribe" affordance next to the sender when this is present,
        # and bulk senders without it are increasingly treated as spam.
        msg["List-Unsubscribe"] = f"<{unsubscribe_url}>"
        msg["List-Unsubscribe-Post"] = "List-Unsubscribe=One-Click"
    msg.attach(MIMEText(_plaintext_fallback(html_body), "plain"))
    msg.attach(MIMEText(html_body, "html"))
    return msg


def _send_batch_sync(
    messages: list[tuple[str, list[str], MIMEMultipart]], *,
    host: str, port: int, user: str, password: str, use_tls: bool, from_email: str,
) -> list[tuple[str, Exception | None]]:
    if not (host and user and password):
        raise SmtpNotConfigured("SMTP host/user/password not configured")

    results: list[tuple[str, Exception | None]] = []
    # One connection for the whole batch instead of reconnecting per
    # recipient — faster, and far friendlier to providers that rate-limit
    # new connections/logins rather than messages on an already-open one.
    with smtplib.SMTP(host, port, timeout=20) as server:
        if use_tls:
            server.starttls()
        server.login(user, password)
        for to_email, envelope_recipients, msg in messages:
            try:
                server.sendmail(from_email, envelope_recipients, msg.as_string())
                results.append((to_email, None))
            except Exception as exc:  # noqa: BLE001 — one bad recipient must not drop the connection for the rest
                results.append((to_email, exc))
    return results


async def send_batch(
    items: list[tuple[str, str, str, str | None]], *,
    host: str, port: int, user: str, password: str, use_tls: bool, from_email: str, from_name: str,
    cc_emails: list[str] | None = None, reply_to: str | None = None,
) -> list[tuple[str, Exception | None]]:
    """`items` = [(to_email, subject, html_body, unsubscribe_url), ...] — the
    whole campaign goes out over one SMTP connection instead of one per
    recipient, so a few hundred/thousand sends take one login, not hundreds.
    `cc_emails`, if given, is copied on every message in the batch (the same
    internal stakeholders monitoring the whole campaign, not per-recipient).
    `reply_to`, if given, sets the Reply-To header so a recipient's reply
    goes to that address instead of the From address."""
    messages = [
        (
            to_email,
            [to_email, *(cc_emails or [])],
            _build_message(to_email, subject, html_body, from_email=from_email, from_name=from_name, unsubscribe_url=unsub, cc_emails=cc_emails, reply_to=reply_to),
        )
        for to_email, subject, html_body, unsub in items
    ]
    fn = partial(
        _send_batch_sync, messages,
        host=host, port=port, user=user, password=password, use_tls=use_tls, from_email=from_email,
    )
    return await asyncio.get_running_loop().run_in_executor(None, fn)


async def send_one(
    to_email: str, subject: str, html_body: str, *,
    host: str, port: int, user: str, password: str, use_tls: bool, from_email: str, from_name: str,
    unsubscribe_url: str | None = None, cc_emails: list[str] | None = None,
) -> None:
    msg = _build_message(to_email, subject, html_body, from_email=from_email, from_name=from_name, unsubscribe_url=unsubscribe_url, cc_emails=cc_emails)
    fn = partial(
        _send_batch_sync, [(to_email, [to_email, *(cc_emails or [])], msg)],
        host=host, port=port, user=user, password=password, use_tls=use_tls, from_email=from_email,
    )
    results = await asyncio.get_running_loop().run_in_executor(None, fn)
    _, error = results[0]
    if error is not None:
        raise error
