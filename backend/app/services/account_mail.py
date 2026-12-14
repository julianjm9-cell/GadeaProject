"""Account messages only. Secrets are never returned over HTTP or written to logs."""
from email.message import EmailMessage
import smtplib
import ssl
from urllib.parse import urlencode
from app.config import get_settings


def mail_enabled(settings=None):
    settings = settings or get_settings()
    if not settings.smtp_host.strip() or not settings.smtp_from.strip():
        return False
    if settings.smtp_host.strip().lower() == "smtp.gmail.com" and not settings.smtp_username.strip():
        return False
    return bool(settings.smtp_username.strip()) == bool(settings.smtp_password.strip())


def send_account_mail(email, token, purpose):
    settings = get_settings()
    subject = "Verifica tu correo" if purpose == "verify" else "Recupera tu contraseña"
    # Trusted configuration, never the request Host. Fragment avoids access-log leakage.
    link = settings.public_base_url.rstrip("/") + "/cuenta#" + urlencode({"action": purpose, "token": token})
    message = EmailMessage()
    message["Subject"] = subject + " · Educame"
    message["From"], message["To"] = settings.smtp_from, email
    instruction = ("Confirma tu correo y elige una contraseña para activar tu cuenta."
                   if purpose == "verify" else "Elige una contraseña nueva para volver a entrar en tu cuenta.")
    message.set_content(f"Educame\n\n{instruction}\n\n{link}\n\nEl enlace caduca en 30 minutos y es de un solo uso. "
                        "Si has pedido varios, abre el último. Si no lo solicitaste, ignora este mensaje. "
                        "No compartas el enlace.")
    connection = smtplib.SMTP_SSL if settings.smtp_ssl else smtplib.SMTP
    options = {"timeout":15, **({"context":ssl.create_default_context()} if settings.smtp_ssl else {})}
    with connection(settings.smtp_host, settings.smtp_port, **options) as server:
        if settings.smtp_starttls and not settings.smtp_ssl:
            server.starttls(context=ssl.create_default_context())
        if settings.smtp_username:
            server.login(settings.smtp_username, settings.smtp_password)
        server.send_message(message)
