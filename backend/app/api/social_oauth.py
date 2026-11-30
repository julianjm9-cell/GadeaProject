import re
from urllib.parse import urlencode

from fastapi import APIRouter, HTTPException, Request
from starlette.responses import RedirectResponse

router = APIRouter()


@router.get("/api/social-oauth/{provider}/callback", include_in_schema=False)
def social_callback(provider: str, request: Request):
    params = request.query_params
    # Authorization codes are consumed by the local service and excluded from access logs.
    request.scope["query_string"] = b""
    if provider not in {"instagram", "facebook", "tiktok", "youtube"}:
        raise HTTPException(404, "Red desconocida.")
    state = params.get("state", "")
    code = params.get("code", "")
    error = params.get("error", "")
    if not re.fullmatch(r"[A-Za-z0-9_-]{43}", state):
        raise HTTPException(400, "Inicia la autorización desde LA TERRAZA.")
    if (not code and not error) or len(code) > 4096 or "\n" in code or "\r" in code:
        raise HTTPException(400, "Respuesta de autorización inválida.")
    query = {"state": state}
    if error:
        query["error"] = "access_denied"
    else:
        query["code"] = code
    return RedirectResponse(
        "http://127.0.0.1:4317/api/conexiones/directas/" + provider + "/volver?" + urlencode(query),
        status_code=303,
        headers={"Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex, nofollow"},
    )
