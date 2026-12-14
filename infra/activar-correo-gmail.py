"""Run interactively on the VPS. No credentials in arguments, Git or logs."""
from email.message import EmailMessage
from getpass import getpass, GetPassWarning
import json
import os
from pathlib import Path
import re
import secrets
import smtplib
import ssl
import subprocess
import sys
import urllib.request
import warnings

ROOT = Path(__file__).resolve().parents[1]
CONFIG = ROOT / ".env.account-mail"
ADDRESS = "educamesuite@gmail.com"
HOST = "smtp.gmail.com"
PORT = 465


def configuration(password):
    if not re.fullmatch(r"[a-zA-Z0-9]{16}", password):
        raise ValueError("Se necesita una contraseña de aplicación de Google de 16 caracteres.")
    return (f"SMTP_HOST={HOST}\nSMTP_SSL=true\nSMTP_STARTTLS=false\nSMTP_PORT={PORT}\n"
            f"SMTP_USERNAME={ADDRESS}\nSMTP_FROM={ADDRESS}\nSMTP_PASSWORD={password}\n")


def verify_delivery(password):
    code = str(secrets.randbelow(900000) + 100000)
    message = EmailMessage()
    message["From"] = message["To"] = ADDRESS
    message["Subject"] = "Prueba de entrega de Educame"
    message.set_content("Para confirmar que recibes los mensajes de Educame, introduce este código "
                        f"en la terminal donde iniciaste la configuración.\n\n{code}\n\n"
                        "Si no has iniciado la prueba, ignora el mensaje.")
    with smtplib.SMTP_SSL(HOST, PORT, context=ssl.create_default_context(), timeout=15) as smtp:
        smtp.login(ADDRESS, password)
        smtp.send_message(message)
    return secrets.compare_digest(input("Código recibido en el buzón (Enter para cancelar): ").strip(), code)


def recreate():
    subprocess.run(["docker", "compose", "up", "-d", "--no-deps", "--no-build",
                    "--force-recreate", "--wait", "--wait-timeout", "120", "backend"],
                   cwd=ROOT, check=True)


def active():
    with urllib.request.urlopen("https://educame.tech/auth/account/status", timeout=12) as result:
        return json.load(result)["email_enabled"]


def activate(content):
    # This first-time setup never replaces an existing SMTP configuration.
    fd = os.open(CONFIG, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
    started = False
    try:
        with os.fdopen(fd, "w", encoding="ascii") as output:
            output.write(content)
            output.flush()
            os.fsync(output.fileno())
        started = True
        recreate()
        if not active():
            raise RuntimeError("No se activó el correo.")
    except BaseException:
        CONFIG.unlink(missing_ok=True)
        if started:
            recreate()
        raise


def main():
    if not sys.stdin.isatty() or not sys.stderr.isatty():
        sys.exit("Ejecuta esta operación en una terminal interactiva del VPS.")
    import fcntl
    if not (ROOT / ".env").is_file() or not (ROOT / "docker-compose.yml").is_file():
        sys.exit("No se encontró la instalación.")
    if CONFIG.exists() or active():
        sys.exit("Ya existe configuración de correo. Se conserva sin cambios.")
    print(f"Solo se enviará un mensaje de prueba a {ADDRESS}.")
    with warnings.catch_warnings():
        warnings.simplefilter("error", GetPassWarning)
        password = getpass("Contraseña de aplicación de Google (no uses tu contraseña habitual): ").replace(" ", "")
    contents = configuration(password)
    if not verify_delivery(password):
        sys.exit("No se confirmó la entrega. No se ha modificado la configuración.")
    if input("Para activar el correo y reiniciar solo el backend escribe ACTIVAR: ").strip() != "ACTIVAR":
        sys.exit("Cancelado sin cambios.")
    with (ROOT / ".deploy-hostinger.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        if active():
            sys.exit("El estado del correo ha cambiado. Se conserva la configuración existente.")
        activate(contents)
    print("Correo activado. Comprueba alta y recuperación con una cuenta de ensayo.")


if __name__ == "__main__":
    try:
        main()
    except smtplib.SMTPAuthenticationError:
        sys.exit("Google rechazó la autorización. Comprueba la cuenta y la contraseña de aplicación.")
    except (OSError, ValueError, RuntimeError, subprocess.SubprocessError, GetPassWarning) as exc:
        sys.exit(f"No se completó el proceso ({type(exc).__name__}). Comprueba el estado antes de reintentar.")
