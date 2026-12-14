"""Private, temporary test server. No internet delivery or real accounts."""
import json
import os
import socket
import socketserver
import sys
import threading
from email import policy
from email.parser import BytesParser
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

root = Path(sys.argv[1])
sock = socket.socket()
sock.bind(("127.0.0.1", 0))
base = f"http://127.0.0.1:{sock.getsockname()[1]}"


class Inbox(socketserver.StreamRequestHandler):
    def handle(self):
        self.wfile.write(b"220 localhost test\r\n")
        for line in self.rfile:
            command = line.split()[0].upper()
            if command == b"QUIT":
                self.wfile.write(b"221 bye\r\n")
                return
            if command == b"DATA":
                self.wfile.write(b"354 go ahead\r\n")
                parts = []
                for item in self.rfile:
                    if item == b".\r\n":
                        break
                    parts.append(item)
                message = BytesParser(policy=policy.default).parsebytes(b"".join(parts))
                body = message.get_content()
                link = next(line for line in body.splitlines() if line.startswith(base + "/cuenta#"))
                url = urlsplit(link)
                assert not url.query and "token" in parse_qs(url.fragment)
                assert "Educame" in message["Subject"] and "30 minutos" in body
                assert message["From"] == "sender@example.com"
                assert message["To"] in {"profesor@example.com", "eso@example.com"}
                tmp = root / "mail.tmp"
                tmp.write_text(json.dumps({"link": link, "email": str(message["To"])}), encoding="utf-8")
                tmp.replace(root / "mail.json")
            self.wfile.write(b"250 OK\r\n")


with socketserver.TCPServer(("127.0.0.1", 0), Inbox) as mailbox:
    threading.Thread(target=mailbox.serve_forever, daemon=True).start()
    os.environ.update(
        ENVIRONMENT="test", PUBLIC_BASE_URL=base, CORS_ORIGINS=base,
        DATABASE_URL="sqlite:///" + (root / "test.sqlite").as_posix(),
        JWT_SECRET="account-testing-only-signing-key-not-used-elsewhere", COOKIE_SECURE="false",
        SMTP_HOST="127.0.0.1", SMTP_PORT=str(mailbox.server_address[1]),
        SMTP_FROM="sender@example.com", SMTP_SSL="false", SMTP_STARTTLS="false",
        SMTP_USERNAME="", SMTP_PASSWORD="", PROFESOR_SIGNUP_ENABLED="true", ESO_SIGNUP_ENABLED="true",
        GOOGLE_CLIENT_ID="", GOOGLE_CLIENT_SECRET=""
    )
    from app.main import app
    from app.database.session import Base, engine
    import uvicorn
    Base.metadata.create_all(engine)
    print(base, flush=True)
    uvicorn.Server(uvicorn.Config(app, log_level="error", proxy_headers=False)).run(sockets=[sock])
