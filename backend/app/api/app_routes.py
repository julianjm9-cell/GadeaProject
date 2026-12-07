from __future__ import annotations
from app.services.ai_config import app_ai_override

import base64
import hashlib
import hmac
import json
import logging
import os
import re
import time
from io import BytesIO
from decimal import Decimal
from pathlib import Path
from urllib.parse import parse_qs, urljoin, urlparse
from uuid import UUID, uuid4

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from fastapi.responses import FileResponse, HTMLResponse, RedirectResponse, Response
from sqlalchemy.exc import IntegrityError
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth.dependencies import current_license, current_user
from app.api.auth import rate_limit_key
from app.config import get_settings
from app.database.session import get_db
from app.models import AppSetting, ClientState, Conversation, Document, License, Message, ProfesorStateSnapshot, ProfesorGenerationJob, UsageRecord, User
from app.services import profesor_state_history as state_history
from app.services import profesor_entitlements as entitlements
from app.security.sessions import authenticated_session
from app.security.passwords import verify_password
from app.services.ai_config import (
    DIPLOMATOR_POINT_MODELS,
    GEMINI_CHAT_DEFAULT,
    GROQ_TRANSCRIBE_DEFAULT,
    default_chat_model,
    normalize_chat_model,
    normalize_transcribe_model,
    valid_gemini_key,
    valid_groq_key,
    valid_openai_key,
)
from app.services.audit import audit
from app.services.ai_delivery import reliable_ai, provider_post, lock_account
from app.services.gemini_native import chat_data as gemini_chat_data, failure_message as gemini_failure_message, generate_url as gemini_generate_url, is_auth_key as is_gemini_auth_key, post_with_retry as gemini_post_with_retry, request_body as gemini_request_body
from app.services.licenses import check_access, check_legacy_license, profesor_account_plan, usage_count_for_license
from app.services.app_availability import PRODUCT_CODES as PAUSABLE_PRODUCTS, PAUSE_MESSAGE, is_app_paused, is_hidden, require_app_available
from app.services.gamification import award_event, equip_item, get_or_create_profile, level_for_xp, profile_payload, public_config, purchase_item
from app.services.resources import load_resource_catalog
from app.services.hazlotu_appointments import AppointmentRequest, HOURS, appointment_window, save_appointment


router = APIRouter(tags=["diplomator"])
logger = logging.getLogger(__name__)
STATIC_DIR = Path(__file__).resolve().parents[1] / "static"
PROJECT_ROOT = Path(__file__).resolve().parents[3]
LOCAL_DOCUMENT_DIR = Path(os.getenv("DOCUMENT_EXPORT_DIR") or ("/app/data/documents" if Path("/app").exists() else PROJECT_ROOT / "backend" / "data" / "documents"))
PRODUCTS = {
    "ocr_facturas": {"code": "OCR_FACTURAS", "name": "FACTURAS", "path": "/facturas", "description": "Extrae, revisa y exporta tus facturas."},
    "profesor_particular": {
        "code": "PROFESOR_PARTICULAR",
        "name": "Profesor Particular",
        "path": "/profesor-particular",
        "description": "Tu agenda, tus alumnos y cada clase en un mismo escritorio.",
    },
    "diplomator": {
        "code": "DIPLOMATOR",
        "name": "Diplomator",
        "path": "/app",
        "description": "Temas claros y practica oral guiada.",
    },
    "cambridge": {
        "code": "CAMBRIDGE",
        "name": "Cambridge Trainer",
        "path": "/cambridge",
        "description": "Speaking y writing con estructura de examen.",
    },
    "universidad_adultos": {
        "code": "UNIVERSIDAD_ADULTOS",
        "name": "ACCESO UNIVERSIDAD +25",
        "path": "/universidad-adultos",
        "description": "Sesiones cortas y simulacros tipo prueba.",
    },
    "eso_adultos": {
        "code": "ESO_ADULTOS",
        "name": "ACCESO ESO ADULTOS",
        "path": "/eso-adultos",
        "description": "Bloques simples, mini tests y progreso.",
    },
}
APP_ALIASES = {
    "profesor_particular": "profesor_particular",
    "profesor-particular": "profesor_particular",
    "diplomator": "diplomator",
    "gadea": "diplomator",
    "cambridge": "cambridge",
    "cambridgetrainer": "cambridge",
    "cambridge-trainer": "cambridge",
    "universidad_adultos": "universidad_adultos",
    "universidad-adultos": "universidad_adultos",
    "acceso-universidad-adultos": "universidad_adultos",
    "acceso_universidad_adultos": "universidad_adultos",
    "adult_uni": "universidad_adultos",
    "eso_adultos": "eso_adultos",
    "eso-adultos": "eso_adultos",
    "adult_eso": "eso_adultos",
}


def static_html(filename: str, fallback: Path) -> Response:
    path = STATIC_DIR / filename
    response_path = fallback if fallback.exists() else path
    headers = {
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        "Pragma": "no-cache", "Expires": "0",
    }
    if filename == "profesor-particular.html":
        # Both /profesor/demo and /profesor-particular use the same root asset routes.
        headers["X-Robots-Tag"] = "noindex, nofollow"
        html = response_path.read_text(encoding="utf-8")
        html = html.replace('src="./assets/', 'src="/assets/').replace('href="./assets/', 'href="/assets/')
        html = html.replace('src="./profesor-', 'src="/profesor-').replace('src="./temario-', 'src="/temario-')
        return HTMLResponse(html, headers=headers)
    return FileResponse(
        response_path,
        headers=headers,
    )


def marketing_path(filename: str) -> Path:
    static_path = STATIC_DIR / "marketing" / filename
    fallback = PROJECT_ROOT / "marketing" / "app_landings_demo" / filename
    return static_path if static_path.exists() else fallback


def marketing_file(filename: str, media_type: str | None = None) -> FileResponse:
    return FileResponse(
        marketing_path(filename),
        media_type=media_type,
        headers={
            "Cache-Control": "public, max-age=300",
        },
    )


def raster_response(path: Path, request: Request, *, max_age=86400):
    variant = path.with_name(path.stem + '-optimized.webp')
    if path.suffix == '.png' and 'image/webp' in request.headers.get('accept', '') and variant.exists():
        path = variant
    media = 'image/webp' if path.suffix == '.webp' else 'image/svg+xml' if path.suffix == '.svg' else 'image/png'
    return FileResponse(path, media_type=media, headers={'Cache-Control':f'public, max-age={max_age}', 'Vary':'Accept'})


def page_user_or_redirect(request: Request, db: Session, next_path: str) -> User | RedirectResponse:
    page_product = {
        "/app": "DIPLOMATOR", "/cambridge": "CAMBRIDGE",
        "/universidad-adultos": "UNIVERSIDAD_ADULTOS", "/eso-adultos": "ESO_ADULTOS",
        "/profesor-particular": "PROFESOR_PARTICULAR", "/facturas": "OCR_FACTURAS",
    }.get(next_path)
    if page_product:
        require_app_available(db, page_product)
    token = request.cookies.get("diplomator_access") or ""
    auth_header = request.headers.get("authorization") or ""
    if auth_header.lower().startswith("bearer "):
        token = auth_header.split(" ", 1)[1].strip()
    if not token:
        return RedirectResponse(f"/login?next={next_path}")
    try:
        user, _ = authenticated_session(db, token)
    except ValueError:
        return RedirectResponse(f"/login?next={next_path}")
    return user


def request_app_key(request: Request) -> str:
    raw = str(request.headers.get("x-client-app") or request.query_params.get("app") or "diplomator").strip().lower()
    return APP_ALIASES.get(raw, "diplomator")


def app_state_data(row: ClientState, app_key: str) -> dict:
    data = row.data or {}
    if not isinstance(data, dict):
        return {}
    apps = data.get("__apps")
    if isinstance(apps, dict):
        return apps.get(app_key, {})
    return data if app_key == "diplomator" else {}


def eso_state_etag(data: dict) -> str:
    """A content revision for ESO that needs no database migration."""
    canonical = json.dumps(data, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return '"eso-' + hashlib.sha256(canonical.encode("utf-8")).hexdigest() + '"'


def cambridge_state_etag(data: dict) -> str:
    canonical = json.dumps(data, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return '"cambridge-' + hashlib.sha256(canonical.encode("utf-8")).hexdigest() + '"'


def set_app_state_data(row: ClientState, app_key: str, payload: dict) -> None:
    current = row.data or {}
    if app_key == "diplomator" and "__apps" not in current:
        row.data = payload
        return
    apps = dict(current.get("__apps", {})) if isinstance(current, dict) else {}
    if "diplomator" not in apps and isinstance(current, dict) and current and "__apps" not in current:
        apps["diplomator"] = current
    apps[app_key] = payload
    row.data = {"__apps": apps}


def setting_value(db: Session, key: str) -> str:
    row = db.get(AppSetting, key)
    return (row.value if row else "").strip()


def chat_provider_config(db: Session, setting_key: str = "chat_provider", product: str = "", provider_override: str = "") -> tuple[str, str, str]:
    settings = get_settings()
    provider = (provider_override or app_ai_override(db, product, "points" if setting_key == "points_provider" else "chat").get("provider") or setting_value(db, setting_key) or setting_value(db, "chat_provider") or setting_value(db, "ai_provider") or settings.ai_provider).lower()
    openai_api_key = setting_value(db, "openai_api_key") or settings.openai_api_key
    groq_api_key = setting_value(db, "groq_api_key") or settings.groq_api_key
    gemini_api_key = setting_value(db, "gemini_api_key") or settings.gemini_api_key
    if provider == "groq":
        if not groq_api_key:
            raise HTTPException(status_code=500, detail="Falta GROQ_API_KEY.")
        if groq_api_key.startswith(("sk-", "sk-proj-")):
            raise HTTPException(status_code=500, detail="La clave guardada en Groq parece de OpenAI. Revisa Admin > IA.")
        return groq_api_key, str(settings.groq_chat_url), provider
    if provider == "gemini":
        if not gemini_api_key:
            raise HTTPException(status_code=500, detail="Falta GEMINI_API_KEY.")
        return gemini_api_key, str(settings.gemini_chat_url), provider
    if not openai_api_key:
        raise HTTPException(status_code=500, detail="Falta OPENAI_API_KEY.")
    if openai_api_key.startswith("gsk_"):
        raise HTTPException(status_code=500, detail="La clave guardada en OpenAI parece de Groq. Revisa Admin > IA.")
    return openai_api_key, str(settings.openai_chat_url), "openai"


def transcribe_provider_config(db: Session, product: str = "") -> tuple[str, str, str]:
    settings = get_settings()
    provider = (app_ai_override(db, product, "transcribe").get("provider") or setting_value(db, "transcribe_provider") or setting_value(db, "ai_provider") or settings.ai_provider).lower()
    if provider == "groq":
        api_key = setting_value(db, "groq_api_key") or settings.groq_api_key
        if not api_key:
            raise HTTPException(status_code=500, detail="Falta GROQ_API_KEY.")
        if api_key.startswith(("sk-", "sk-proj-")):
            raise HTTPException(status_code=500, detail="La clave guardada en Groq parece de OpenAI. Revisa Admin > IA.")
        return api_key, str(settings.groq_transcribe_url), provider
    api_key = setting_value(db, "openai_api_key") or settings.openai_api_key
    if not api_key:
        raise HTTPException(status_code=500, detail="Falta OPENAI_API_KEY.")
    if api_key.startswith("gsk_"):
        raise HTTPException(status_code=500, detail="La clave guardada en OpenAI parece de Groq. Revisa Admin > IA.")
    return api_key, str(settings.openai_transcribe_url), "openai"


def chat_model_for_purpose(db: Session, provider: str, purpose: str, product: str = "") -> str:
    override = app_ai_override(db, product, "points" if purpose == "points" else "chat")
    if override:
        return override["model"]
    if purpose == "points":
        return normalize_chat_model(provider, setting_value(db, "points_model") or setting_value(db, "chat_model") or default_chat_model(provider))
    return normalize_chat_model(provider, setting_value(db, "chat_model") or default_chat_model(provider))


def diplomator_point_options(db: Session) -> list[dict]:
    settings = get_settings()
    keys = {
        "groq": setting_value(db, "groq_api_key") or settings.groq_api_key,
        "openai": setting_value(db, "openai_api_key") or settings.openai_api_key,
        "gemini": setting_value(db, "gemini_api_key") or settings.gemini_api_key,
    }
    validators = {"groq": valid_groq_key, "openai": valid_openai_key, "gemini": valid_gemini_key}
    choices = {provider: list(models) for provider, models in DIPLOMATOR_POINT_MODELS.items()}
    override = app_ai_override(db, "DIPLOMATOR", "points")
    default_provider = (setting_value(db, "points_provider") or setting_value(db, "chat_provider") or settings.ai_provider).lower()
    if not override and default_provider in choices:
        choices[default_provider].insert(0, chat_model_for_purpose(db, default_provider, "points", "DIPLOMATOR"))
    if override and override.get("provider") in choices and override.get("model"):
        choices[override["provider"]].insert(0, override["model"])
    return [
        {"id": f"{provider}:{model}", "provider": provider, "model": model}
        for provider, models in choices.items() if validators[provider](keys[provider])
        for model in dict.fromkeys(models)
    ]


def vision_provider_config(db: Session, product: str = "") -> tuple[str, str, str, str]:
    settings = get_settings()
    openai_api_key = setting_value(db, "openai_api_key") or settings.openai_api_key
    gemini_api_key = setting_value(db, "gemini_api_key") or settings.gemini_api_key
    override = app_ai_override(db, product, "ocr")
    if override:
        provider = override["provider"]
        key = openai_api_key if provider == "openai" else gemini_api_key
        if not key:
            raise HTTPException(status_code=500, detail=f"Falta la clave de {provider} configurada para imágenes.")
        return key, str(settings.openai_chat_url if provider == "openai" else settings.gemini_chat_url), provider, override["model"]
    preferred = (setting_value(db, "chat_provider") or setting_value(db, "ai_provider") or settings.ai_provider).lower()

    if preferred == "gemini" and gemini_api_key:
        return gemini_api_key, str(settings.gemini_chat_url), "gemini", setting_value(db, "chat_model") or GEMINI_CHAT_DEFAULT
    if preferred == "openai" and openai_api_key:
        return openai_api_key, str(settings.openai_chat_url), "openai", setting_value(db, "chat_model") or "gpt-4o-mini"
    if openai_api_key:
        return openai_api_key, str(settings.openai_chat_url), "openai", "gpt-4o-mini"
    if gemini_api_key:
        return gemini_api_key, str(settings.gemini_chat_url), "gemini", GEMINI_CHAT_DEFAULT
    raise HTTPException(status_code=500, detail="OCR necesita OpenAI o Gemini configurado en Admin > IA.")


def image_data_url_from_payload(payload: dict) -> tuple[str, str]:
    image = str(payload.get("image") or "").strip()
    mime_type = str(payload.get("mime_type") or payload.get("contentType") or "image/png").strip().lower()
    allowed = {"image/png", "image/jpeg", "image/jpg", "image/webp"}
    if not image:
        raise HTTPException(status_code=400, detail="Falta la imagen.")
    if image.startswith("data:"):
        header, _, body = image.partition(",")
        if not body:
            raise HTTPException(status_code=400, detail="Imagen no valida.")
        mime_type = header[5:].split(";", 1)[0].lower() or mime_type
        image_b64 = body
    else:
        image_b64 = image
    if mime_type == "image/jpg":
        mime_type = "image/jpeg"
    if mime_type not in allowed:
        raise HTTPException(status_code=400, detail="Formato de imagen no soportado. Usa PNG, JPG o WEBP.")
    try:
        raw = base64.b64decode(image_b64, validate=True)
    except Exception as exc:
        raise HTTPException(status_code=400, detail="Imagen no valida.") from exc
    if len(raw) > 8 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Imagen demasiado grande. Maximo 8 MB.")
    return f"data:{mime_type};base64,{image_b64}", mime_type


def state_row(db: Session, user: User, *, for_update: bool = False) -> ClientState:
    query = select(ClientState).where(ClientState.organization_id == user.organization_id, ClientState.user_id == user.id)
    if for_update:
        query = query.with_for_update().execution_options(populate_existing=True)
    row = db.scalar(query)
    if row:
        return row
    row = ClientState(organization_id=user.organization_id, user_id=user.id, data={})
    db.add(row)
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        row = db.scalar(query)
        if row:
            return row
        raise
    return row


def token_usage(data: dict) -> tuple[int, int]:
    usage = data.get("usage") or {}
    return int(usage.get("prompt_tokens") or usage.get("input_tokens") or 0), int(usage.get("completion_tokens") or usage.get("output_tokens") or 0)


def product_code_for_app(app_key: str) -> str:
    return PRODUCTS.get(app_key, PRODUCTS["diplomator"])["code"]


@router.get("/api/resources")
def public_resources(app: str = "") -> dict:
    raw = str(app or "").strip().lower()
    app_key = APP_ALIASES.get(raw, raw)
    catalog = load_resource_catalog()
    return {"ok": True, "app": app_key, "resources": catalog.get(app_key, [])}


@router.post("/api/frontend-error")
def frontend_error(payload: dict, request: Request, user: User = Depends(current_user), db: Session = Depends(get_db)) -> dict:
    app_key = request_app_key(request)
    metadata = {
        "app": app_key,
        "product_code": product_code_for_app(app_key),
        "message": str(payload.get("message") or "")[:500],
        "source": str(payload.get("source") or "")[:300],
        "line": str(payload.get("line") or "")[:30],
        "column": str(payload.get("column") or "")[:30],
        "path": str(payload.get("path") or "")[:300],
    }
    audit(db, actor=user, organization_id=user.organization_id, action="frontend_error", entity_type="frontend", entity_id=app_key, metadata=metadata)
    db.commit()
    return {"ok": True}


def requested_credit_cost_from_payload(payload: dict, purpose: str) -> int:
    if purpose != "points":
        payload.pop("credit_cost", None)
        payload.pop("requested_points", None)
        return 1
    raw = payload.pop("requested_points", payload.pop("credit_cost", 1))
    try:
        cost = int(raw)
    except (TypeError, ValueError):
        cost = 1
    return max(1, min(cost, 50))


def points_credit_cost_from_content(content: str, fallback: int) -> int:
    try:
        body = json.loads(content)
    except (TypeError, ValueError, json.JSONDecodeError):
        return fallback
    points = body.get("points") if isinstance(body, dict) else None
    if isinstance(points, list) and points:
        return max(1, min(len(points), 50))
    return fallback


def ensure_credit_balance(db: Session, user: User, license_obj: License, credit_cost: int) -> None:
    if not license_obj.usage_limit:
        return
    # Serialize paid AI requests from the same account until usage is committed.
    lock_account(db, user)
    used = active_usage_count(db, user, license_obj)
    if used + credit_cost > license_obj.usage_limit:
        remaining = max(license_obj.usage_limit - used, 0)
        raise HTTPException(
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            detail=f"Creditos insuficientes. Te quedan {remaining} y esta generacion necesita {credit_cost}.",
        )


def record_usage(db: Session, user: User, model: str, input_tokens: int, output_tokens: int, product_code: str = "DIPLOMATOR", credit_cost: int = 1) -> None:
    for index in range(max(1, credit_cost)):
        db.add(
            UsageRecord(
                organization_id=user.organization_id,
                user_id=user.id,
                product_code=product_code,
                model=model,
                input_tokens=input_tokens if index == 0 else 0,
                output_tokens=output_tokens if index == 0 else 0,
                estimated_cost=Decimal("0"),
            )
        )


def provider_error(prefix: str, response: httpx.Response) -> HTTPException:
    if response.status_code in {408,429,500,502,503,504}:
        return HTTPException(503, 'La IA está ocupada temporalmente. Tus datos se conservan y no se han descontado créditos. Espera unos segundos y pulsa Reintentar.', headers={'Retry-After':'5'})
    if response.status_code in {401, 403}:
        detail = f"{prefix}: clave API no valida o proveedor mal seleccionado. Revisa Admin > IA."
    elif response.status_code == 404:
        detail = f"{prefix}: modelo o URL no disponible (404). En Admin > IA comprueba Gemini y selecciona {GEMINI_CHAT_DEFAULT} para Diplomator."
    else:
        detail = f"{prefix} ({response.status_code}). Revisa Admin > IA."
    logger.warning('provider_error status=%s context=%s', response.status_code, prefix)
    return HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail='El servicio de IA no está disponible en este momento. No se han descontado créditos. Tus datos se conservan; puedes reintentar más tarde o contactar con soporte.')


DEFAULT_TOPIC_STYLE_GUIDE = """Treat the selected topic as a strict boundary. Build a coherent oral presentation from the few angles that directly answer that exact topic; never force a standard history, impact, controversy or future section when it is not relevant. Prefer specific explanations, mechanisms, examples and dates that help explain the subject. Every paragraph must earn its place: remove generic introductions, broad international-relations filler, moral conclusions and nearby subjects that were not requested. The student profile controls language and difficulty only; it is never source material. Use natural transitions and an informed C1/C2 tone. Include only facts you can state confidently and never invent dates, statistics, institutions or quotations."""

POINTS_FOCUS_SYSTEM_PROMPT = """You write reliable oral-exam study notes for Diplomator. Follow the user's requested structure, length and vocabulary count where the subject permits. The requested number of points is a maximum: return fewer points when the exact topic does not support that many distinct, relevant ideas. Keep the points in a coherent order, preserve meaningful transitions between them, avoid repetition and stay within the quoted topic. Use concrete facts only when confident; never invent or imply verification. Follow the student's saved writing instructions when they support accuracy. Return only valid JSON."""


def add_points_focus_instruction(payload: dict) -> None:
    messages = payload.get("messages")
    if not isinstance(messages, list):
        return
    payload["messages"] = [{"role": "system", "content": POINTS_FOCUS_SYSTEM_PROMPT}, *messages]


def public_limits(db: Session | None = None) -> dict:
    settings = get_settings()
    limits = {
        "max_output_tokens": settings.max_output_tokens,
        "max_vocab": settings.max_vocab,
        "profile_chars": settings.profile_chars,
    }
    if db is not None:
        saved_guide = setting_value(db, "topic_style_guide")
        limits["topic_style_guide"] = (
            DEFAULT_TOPIC_STYLE_GUIDE
            if not saved_guide or saved_guide.startswith("Model the structure on strong Diplomator reference topics")
            else saved_guide
        )
    return limits


def active_usage_count(db: Session, user: User, license_obj: License) -> int:
    return usage_count_for_license(
        db,
        user.id,
        user.organization_id,
        license_obj.starts_at,
        license_obj.expires_at,
        license_obj.product_code,
    )


def public_app_user(db: Session, user: User, license_obj: License) -> dict:
    used_credits = active_usage_count(db, user, license_obj)
    total_credits = int(license_obj.usage_limit or 0)
    return {
        "id": str(user.id),
        "organization_id": str(user.organization_id),
        "license_key": license_obj.legacy_key or str(license_obj.id),
        "username": user.email,
        "has_password": True,
        "name": user.full_name or user.email,
        "email": user.email,
        "phone": "",
        "status": license_obj.status,
        "plan": license_obj.plan,
        "notes": "",
        "expires_at": license_obj.expires_at.isoformat(),
        "monthly_quota": total_credits,
        "usage_month": used_credits,
        "total_credits": total_credits,
        "used_credits": used_credits,
        "available_credits": None if total_credits == 0 else max(total_credits - used_credits, 0),
        "unlimited_credits": total_credits == 0,
        "google_connected": bool(user.google_sub),
        "drive_connected": bool(user.drive_refresh_token),
        "drive_folder_id": user.drive_folder_id or "",
        "created_at": user.created_at.isoformat(),
        "updated_at": user.updated_at.isoformat(),
        "last_used_at": "",
    }


def safe_document_name(value: str, default: str = "documento.doc") -> str:
    clean = re.sub(r"[<>:\"/\\|?*\x00-\x1F]+", "_", value or "").strip(" ._")
    return (clean or default)[:180]


def extract_drive_folder_id(value: str) -> str:
    raw = str(value or "").strip()
    if not raw:
        return ""
    patterns = [
        r"/folders/([A-Za-z0-9_-]+)",
        r"[?&]id=([A-Za-z0-9_-]+)",
        r"^([A-Za-z0-9_-]{10,})$",
    ]
    for pattern in patterns:
        match = re.search(pattern, raw)
        if match:
            return match.group(1)
    return raw[:255]


def safe_drive_path(parts: object) -> list[str]:
    if not isinstance(parts, list):
        return []
    cleaned: list[str] = []
    for part in parts[:6]:
        text = safe_document_name(str(part), "Carpeta")
        if text:
            cleaned.append(text[:80])
    return cleaned


@router.get("/health")
def health() -> dict:
    return {"ok": True, "app": "Apps Suite"}


@router.get("/api/public/release")
def public_release(response: Response) -> dict:
    from app.services.release_status import release_status
    response.headers['Cache-Control'] = 'no-store, max-age=0'
    response.headers['X-Robots-Tag'] = 'noindex, nofollow'
    return release_status()


@router.get("/")
@router.get("/index.html")
def root():
    return marketing_file("index.html", "text/html")


@router.get("/robots.txt")
def robots_txt():
    return Response("User-agent: *\nSitemap: https://educame.tech/sitemap.xml\n", media_type="text/plain")


@router.get("/sitemap.xml")
def sitemap_xml(db: Session = Depends(get_db)):
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        '  <url><loc>https://educame.tech/</loc></url>\n'
        '  <url><loc>https://educame.tech/profesor</loc></url>\n'
        '  <url><loc>https://educame.tech/profesor/materiales-para-clases</loc></url>\n'
        '  <url><loc>https://educame.tech/profesor/juegos-interactivos</loc></url>\n'
        '  <url><loc>https://educame.tech/profesor/temario-clases</loc></url>\n'
        '  <url><loc>https://educame.tech/profesor/accesos-alumnos</loc></url>\n'
        '  <url><loc>https://educame.tech/profesor/anuncios</loc></url>\n'
        '  <url><loc>https://educame.tech/profesor/anunciar</loc></url>\n'
        '  <url><loc>https://educame.tech/cambridge-info</loc></url>\n'
        '</urlset>\n'
    )
    from app.services.app_registry import registry
    private_paths = [path for item in registry(db)["apps"] if item["visibility"] == "privada" for path in (item["path"], item["landing"]) if path]
    xml = '\n'.join(line for line in xml.split('\n') if not any('https://educame.tech' + path in line for path in private_paths))
    return Response(xml, media_type="application/xml", headers={"Cache-Control": "no-store"})


@router.get("/suite")
def suite_public_page():
    return marketing_file("index.html", "text/html")


@router.get("/privacidad")
@router.get("/politica-de-privacidad")
def privacy_policy_page():
    return marketing_file("privacidad.html", "text/html")


@router.get("/aviso-legal")
def legal_notice_page():
    return marketing_file("aviso-legal.html", "text/html")


@router.get("/cookies")
def cookies_page():
    return marketing_file("cookies.html", "text/html")


@router.get("/profesor/condiciones")
def teacher_board_terms_page():
    return marketing_file("profesor-condiciones.html", "text/html")


HAZLOTU_PASSWORD_KEY = "hazlotu_access_password_hash"
HAZLOTU_COOKIE = "hazlotu_access"
HAZLOTU_ACCESS_SECONDS = 60 * 60 * 12


def hazlotu_access_token(password_hash: str, issued: int) -> str:
    fingerprint = hashlib.sha256(password_hash.encode()).hexdigest()[:16]
    payload = f"{issued}.{fingerprint}"
    signature = hmac.new(get_settings().jwt_secret.encode(), payload.encode(), hashlib.sha256).hexdigest()
    return f"{payload}.{signature}"


def hazlotu_access_valid(token: str, password_hash: str) -> bool:
    try:
        issued_text, fingerprint, signature = token.split(".")
        issued = int(issued_text)
    except (ValueError, TypeError):
        return False
    if issued > time.time() or time.time() - issued > HAZLOTU_ACCESS_SECONDS:
        return False
    expected = hazlotu_access_token(password_hash, issued)
    return hmac.compare_digest(token, expected)


def hazlotu_gate(error: bool = False, configured: bool = True, version: str = "1") -> HTMLResponse:
    message = '<p class="error" role="alert">Contraseña incorrecta. Inténtalo de nuevo.</p>' if error else ""
    form = ('<form action="/hazlo-tu/unlock" method="post"><label for="password">Contraseña de acceso</label>'
            '<input id="password" name="password" type="password" autocomplete="current-password" required autofocus>'
            f'<input type="hidden" name="version" value="{version}">'
            '<button type="submit">Entrar <span aria-hidden="true">→</span></button></form>') if configured else '<p class="pending">El acceso aún no está configurado. La contraseña se establece desde el panel de administración.</p>'
    html = f'''<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Acceso privado · HazloTú</title><link rel="icon" href="/assets/brand/hazlotu-logo.png"><style>*{{box-sizing:border-box}}body{{min-height:100dvh;margin:0;display:grid;place-items:center;padding:24px;background:radial-gradient(circle at 85% 10%,#cce9ff,transparent 35%),linear-gradient(135deg,#f7fbff,#eaf3ff);font-family:Inter,system-ui,sans-serif;color:#0b255d}}.card{{width:min(430px,100%);padding:36px;border:1px solid #d7e6fa;border-radius:26px;background:#fff;box-shadow:0 24px 70px #174a8b1c}}img{{width:68px;height:68px;object-fit:contain}}h1{{font-size:32px;letter-spacing:-.04em;margin:14px 0 6px}}p{{color:#637a9c;line-height:1.5;margin:0 0 25px}}label{{display:block;font-size:13px;font-weight:700;margin-bottom:8px}}input{{width:100%;height:48px;padding:12px 14px;border:1px solid #bfd4f0;border-radius:12px;font:inherit}}input:focus{{outline:3px solid #b9d8ff}}button{{width:100%;height:48px;margin-top:16px;border:0;border-radius:12px;background:#086bf3;color:#fff;font:inherit;font-weight:700;cursor:pointer}}.error{{color:#b52d47;margin:0 0 14px}}.pending{{margin:0 0 16px}}a{{display:inline-block;margin-top:22px;color:#3265aa;text-decoration:none;font-size:13px}}</style></head><body><main class="card"><img src="/assets/brand/hazlotu-logo.png" alt=""><h1>HazloTú</h1><p>Este proyecto es privado por ahora. Introduce la contraseña para verlo.</p>{message}{form}<a href="/">← Volver a las aplicaciones</a></main></body></html>'''
    return HTMLResponse(html, headers={"Cache-Control": "no-store"})


@router.get("/hazlatu")
@router.get("/hazlo-tu")
@router.get("/hazlatu.html")
@router.get("/hazlo-tu/v2")
def hazlatu_public_page(request: Request, db: Session = Depends(get_db)):
    if request.url.path not in {"/hazlo-tu", "/hazlo-tu/v2"}:
        return RedirectResponse("/hazlo-tu", status_code=308)
    require_app_available(db, "HAZLOTU")
    password_hash = setting_value(db, HAZLOTU_PASSWORD_KEY)
    version_two = request.url.path == "/hazlo-tu/v2"
    if not password_hash or not hazlotu_access_valid(request.cookies.get(HAZLOTU_COOKIE, ""), password_hash):
        return hazlotu_gate(request.query_params.get("error") == "1", bool(password_hash), "2" if version_two else "1")
    if version_two:
        first, last = appointment_window()
        template = (STATIC_DIR / "hazlotu-v2.html").read_text(encoding="utf-8")
        hours = "".join(f'<option value="{hour}">{hour}</option>' for hour in HOURS)
        html = template.replace("{{first}}", first.isoformat()).replace("{{last}}", last.isoformat()).replace("{{hours}}", hours)
        return HTMLResponse(html, headers={"Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow"})
    response = marketing_file("hazlatu.html", "text/html")
    response.headers["Cache-Control"] = "private, no-store"
    return response


@router.post("/hazlo-tu/unlock")
async def hazlotu_unlock(request: Request, db: Session = Depends(get_db)):
    require_app_available(db, "HAZLOTU")
    rate_limit_key(f"hazlotu:{request.client.host if request.client else 'unknown'}", limit=15)
    body = await request.body()
    if len(body) > 4096:
        raise HTTPException(status_code=413, detail="Solicitud demasiado grande.")
    fields = parse_qs(body.decode("utf-8", errors="replace"))
    password = fields.get("password", [""])[0]
    target = "/hazlo-tu/v2" if fields.get("version") == ["2"] else "/hazlo-tu"
    password_hash = setting_value(db, HAZLOTU_PASSWORD_KEY)
    if not password_hash or not verify_password(password, password_hash):
        return RedirectResponse(f"{target}?error=1", status_code=303, headers={"Cache-Control": "no-store"})
    response = RedirectResponse(target, status_code=303, headers={"Cache-Control": "no-store"})
    response.set_cookie(HAZLOTU_COOKIE, hazlotu_access_token(password_hash, int(time.time())), max_age=HAZLOTU_ACCESS_SECONDS, secure=get_settings().cookie_secure, httponly=True, samesite="lax", path="/hazlo-tu")
    return response


@router.post("/hazlo-tu/citas", status_code=202)
def request_hazlotu_appointment(payload: AppointmentRequest, request: Request, db: Session = Depends(get_db)):
    require_app_available(db, "HAZLOTU")
    password_hash = setting_value(db, HAZLOTU_PASSWORD_KEY)
    if not password_hash or not hazlotu_access_valid(request.cookies.get(HAZLOTU_COOKIE, ""), password_hash):
        raise HTTPException(401, "Vuelve a entrar en HazloTú para enviar la solicitud.")
    if request.headers.get("content-type", "").split(";")[0].strip().lower() != "application/json":
        raise HTTPException(415, "Envía la solicitud desde el calendario.")
    rate_limit_key(f"hazlotu-citas:{request.client.host if request.client else 'unknown'}", limit=20)
    save_appointment(db, payload)
    return {"status": "pending"}


@router.get("/marketing-assets/demo-shared.css")
@router.get("/demo-shared.css")
def marketing_css():
    return marketing_file("demo-shared.css", "text/css")


@router.get("/marketing-assets/demo-shared.js")
@router.get("/demo-shared.js")
def marketing_js():
    return marketing_file("demo-shared.js", "application/javascript")


@router.get("/marketing-assets/{filename}")
def marketing_asset(filename: str):
    allowed = {
        "flujo-pantallas-suite.png": "image/png",
        "roadmap-suite-terraza.png": "image/png",
        "roadmap-suite-terraza-3-fases.png": "image/png",
        "simple-flow.svg": "image/svg+xml",
    }
    if filename not in allowed:
        raise HTTPException(status_code=404, detail="Asset no encontrado.")
    return marketing_file(filename, allowed[filename])


@router.get("/assets/landing/{filename}")
def eso_landing_asset(filename: str, request: Request):
    if filename not in {"cambridge-hero-v1.png", "eso-study-desk.png", "profesor-dashboard.png", "profesor-materiales.png", "profesor-clases-apoyo.png", "profesor-hero-app-v3.png", "profesor-hero-app-v4.png", "eso-dashboard.png", "eso-mobile.png", "profesor-mobile.png", "diplomator-dashboard.png", "diplomator-mobile.png", "facturas-dashboard.png", "facturas-mobile.png"}:
        raise HTTPException(status_code=404, detail="Asset no encontrado.")
    return raster_response(marketing_path(f"assets/landing/{filename}"), request, max_age=300)


@router.get("/assets/cambridge-games/{filename}")
def cambridge_game_illustration(filename: str, request: Request):
    if filename not in {"open-cloze-editor-v1.png", "word-formation-forge-v1.png", "writing-mailroom-v1.png", "c1-research-desk-v1.webp", "c2-editorial-observatory-v1.webp", "c1-debate-room-v1.webp", "c2-precision-press-v1.webp"}:
        raise HTTPException(status_code=404, detail="Ilustración no encontrada.")
    local_path = PROJECT_ROOT / "apps" / "cambridge" / "assets" / "games" / filename
    static_path = STATIC_DIR / "assets" / "cambridge-games" / filename
    path = local_path if local_path.exists() else static_path
    if not path.exists():
        raise HTTPException(status_code=404, detail="Ilustración no encontrada.")
    return raster_response(path, request)


@router.get("/assets/cambridge-studio/{filename}")
def cambridge_studio_asset(filename: str):
    if filename not in {'studio.css', 'landing.css', 'landing-preview.js', 'word-bridge-preview-v1.webp',
                        'last-train-station-v1.webp', 'last-train-sprite-v1.webp',
                        'games.css', 'games.js', 'expansion.js', 'journey.css', 'route.css', 'route-coast-v1.webp', 'bridge-world-v1.webp', 'guide-v1.webp',
                        'route-atlas-v1.webp', 'route-editor-v1.webp', 'route-archive-v1.webp', 'route-machine-v1.webp',
                        'route-forge-v1.webp', 'route-mailroom-v1.webp', 'route-research-v1.webp', 'route-debate-v1.webp',
                        'route-observatory-v1.webp', 'route-press-v1.webp',
                        'academy-v2.webp', 'academy-card-v2.webp', 'route-card-v2.webp',
                        'games-card-v2.webp', 'writing-card-v2.webp', 'audio-card-v2.webp', 'progress-card-v2.webp'}:
        raise HTTPException(404, 'Recurso no encontrado.')
    local = PROJECT_ROOT / 'apps' / 'cambridge' / 'assets' / 'studio' / filename
    packaged = STATIC_DIR / 'assets' / 'cambridge-studio' / filename
    path = local if local.is_file() else packaged
    if not path.is_file():
        raise HTTPException(404, 'Recurso no encontrado.')
    return FileResponse(path, media_type='text/css' if filename.endswith('.css') else 'text/javascript' if filename.endswith('.js') else 'image/webp',
                        headers={'Cache-Control': 'public, max-age=86400'})


@router.get("/assets/lighthouse/{filename}")
def lighthouse_asset(filename: str):
    media_type = {"game.css": "text/css", "game.js": "text/javascript", "archipelago-v1.webp": "image/webp"}.get(filename)
    if not media_type:
        raise HTTPException(404, "Recurso no encontrado.")
    path = STATIC_DIR / "assets" / "lighthouse" / filename
    if not path.is_file():
        raise HTTPException(404, "Recurso no encontrado.")
    return FileResponse(path, media_type=media_type, headers={"Cache-Control": "public, max-age=86400"})


@router.get("/assets/study-appearance/{filename}")
def study_appearance_asset(filename: str):
    media_type = {
        "appearance.css": "text/css", "appearance.js": "text/javascript",
        "english-club-v1.webp": "image/webp", "english-library-v1.webp": "image/webp",
        "eso-courtyard-v1.webp": "image/webp", "eso-observatory-v1.webp": "image/webp",
    }.get(filename)
    path = STATIC_DIR / "assets" / "study-appearance" / filename
    if not media_type or not path.is_file():
        raise HTTPException(404, "Recurso no encontrado.")
    return FileResponse(path, media_type=media_type, headers={"Cache-Control": "public, max-age=86400"})


@router.get("/assets/listening/{filename}")
def cambridge_listening_asset(filename: str):
    allowed = {"b2-short-extracts.json", "b2-sentence-completion.json", "b2-repair-workshop.wav", "b2-multiple-matching.json", "b2-interview.json", "b2-city-wildlife-interview.wav",
               "b2-festival-brief.wav", "c1-library-brief.wav", "c2-metrics-brief.wav"} | {
        f"b2-{name}.wav" for name in (
            "museum", "station", "cookery", "volunteer", "concert", "science", "job", "library"
        )
    } | {f"b2-matching-{name}.wav" for name in ("pottery", "photography", "gardening", "music", "woodwork")}
    if filename not in allowed:
        raise HTTPException(status_code=404, detail="Audio no encontrado.")
    local_path = PROJECT_ROOT / "apps" / "cambridge" / "assets" / "listening" / filename
    static_path = STATIC_DIR / "assets" / "listening" / filename
    path = local_path if local_path.exists() else static_path
    if not path.exists():
        raise HTTPException(status_code=404, detail="Audio no encontrado.")
    media_type = "application/json" if filename.endswith(".json") else "audio/wav"
    return FileResponse(path, media_type=media_type, headers={"Cache-Control": "public, max-age=86400"})


@router.get("/assets/diplomator-refresh.css")
def diplomator_refresh_styles():
    local_path = PROJECT_ROOT / "apps" / "diplomator" / "assets" / "diplomator-refresh.css"
    static_path = STATIC_DIR / "assets" / "diplomator-refresh.css"
    path = local_path if local_path.exists() else static_path
    if not path.exists():
        raise HTTPException(status_code=404, detail="Estilos no encontrados.")
    return FileResponse(path, media_type="text/css", headers={"Cache-Control": "public, max-age=3600"})


@router.get("/assets/eso-final.css")
@router.get("/assets/eso-math-scenes.css")
@router.get("/assets/eso-english-mission-scenes.css")
@router.get("/assets/eso-mission-boards.css")
@router.get("/assets/eso-games.js")
@router.get("/assets/eso-state-recovery.js")
@router.get("/assets/eso-english-missions.js")
@router.get("/assets/eso-math-missions.js")
@router.get("/assets/eso-language-missions.js")
@router.get("/assets/eso-geography-missions.js")
@router.get("/assets/eso-history-missions.js")
@router.get("/assets/eso-science-missions.js")
@router.get("/assets/eso-external-games.js")
def eso_app_assets(request: Request):
    filename = request.url.path.rsplit("/", 1)[-1]
    static_path = STATIC_DIR / "assets" / filename
    fallback = PROJECT_ROOT / "apps" / "e25" / "assets" / filename
    path = static_path if static_path.exists() else fallback
    if not path.exists():
        raise HTTPException(status_code=404, detail="Archivo no encontrado.")
    media_type = "text/css" if filename.endswith(".css") else "application/javascript"
    return FileResponse(path, media_type=media_type, headers={"Cache-Control": "public, max-age=3600"})


@router.get("/assets/subjects/{filename}")
def eso_subject_icon(filename: str):
    if filename not in {"lengua.svg", "ingles.svg", "geografia.svg", "historia.svg", "matematicas.svg", "ciencias.svg"}:
        raise HTTPException(status_code=404, detail="Icono no encontrado.")
    static_path = STATIC_DIR / "assets" / "subjects" / filename
    fallback = PROJECT_ROOT / "apps" / "e25" / "assets" / "subjects" / filename
    path = static_path if static_path.exists() else fallback
    if not path.exists():
        raise HTTPException(status_code=404, detail="Icono no encontrado.")
    return FileResponse(path, media_type="image/svg+xml", headers={"Cache-Control": "public, max-age=86400"})


@router.get("/profesor-temario.js")
def profesor_temario_catalogue():
    local_path = PROJECT_ROOT / "apps" / "profesor" / "profesor-temario.js"
    static_path = STATIC_DIR / "assets" / "profesor-temario.js"
    path = local_path if local_path.exists() else static_path
    if not path.exists():
        raise HTTPException(status_code=404, detail="Temario no encontrado.")
    return FileResponse(path, media_type="text/javascript", headers={"Cache-Control": "public, max-age=3600"})


@router.get("/profesor-spanish.js")
@router.get("/profesor-temario-revision.js")
@router.get("/profesor-support.js")
@router.get("/temario-presentation.js")
@router.get("/profesor-temario-depth.js")
@router.get("/profesor-sentence-board.js")
@router.get("/profesor-puzzle-boards.js")
@router.get("/profesor-challenge-games.js")
@router.get("/profesor-notifications.js")
@router.get("/app-notifications.js")
@router.get("/app-session.js")
@router.get("/profesor-subjects.js")
@router.get("/profesor-profile.js")
@router.get("/profesor-public-games-extra.js")
@router.get("/profesor-external-games.js")
@router.get("/profesor-mini-games.js")
@router.get("/profesor-activity-play.js")
@router.get("/profesor-generator.js")
@router.get("/profesor-rich-text.js")
@router.get("/profesor-access.js")
@router.get("/profesor-state-history.js")
@router.get("/profesor-editor-recovery.js")
@router.get("/profesor-live-sync.js")
@router.get("/profesor-live.js")
@router.get("/profesor-uploaded-topics.js")
def profesor_support_script(request: Request):
    filename = request.url.path.rsplit("/", 1)[-1]
    local_path = PROJECT_ROOT / "apps" / "profesor" / filename
    static_path = STATIC_DIR / "assets" / filename
    path = local_path if local_path.exists() else static_path
    if not path.exists():
        raise HTTPException(status_code=404, detail="Recurso de Profesor Particular no encontrado.")
    return FileResponse(path, media_type="text/javascript", headers={"Cache-Control": "public, max-age=3600"})


@router.get("/assets/profesor-final.css")
@router.get("/assets/profesor-home.css")
@router.get("/assets/profesor-studio.css")
@router.get("/assets/profesor-temario.css")
@router.get("/assets/profesor-activity-play.css")
@router.get("/assets/profesor-game-theme.css")
@router.get("/assets/profesor-game-ages.css")
@router.get("/assets/profesor-pasapalabra-theme.css")
@router.get("/assets/profesor-flashcard-theme.css")
@router.get("/assets/profesor-game-usability.css")
@router.get("/assets/profesor-timeline-theme.css")
@router.get("/assets/profesor-puzzle-theme.css")
@router.get("/assets/profesor-challenge-games.css")
@router.get("/assets/profesor-notifications.css")
@router.get("/assets/app-notifications.css")
@router.get("/assets/profesor-profile.css")
@router.get("/assets/profesor-mini-games.css")
@router.get("/assets/profesor-sentence-theme.css")
@router.get("/assets/profesor-memory-theme.css")
@router.get("/assets/profesor-wordsearch-theme.css")
@router.get("/assets/profesor-hangman-theme.css")
@router.get("/assets/profesor-generator.css")
@router.get("/assets/profesor-access.css")
@router.get("/assets/profesor-dashboard.css")
@router.get("/assets/profesor-academy-theme.css")
@router.get("/assets/profesor-appearance.css")
@router.get("/assets/profesor-public-games.css")
@router.get("/assets/profesor-public-games-extra.css")
@router.get("/assets/profesor-public-english.css")
@router.get("/assets/profesor-public-math.css")
@router.get("/assets/profesor-public-language.css")
@router.get("/assets/profesor-public-social-spanish.css")
@router.get("/assets/profesor-external-games.css")
@router.get("/assets/profesor-matching-scenes.css")
@router.get("/assets/profesor-matching-pack-one.css")
@router.get("/assets/profesor-matching-pack-two.css")
@router.get("/assets/profesor-matching-pack-three.css")
@router.get("/assets/profesor-race-pack-four.css")
@router.get("/assets/profesor-race-pack-five.css")
@router.get("/assets/profesor-race-pack-six.css")
@router.get("/assets/profesor-race-scenes.css")
@router.get("/assets/profesor-bingo-scenes.css")
@router.get("/assets/profesor-bingo-pack-seven.css")
@router.get("/assets/profesor-bingo-pack-eight.css")
@router.get("/assets/profesor-choice-pack-nine.css")
@router.get("/assets/profesor-choice-pack-ten.css")
@router.get("/assets/profesor-choice-pack-eleven.css")
@router.get("/assets/profesor-memory-pack-twelve.css")
@router.get("/assets/profesor-order-pack-thirteen.css")
@router.get("/assets/profesor-special-pack-fourteen.css")
@router.get("/assets/profesor-special-pack-fifteen.css")
@router.get("/assets/profesor-live.css")
@router.get("/assets/profesor-uploaded-topics.css")
def profesor_final_styles(request: Request):
    filename = request.url.path.rsplit("/", 1)[-1]
    local_path = PROJECT_ROOT / "apps" / "profesor" / "assets" / filename
    static_path = STATIC_DIR / "assets" / filename
    path = local_path if local_path.exists() else static_path
    if not path.exists():
        raise HTTPException(status_code=404, detail="Estilos de Profesor Particular no encontrados.")
    return FileResponse(path, media_type="text/css", headers={"Cache-Control": "public, max-age=3600"})


@router.get("/assets/profesor-study-room.png")
@router.get("/assets/profesor-study-preview.webp")
@router.get("/assets/profesor-academy-preview.webp")
@router.get("/assets/profesor-academy-room.webp")
@router.get("/assets/profesor-academy-paper.webp")
def profesor_study_room(request: Request):
    filename = request.url.path.rsplit("/", 1)[-1]
    local_path = PROJECT_ROOT / "apps" / "profesor" / "assets" / filename
    static_path = STATIC_DIR / "assets" / filename
    path = local_path if local_path.exists() else static_path
    if not path.exists():
        raise HTTPException(status_code=404, detail="Fondo de Profesor Particular no encontrado.")
    media_type = "image/webp" if filename.endswith(".webp") else "image/png"
    return FileResponse(path, media_type=media_type, headers={"Cache-Control": "public, max-age=86400"})


@router.get("/assets/games/{filename}")
def profesor_game_illustration(filename: str, request: Request):
    base_files = {
        "access-session.svg",
        "pasapalabra-stage.png",
        "wordsearch-stage.png",
        "hangman-stage.png",
        "memory-stage.png",
        "sentence-stage.png",
        "timeline-stage.png",
        "flashcard-stage.png",
        "profesor-play-child-v1.webp",
        "profesor-play-teen-v1.webp",
        "basic-boolean.webp",
        "basic-classify.webp",
        "basic-gaps.webp",
        "basic-multigaps.webp",
        "basic-numeric.webp",
        "basic-order.webp",
        "basic-pairs.webp",
        "basic-problem.webp",
        "basic-quiz.webp",
        "basic-reading.webp",
        "basic-short.webp",
        "crossword.webp",
        "dragdrop.webp",
        "error.webp",
        "flashcards.webp",
        "hangman.webp",
        "memory.webp",
        "mystery.webp",
        "intruder.webp",
        "bingo.webp",
        "multiselect.webp",
        "table.webp",
        "cipher.webp",
        "race.webp",
        "games-overview.webp",
        "pasapalabra.webp",
        "sentence.webp",
        "timeline.webp",
        "uploaded-material.webp",
        "wordsearch.webp",
        "eso-english-travel.webp",
        "eso-english-desk.webp",
        "eso-geo-valley-v1.webp",
        "eso-digital-safety-v1.webp",
        "eso-medieval-city-v1.webp",
        "eso-spreadsheet-v1.webp",
        "eso-history-music-v1.webp",
        "eso-earth-observatory-v1.webp",
        "eso-reservoir-v1.webp",
        "eso-garden-plan-v1.webp",
        "eso-bike-rental-v1.webp",
        "eso-neighborhood-survey-v1.webp",
        "eso-moving-boxes-v1.webp",
        "eso-thermometers-v1.webp",
        "eso-information-point-v1.webp",
        "eso-spain-europe-atlas-v1.webp",
        "eso-logic-workbench-v1.webp",
        "eso-sustainable-center-v1.webp",
        "eso-english-cafe.webp",
        "public-tren-decenas.webp",
        "public-tren-wagon-v2.png",
        "public-laboratorio-stations-v2.webp",
        "public-archivo-drawers-v2.webp",
        "public-redaccion-diagrams-v2.webp",
        "public-atlas-channels-v2.webp",
        "public-hemeroteca-vitrines-v2.webp",
        "public-mercado-counter-v2.webp",
        "public-observatorio-astrolabe-v2.webp",
        "public-laboratorio-mixtures-board-v2.webp",
        "public-feria-booth-board-v2.webp",
        "public-ruta-cablecar-board-v2.webp",
        "public-cocina-racionales-board-v2.webp",
        "public-mercado-checkout-board-v2.webp",
        "public-torre-radicales-board-v2.webp",
        "public-pista-movimiento-board-v2.webp",
        "public-complejos-coordinate-board-v2.webp",
        "public-cinematica-sensors-board-v2.webp",
        "public-matrices-gate-board-v2.webp",
        "public-ondas-optics-board-v2.webp",
        "public-cronica-diary-board-v2.webp",
        "public-matices-studio-board-v2.webp",
        "public-aeropuerto-departures-board-v2.webp",
        "public-atlas-anatomy-board-v2.webp",
        "public-atlas-expedition-board-v2.webp",
        "public-expositivo-magazine-board-v2.webp",
        "public-migraciones-map-board-v2.webp",
        "public-atomo-lab-board-v2.webp",
        "public-nutricion-atlas-board-v2.webp",
        "public-asamblea-cork-board-v2.webp",
        "public-contemporaneo-archive-board-v2.webp",
        "public-comentario-manuscript-board-v2.webp",
        "public-isla-signboards-v2.webp",
        "public-habitos-studio-panels-v2.webp",
        "public-cine-filmframes-v2.webp",
        "public-viajes-diary-entries-v2.webp",
        "public-portal-conditional-keys-v2.webp",
        "public-advanced-tenses-timeline-v2.webp",
        "public-inference-evidence-notes-v2.webp",
        "public-album-memory-captions-v2.webp",
        "public-subjunctive-bridge-tablets-v2.webp",
        "public-interpretation-editor-slips-v2.webp",
        "public-word-factory-cards-v2.webp",
        "public-bilingual-backpack-cards-v2.webp",
        "public-past-portal-cards-v2.webp",
        "public-greetings-plaza-cards-v2.webp",
        "public-safari-sentence-board-v2.webp",
        "public-city-directions-board-v2.webp",
        "public-tenses-station-board-v2.webp",
        "public-butterfly-garden-board-v2.webp",
        "public-greenhouse-notebook-board-v2.webp",
        "public-fabrica-palabras.webp",
        "public-mochila-bilingue.webp",
        "public-exploradores-sentidos.webp",
        "public-mercado-monedas.webp",
        "public-detectives-signos.webp",
        "public-safari-parque.webp",
        "public-jardin-mariposa.webp",
        "public-observatorio-numeros.webp",
        "public-biblioteca-secreta.webp",
        "public-aeropuerto-habitos.webp",
        "public-bosque-vivo.webp",
        "public-bosque-fieldbook-v2.png",
        "public-cocina-fracciones.webp",
        "public-isla-tildes.webp",
        "public-ciudad-direcciones.webp",
        "public-laboratorio-mezclas.webp",
        "public-feria-porcentajes.webp",
        "public-redaccion-titulares.webp",
        "public-redaccion-trays-v2.png",
        "public-portal-pasado.webp",
        "public-taller-circuitos.webp",
        "public-observatorio-decimales.webp",
        "public-agencia-oraciones.webp",
        "public-senses-explorer-board-v2.webp",
        "public-punctuation-detective-board-v2.webp",
        "public-secret-library-board-v2.webp",
        "public-grammar-agency-board-v2.webp",
        "public-fraction-recipe-board-v2.webp",
        "public-decimal-tanks-board-v2.webp",
        "public-circuit-workbench-board-v2.webp",
        "eso-math-market-checkout-v2.webp",
        "eso-math-fruit-order-v2.webp",
        "eso-math-invoice-desk-v2.webp",
        "eso-math-recipe-kitchen-v2.webp",
        "eso-english-library-board-v2.webp",
        "eso-english-city-board-v2.webp",
        "eso-english-calendar-board-v2.webp",
        "eso-english-email-board-v2.webp",
        "public-estacion-tiempos.webp",
        "public-atlas-cuerpo.webp",
        "public-ruta-bajo-cero.webp",
        "public-central-mensajes.webp",
        "public-central-dossier-v2.png",
        "public-estudio-habitos.webp",
        "public-invernadero-cientifico.webp",
        "public-atlas-explorador.webp",
    }
    allowed = base_files | {f"mature-{name}" for name in base_files if name.endswith(".webp") and not name.startswith("public-") and name != "uploaded-material.webp"}
    if filename not in allowed and not re.fullmatch(r"public-[a-z0-9-]+\.webp", filename):
        raise HTTPException(status_code=404, detail="Ilustración de actividad no encontrada.")
    local_path = PROJECT_ROOT / "apps" / "profesor" / "assets" / "games" / filename
    static_path = STATIC_DIR / "assets" / "games" / filename
    path = local_path if local_path.exists() else static_path
    if not path.exists():
        raise HTTPException(status_code=404, detail="Ilustración de actividad no encontrada.")
    media_type = "image/svg+xml" if filename.endswith(".svg") else "image/png" if filename.endswith(".png") else "image/webp"
    return raster_response(path, request)


@router.get("/assets/vendor/katex/{filename:path}")
def profesor_math_asset(filename: str):
    root = PROJECT_ROOT / "apps" / "profesor" / "assets" / "vendor" / "katex"
    if not root.exists():
        root = STATIC_DIR / "assets" / "vendor" / "katex"
    path = (root / filename).resolve()
    if not path.is_relative_to(root.resolve()) or not path.is_file() or path.suffix not in ('.js', '.css', '.woff2'):
        raise HTTPException(404, "Recurso no encontrado.")
    return FileResponse(path, headers={"Cache-Control": "public, max-age=86400"})


@router.get("/assets/brand/{filename}")
def brand_asset(filename: str):
    if filename == "facturas.svg":
        return marketing_file("assets/brand/facturas.svg", "image/svg+xml")
    allowed = {
        "u25-simple.png",
        "u25-full.png",
        "eso-simple.png",
        "profesor-simple-v2.png",
        "profesor-full-v2.png",
        "eso-simple-v2.png",
        "eso-full-v2.png",
        "eso-full.png",
        "ingles-simple.png",
        "ingles-full.png",
        "diplomator-simple.png",
        "diplomator-simple-v2.png",
        "diplomator-full-v2.png",
        "diplomator-white-v2.png",
        "diplomator-full.png",
        "hazlotu-logo.png",
        "teacher-ai.png",
    }
    if filename not in allowed:
        raise HTTPException(status_code=404, detail="Asset no encontrado.")
    candidates = (
        STATIC_DIR / "assets" / "brand" / filename,
        STATIC_DIR / "marketing" / "assets" / "brand" / filename,
        PROJECT_ROOT / "marketing" / "app_landings_demo" / "assets" / "brand" / filename,
    )
    path = next((candidate for candidate in candidates if candidate.exists()), candidates[-1])
    if not path.exists():
        raise HTTPException(status_code=404, detail="Asset no encontrado.")
    return FileResponse(path, media_type="image/png", headers={"Cache-Control": "public, max-age=3600"})


@router.get("/assets/desk/{filename}")
def eso_desk_asset(filename: str):
    allowed = {
        "room.svg", "items.svg", "room-warm.png",
        "desk-light.png", "chair-blue.png", "lamp-blue.png", "plant-small.png",
        "desk-oak.png", "chair-comfort.png", "lamp-warm.png", "plant-monstera.png",
        "shelf-wood.png", "poster-focus.png", "poster-steps.png", "mug-steps.png",
        "plant-olive.png", "trophy-first.png",
        "globe-study.png", "clock-focus.png",
        "rug-blue.webp", "rug-sand.webp", "books-study.webp", "books-reference.webp",
    }
    if filename not in allowed:
        raise HTTPException(status_code=404, detail="Asset no encontrado.")
    static_path = STATIC_DIR / "assets" / "desk" / filename
    fallback = PROJECT_ROOT / "apps" / "e25" / "assets" / "desk" / filename
    path = static_path if static_path.exists() else fallback
    if not path.exists():
        raise HTTPException(status_code=404, detail="Asset no encontrado.")
    media_type = "image/png" if filename.endswith(".png") else "image/webp" if filename.endswith(".webp") else "image/svg+xml"
    return FileResponse(path, media_type=media_type, headers={"Cache-Control": "public, max-age=86400"})


@router.get("/diplomator")
@router.get("/diplomator.html")
def diplomator_public_page():
    return marketing_file("diplomator.html", "text/html")


@router.get("/cambridge-info")
@router.get("/cambridge.html")
def cambridge_public_page():
    return marketing_file("cambridge.html", "text/html")


@router.get("/universidad-25-info")
@router.get("/u25")
@router.get("/universidad-25.html")
def universidad_public_page():
    if is_hidden("UNIVERSIDAD_ADULTOS"):
        raise HTTPException(status_code=404)
    return marketing_file("universidad-25.html", "text/html")


@router.get("/eso-adultos-info")
@router.get("/e25")
@router.get("/eso-adultos.html")
def eso_public_page():
    return marketing_file("eso-adultos.html", "text/html")


@router.get("/ocr-facturas")
def ocr_facturas_landing():
    if is_hidden("OCR_FACTURAS"):
        raise HTTPException(status_code=404)
    return marketing_file("ocr-facturas.html", "text/html")


@router.get("/profesor")
def profesor_landing():
    return marketing_file("profesor-particular.html", "text/html")


@router.get("/profesor/seo.css")
def profesor_seo_styles():
    return marketing_file("profesor-seo.css", "text/css")


@router.get("/profesor/materiales-para-clases")
def profesor_materiales_landing():
    return marketing_file("profesor-materiales-para-clases.html", "text/html")


@router.get("/profesor/juegos-interactivos")
def profesor_juegos_landing():
    return marketing_file("profesor-juegos-interactivos.html", "text/html")


@router.get("/profesor/temario-clases")
def profesor_temario_landing():
    return marketing_file("profesor-temario-clases.html", "text/html")


@router.get("/profesor/accesos-alumnos")
def profesor_accesos_landing():
    return marketing_file("profesor-accesos-alumnos.html", "text/html")


@router.get("/profesor/clases-de-apoyo")
def profesor_apoyo_redirect():
    return RedirectResponse("/profesor/accesos-alumnos", status_code=308)


@router.get("/profesor/anunciar")
@router.get("/profesor/anuncios")
@router.get("/profesor/anuncios/{ad_id}")
def profesor_ads_page(request: Request):
    if request.url.path == "/profesor/anunciar":
        html = marketing_path("profesor-anuncios.html").read_text(encoding="utf-8")
        html = html.replace(
            "Tablón de profesores particulares por asignatura | Profesor Particular",
            "Anúnciate gratis y encuentra alumnos | Profesor Particular",
            1,
        ).replace(
            "Busca profesores particulares para clases de apoyo y refuerzo. Filtra los anuncios por asignatura y consulta curso, ubicación y forma de contacto.",
            "Publica gratis tu anuncio de clases particulares para que nuevos alumnos te encuentren por asignatura, curso y ubicación. Sin crear una cuenta.",
            1,
        ).replace(
            "Tablón de profesores particulares | Profesor Particular",
            "Anúnciate gratis para encontrar alumnos | Profesor Particular",
            1,
        ).replace(
            "Encuentra profesores de apoyo por asignatura y consulta sus anuncios.",
            "Publica gratis un anuncio de clases particulares por asignatura, curso y ubicación.",
            1,
        ).replace(
            "https://educame.tech/profesor/anuncios",
            "https://educame.tech/profesor/anunciar",
            2,
        ).replace(
            '<h1 id="pageTitle">Encuentra a tu próximo profesor</h1>',
            '<h1 id="pageTitle">Anúnciate gratis para encontrar alumnos</h1>',
            1,
        )
        return HTMLResponse(html, headers={"Cache-Control": "public, max-age=300"})
    return marketing_file("profesor-anuncios.html", "text/html")


@router.get("/profesor/anunciar/gestionar")
def profesor_ads_manage_page():
    response = marketing_file("profesor-anuncios.html", "text/html")
    response.headers["Cache-Control"] = "no-store"
    response.headers["X-Robots-Tag"] = "noindex, nofollow"
    return response


@router.get("/profesor-info")
def profesor_landing_alias():
    return RedirectResponse("/profesor", status_code=308)


@router.get("/profesor/demo")
def profesor_demo():
    return static_html("profesor-particular.html", PROJECT_ROOT / "apps" / "profesor" / "index.html")


@router.get("/login")
@router.get("/profesor/login")
@router.get("/profesor/register")
@router.get("/e25/register")
@router.get("/u25/login")
@router.get("/e25/login")
@router.get("/cambridge-info/login")
@router.get("/diplomator/login")
@router.get("/facturas/login")
def login_page(request: Request):
    if request.url.path == "/facturas/login" and is_hidden("OCR_FACTURAS"):
        raise HTTPException(status_code=404)
    if request.url.path in {"/diplomator/login", "/facturas/login", "/e25/login", "/e25/register", "/profesor/login", "/profesor/register"} or request.query_params.get("next") in {"/app", "/eso-adultos", "/profesor-particular", "/facturas"}:
        return static_html("product-access.html", PROJECT_ROOT / "backend" / "app" / "static" / "product-access.html")
    return static_html("login.html", PROJECT_ROOT / "backend" / "app" / "static" / "login.html")


@router.get("/cuenta")
def account_recovery_page():
    return static_html("account-recovery.html", PROJECT_ROOT / "backend" / "app" / "static" / "account-recovery.html")


@router.get("/profesor/planes")
def teacher_plans_page():
    return marketing_file("profesor-planes.html")


@router.get("/apps")
def apps_page(request: Request, db: Session = Depends(get_db)):
    user = page_user_or_redirect(request, db, "/apps")
    if isinstance(user, RedirectResponse):
        return user
    return static_html("apps.html", PROJECT_ROOT / "backend" / "app" / "static" / "apps.html")


@router.get("/app")
def app_page(request: Request, db: Session = Depends(get_db)):
    user = page_user_or_redirect(request, db, "/app")
    if isinstance(user, RedirectResponse):
        return user
    return static_html("student.html", PROJECT_ROOT / "apps" / "diplomator" / "index.html")


@router.get("/cambridge")
def cambridge_page(request: Request, db: Session = Depends(get_db)):
    user = page_user_or_redirect(request, db, "/cambridge")
    if isinstance(user, RedirectResponse):
        return RedirectResponse("/cambridge-info", status_code=307)
    return static_html("cambridge.html", PROJECT_ROOT / "apps" / "cambridge" / "index.html")


@router.get("/universidad-adultos")
def universidad_adultos_page(request: Request, db: Session = Depends(get_db)):
    if is_hidden("UNIVERSIDAD_ADULTOS"):
        raise HTTPException(status_code=404)
    user = page_user_or_redirect(request, db, "/universidad-adultos")
    if isinstance(user, RedirectResponse):
        return user
    return static_html("universidad-adultos.html", PROJECT_ROOT / "apps" / "u25" / "index.html")


@router.get("/eso-adultos")
def eso_adultos_page(request: Request, db: Session = Depends(get_db)):
    user = page_user_or_redirect(request, db, "/eso-adultos")
    if isinstance(user, RedirectResponse):
        return user
    return static_html("eso-adultos.html", PROJECT_ROOT / "apps" / "e25" / "index.html")


@router.get("/profesor-particular")
def profesor_particular_page(request: Request, db: Session = Depends(get_db)):
    user = page_user_or_redirect(request, db, "/profesor-particular")
    if isinstance(user, RedirectResponse):
        return user
    return static_html("profesor-particular.html", PROJECT_ROOT / "apps" / "profesor" / "index.html")


@router.get("/profesor/alumno")
def profesor_student_portal():
    response = static_html("profesor-alumno.html", PROJECT_ROOT / "backend" / "app" / "static" / "profesor-alumno.html")
    response.headers["X-Robots-Tag"] = "noindex, nofollow"
    response.headers["Referrer-Policy"] = "no-referrer"
    return response


@router.get("/api/apps")
def api_apps(user: User = Depends(current_user), db: Session = Depends(get_db)) -> dict:
    result = []
    for product in PRODUCTS.values():
        decision = check_access(db, user, product["code"], require_credits=product["code"] not in {"ESO_ADULTOS", "PROFESOR_PARTICULAR", "OCR_FACTURAS"})
        paused = is_app_paused(db, product["code"])
        result.append({**product, "available": decision.ok and not paused, "paused": paused, "message": PAUSE_MESSAGE if paused else decision.message})
    return {"ok": True, "apps": result}


@router.get("/api/public/app-availability")
def public_app_availability(response: Response, db: Session = Depends(get_db)) -> dict:
    response.headers["Cache-Control"] = "no-store"
    from app.services.app_registry import registry
    visibility = {item["product"]: item["visibility"] for item in registry(db)["apps"]}
    return {"apps": {code: {"paused": is_app_paused(db, code), "private": visibility.get(code) == "privada"} for code in PAUSABLE_PRODUCTS}}


@router.get("/api/status")
def api_status(user: User = Depends(current_user), license_obj: License = Depends(current_license), db: Session = Depends(get_db)) -> dict:
    return {
        "ok": True,
        "app": "Apps Suite",
        "user": public_app_user(db, user, license_obj),
        "license": {"id": str(license_obj.id), "expires_at": license_obj.expires_at.isoformat()},
        "limits": public_limits(db),
    }


@router.get("/api/diplomator/points-models")
def points_models(_: User = Depends(current_user), license_obj: License = Depends(current_license), db: Session = Depends(get_db)) -> dict:
    if license_obj.product_code != "DIPLOMATOR":
        raise HTTPException(status_code=403, detail="Función exclusiva de Diplomator.")
    return {"ok": True, "models": diplomator_point_options(db)}


@router.get("/api/me")
def api_me(user: User = Depends(current_user), license_obj: License = Depends(current_license), db: Session = Depends(get_db)) -> dict:
    return {"ok": True, "user": public_app_user(db, user, license_obj), "limits": public_limits(db)}


@router.post("/api/profile")
def update_profile(payload: dict, user: User = Depends(current_user), license_obj: License = Depends(current_license), db: Session = Depends(get_db)) -> dict:
    name = str(payload.get("name") or "").strip()
    if not name:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="El nombre no puede estar vacío.")
    user.full_name = name[:90]
    db.commit()
    db.refresh(user)
    return {"ok": True, "user": public_app_user(db, user, license_obj)}


@router.get("/api/license")
def get_license_key(_: User = Depends(current_user), license_obj: License = Depends(current_license)) -> dict:
    return {"ok": True, "license": license_obj.legacy_key or str(license_obj.id)}


@router.post("/api/license")
def set_license_key(_: dict, user: User = Depends(current_user), license_obj: License = Depends(current_license), db: Session = Depends(get_db)) -> dict:
    return {"ok": True, "user": public_app_user(db, user, license_obj)}


@router.get("/api/apikey")
def get_api_key_placeholder(_: User = Depends(current_user), __: License = Depends(current_license)) -> dict:
    return {"ok": True, "apikey": ""}


@router.post("/api/apikey")
def set_api_key_placeholder(_: dict, __: User = Depends(current_user), ___: License = Depends(current_license)) -> dict:
    return {"ok": True}


@router.post("/api/export-text")
def export_text_placeholder(payload: dict, __: User = Depends(current_user), ___: License = Depends(current_license)) -> dict:
    return {"ok": True, "filename": str(payload.get("filename") or "")}


@router.post("/api/export-db")
def export_db_placeholder(payload: dict, __: User = Depends(current_user), ___: License = Depends(current_license)) -> dict:
    return {"ok": True, "filename": str(payload.get("filename") or "")}


async def google_drive_access_token(user: User) -> str:
    settings = get_settings()
    if not settings.google_client_id or not settings.google_client_secret:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Falta configurar Google OAuth.")
    if not user.drive_refresh_token:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Drive no esta conectado.")
    async with httpx.AsyncClient(timeout=30) as client:
        response = await client.post(
            "https://oauth2.googleapis.com/token",
            data={
                "client_id": settings.google_client_id,
                "client_secret": settings.google_client_secret,
                "refresh_token": user.drive_refresh_token,
                "grant_type": "refresh_token",
            },
        )
    if response.status_code >= 400:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="No se pudo renovar el acceso a Drive.")
    access_token = str(response.json().get("access_token") or "")
    if not access_token:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="Google no devolvio token de acceso.")
    return access_token


async def create_drive_folder(access_token: str, name: str, parent_id: str | None = None) -> str:
    metadata: dict[str, object] = {"name": name, "mimeType": "application/vnd.google-apps.folder"}
    if parent_id:
        metadata["parents"] = [parent_id]
    async with httpx.AsyncClient(timeout=30) as client:
        response = await client.post(
            "https://www.googleapis.com/drive/v3/files?fields=id",
            headers={"Authorization": f"Bearer {access_token}"},
            json=metadata,
        )
    if response.status_code >= 400:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="No se pudo crear la carpeta en Drive.")
    folder_id = str(response.json().get("id") or "")
    if not folder_id:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="Drive no devolvio la carpeta creada.")
    return folder_id


async def find_drive_folder(access_token: str, name: str, parent_id: str | None = None) -> str:
    escaped_name = name.replace("\\", "\\\\").replace("'", "\\'")
    q = f"name = '{escaped_name}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false"
    if parent_id:
        q += f" and '{parent_id}' in parents"
    async with httpx.AsyncClient(timeout=30) as client:
        response = await client.get(
            "https://www.googleapis.com/drive/v3/files",
            headers={"Authorization": f"Bearer {access_token}"},
            params={"q": q, "fields": "files(id,name)", "pageSize": "1"},
        )
    if response.status_code >= 400:
        return ""
    files = response.json().get("files") or []
    return str(files[0].get("id") or "") if files else ""


async def find_or_create_drive_folder(access_token: str, name: str, parent_id: str | None = None) -> str:
    return await find_drive_folder(access_token, name, parent_id) or await create_drive_folder(access_token, name, parent_id)


async def ensure_drive_path(access_token: str, root_folder_id: str | None, parts: list[str]) -> str | None:
    parent_id = root_folder_id
    for part in parts:
        parent_id = await find_or_create_drive_folder(access_token, part, parent_id)
    return parent_id


@router.get("/api/drive/folder")
def get_drive_folder(user: User = Depends(current_user), _: License = Depends(current_license)) -> dict:
    return {"ok": True, "drive_connected": bool(user.drive_refresh_token), "drive_folder_id": user.drive_folder_id or ""}


@router.post("/api/drive/folder")
def set_drive_folder(payload: dict, user: User = Depends(current_user), _: License = Depends(current_license), db: Session = Depends(get_db)) -> dict:
    folder_id = extract_drive_folder_id(str(payload.get("folder") or payload.get("folder_id") or ""))
    user.drive_folder_id = folder_id or None
    db.commit()
    db.refresh(user)
    return {"ok": True, "drive_connected": bool(user.drive_refresh_token), "drive_folder_id": user.drive_folder_id or ""}


@router.post("/api/documents/save-local")
def save_local_document(payload: dict, user: User = Depends(current_user), _: License = Depends(current_license), db: Session = Depends(get_db)) -> dict:
    filename = safe_document_name(str(payload.get("filename") or f"documento_{uuid4().hex}.doc"))
    content = str(payload.get("content") or "")
    if not content.strip():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Documento vacio.")
    app_key = APP_ALIASES.get(str(payload.get("app") or "").strip().lower(), "diplomator")
    folder_parts = [safe_document_name(str(part), "carpeta")[:80] for part in (payload.get("folder_path") or []) if str(part or "").strip()]
    target_dir = LOCAL_DOCUMENT_DIR / str(user.organization_id) / str(user.id) / app_key
    for part in folder_parts[:6]:
        target_dir = target_dir / part
    target_dir.mkdir(parents=True, exist_ok=True)
    target = target_dir / filename
    target.write_text(content, encoding="utf-8")
    db.add(Document(organization_id=user.organization_id, user_id=user.id, filename=filename, storage_path=str(target)))
    db.commit()
    return {"ok": True, "filename": filename, "path": str(target)}


@router.post("/api/profesor/materials")
def upload_profesor_material(payload: dict, user: User = Depends(current_user), license_obj: License = Depends(current_license), db: Session = Depends(get_db)):
    if license_obj.product_code != "PROFESOR_PARTICULAR":
        raise HTTPException(403, "Requiere acceso a Profesor Particular.")
    filename = safe_document_name(str(payload.get("filename") or "material"))[:200]
    suffix = Path(filename).suffix.lower()
    if suffix not in {".pdf", ".docx", ".xlsx", ".pptx", ".odt", ".rtf", ".md", ".csv", ".png", ".jpg", ".jpeg", ".webp", ".txt"}:
        raise HTTPException(422, "Admite PDF, DOCX, XLSX, PPTX, ODT, RTF, TXT, MD, CSV e imágenes PNG/JPG/WebP.")
    encoded = payload.get("base64")
    if not isinstance(encoded, str) or len(encoded) > 11_184_812:
        raise HTTPException(413, "El archivo no puede superar 8 MB.")
    try:
        raw = base64.b64decode(encoded, validate=True)
    except (ValueError, TypeError) as exc:
        raise HTTPException(422, "Archivo no válido.") from exc
    if not raw or len(raw) > 8 * 1024 * 1024:
        raise HTTPException(413, "El archivo debe contener datos y no superar 8 MB.")
    root = LOCAL_DOCUMENT_DIR / str(user.organization_id) / str(user.id) / "profesor_materials"
    root.mkdir(parents=True, exist_ok=True)
    document_id = uuid4()
    target = root / f"{document_id}{suffix}"
    target.write_bytes(raw)
    row = Document(id=document_id, organization_id=user.organization_id, user_id=user.id, filename=filename, storage_path=str(target))
    try:
        db.add(row)
        db.commit()
    except Exception:
        target.unlink(missing_ok=True)
        raise
    return {"id": str(document_id), "filename": filename, "size": len(raw)}


def _pixabay_key(db: Session) -> str:
    row = db.get(AppSetting, "pixabay_api_key")
    key = (row.value if row else "").strip() or get_settings().pixabay_api_key.strip()
    if not key:
        raise HTTPException(503, "El administrador debe configurar la clave de Pixabay.")
    return key


def _profesor_image_access(license_obj: License) -> None:
    if license_obj.product_code != "PROFESOR_PARTICULAR":
        raise HTTPException(403, "Requiere acceso a Profesor Particular.")
    if profesor_account_plan(license_obj) != "premium":
        raise HTTPException(403, "Las actividades con imágenes requieren una cuenta Premium.")


def _pixabay_url_permitted(url: str) -> bool:
    parsed = urlparse(url)
    return parsed.scheme == "https" and (parsed.hostname == "pixabay.com" or (parsed.hostname or "").endswith(".pixabay.com"))


async def _pixabay_data(params: dict, key: str) -> dict:
    # Pixabay requests must be cached for 24 hours. Never write the API key to disk.
    cache_dir = LOCAL_DOCUMENT_DIR / "pixabay_cache"
    cache_dir.mkdir(parents=True, exist_ok=True)
    cache_name = hashlib.sha256(json.dumps(params, sort_keys=True).encode()).hexdigest() + ".json"
    cache_path = cache_dir / cache_name
    try:
        if time.time() - cache_path.stat().st_mtime < 86400:
            return json.loads(cache_path.read_text(encoding="utf-8"))
    except (OSError, ValueError, json.JSONDecodeError):
        pass
    try:
        async with httpx.AsyncClient(timeout=25) as client:
            response = await client.get("https://pixabay.com/api/", params={"key": key, **params})
            response.raise_for_status()
            data = response.json()
    except (httpx.HTTPError, ValueError) as exc:
        raise HTTPException(502, "No se pudo consultar Pixabay. Revisa la clave o inténtalo más tarde.") from exc
    if not isinstance(data, dict) or not isinstance(data.get("hits"), list):
        raise HTTPException(502, "Pixabay ha devuelto una respuesta inesperada.")
    temporary = cache_path.with_name(cache_path.name + "." + uuid4().hex + ".tmp")
    temporary.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    temporary.replace(cache_path)
    return data


@router.get("/api/profesor/images/search")
async def search_profesor_images(q: str = Query(min_length=2, max_length=100), kind: str = "photo", user: User = Depends(current_user), license_obj: License = Depends(current_license), db: Session = Depends(get_db)):
    _profesor_image_access(license_obj)
    rate_limit_key(f"pixabay-search:{user.id}", limit=60)
    query = q.strip()
    if len(query) < 2:
        raise HTTPException(422, "Escribe al menos dos letras para buscar.")
    if kind not in {"photo", "illustration"}:
        raise HTTPException(422, "Elige fotos o ilustraciones.")
    data = await _pixabay_data({"q": query, "lang": "es", "image_type": kind, "safesearch": "true", "per_page": 12, "page": 1}, _pixabay_key(db))
    return {"images": [{"id": hit["id"], "preview": hit["webformatURL"], "author": str(hit.get("user") or "Pixabay")[:100], "page": hit.get("pageURL") if _pixabay_url_permitted(str(hit.get("pageURL") or "")) else "https://pixabay.com/", "tags": str(hit.get("tags") or "")[:200]} for hit in data["hits"] if isinstance(hit, dict) and isinstance(hit.get("id"), int) and not isinstance(hit["id"], bool) and _pixabay_url_permitted(str(hit.get("webformatURL") or ""))]}


@router.post("/api/profesor/images/import")
async def import_profesor_image(payload: dict, user: User = Depends(current_user), license_obj: License = Depends(current_license), db: Session = Depends(get_db)):
    _profesor_image_access(license_obj)
    rate_limit_key(f"pixabay-import:{user.id}", limit=60)
    image_id = payload.get("id")
    if not isinstance(image_id, int) or isinstance(image_id, bool) or image_id < 1:
        raise HTTPException(422, "Selecciona una imagen de Pixabay.")
    data = await _pixabay_data({"id": image_id}, _pixabay_key(db))
    hit = next((item for item in data["hits"] if isinstance(item, dict) and item.get("id") == image_id), None)
    if not hit:
        raise HTTPException(404, "La imagen ya no está disponible en Pixabay.")
    image_url = str(hit.get("webformatURL") or "")
    if not _pixabay_url_permitted(image_url):
        raise HTTPException(502, "Pixabay ha devuelto una dirección de imagen no válida.")
    try:
        async with httpx.AsyncClient(timeout=30, follow_redirects=False) as client:
            for _ in range(4):
                response = await client.get(image_url)
                if response.status_code not in {301, 302, 303, 307, 308}:
                    break
                image_url = urljoin(image_url, response.headers.get("location", ""))
                if not _pixabay_url_permitted(image_url):
                    raise HTTPException(502, "La imagen se ha redirigido fuera de Pixabay.")
            response.raise_for_status()
            raw = response.content
    except httpx.HTTPError as exc:
        raise HTTPException(502, "No se pudo descargar la imagen de Pixabay.") from exc
    if not raw or len(raw) > 8 * 1024 * 1024:
        raise HTTPException(422, "La imagen de Pixabay es demasiado grande.")
    from PIL import Image as PILImage, UnidentifiedImageError
    try:
        with PILImage.open(BytesIO(raw)) as image:
            if image.width * image.height > 20_000_000:
                raise ValueError()
            output = BytesIO()
            image.convert("RGB").save(output, format="JPEG", quality=88)
            raw = output.getvalue()
    except (OSError, ValueError, UnidentifiedImageError) as exc:
        raise HTTPException(422, "Pixabay ha devuelto una imagen no válida.") from exc
    if len(raw) > 8 * 1024 * 1024:
        raise HTTPException(422, "La imagen de Pixabay es demasiado grande.")
    root = LOCAL_DOCUMENT_DIR / str(user.organization_id) / str(user.id) / "profesor_materials"
    root.mkdir(parents=True, exist_ok=True)
    document_id = uuid4()
    target = root / f"{document_id}.jpg"
    target.write_bytes(raw)
    filename = f"pixabay-{image_id}.jpg"
    row = Document(id=document_id, organization_id=user.organization_id, user_id=user.id, filename=filename, storage_path=str(target))
    try:
        db.add(row)
        db.commit()
    except Exception:
        target.unlink(missing_ok=True)
        raise
    author = str(hit.get("user") or "Pixabay")[:100]
    page = str(hit.get("pageURL") or "")
    return {"id": str(document_id), "filename": filename, "size": len(raw), "credit": f"Imagen de {author} en Pixabay", "creditUrl": page if _pixabay_url_permitted(page) else "https://pixabay.com/"}


@router.get("/api/profesor/materials/{document_id}")
def download_profesor_material(document_id: UUID, user: User = Depends(current_user), license_obj: License = Depends(current_license), db: Session = Depends(get_db)):
    row, target = _private_profesor_document(document_id, user, license_obj, db)
    return FileResponse(target, filename=row.filename, media_type="application/octet-stream", headers={"X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store"})


def _private_profesor_document(document_id: UUID, user: User, license_obj: License, db: Session):
    if license_obj.product_code != "PROFESOR_PARTICULAR":
        raise HTTPException(403, "Requiere acceso a Profesor Particular.")
    row = db.get(Document, document_id)
    if not row or row.user_id != user.id or row.organization_id != user.organization_id:
        raise HTTPException(404, "Material no encontrado.")
    root = (LOCAL_DOCUMENT_DIR / str(user.organization_id) / str(user.id) / "profesor_materials").resolve()
    target = Path(row.storage_path).resolve()
    if not target.is_relative_to(root) or not target.is_file():
        raise HTTPException(404, "Material no encontrado.")
    return row, target


@router.get("/api/profesor/materials/{document_id}/preview")
def preview_profesor_image(document_id: UUID, user: User = Depends(current_user), license_obj: License = Depends(current_license), db: Session = Depends(get_db)):
    row, target = _private_profesor_document(document_id, user, license_obj, db)
    headers = {"X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store"}
    suffix = target.suffix.lower()
    if suffix in {".docx", ".xlsx", ".pptx", ".odt", ".rtf"}:
        from app.services.teacher_file_preview import document_preview
        from fastapi.responses import JSONResponse
        try:
            return JSONResponse(document_preview(target), headers=headers)
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from exc
    if suffix in {".txt", ".md", ".csv"}:
        return Response(target.read_bytes().decode("utf-8-sig", errors="replace"), media_type="text/plain", headers=headers)
    if suffix == ".pdf":
        if not target.read_bytes().startswith(b"%PDF-"):
            raise HTTPException(422, "El PDF no es válido.")
        return FileResponse(target, media_type="application/pdf", headers={**headers, "Content-Disposition": "inline"})
    mime = {".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp"}.get(target.suffix.lower())
    if not mime:
        raise HTTPException(415, "Este formato no dispone de vista previa.")
    from PIL import Image as PILImage, UnidentifiedImageError
    expected = {".png": "PNG", ".jpg": "JPEG", ".jpeg": "JPEG", ".webp": "WEBP"}[target.suffix.lower()]
    try:
        with PILImage.open(target) as image:
            if image.format != expected or image.width * image.height > 20_000_000:
                raise ValueError("Formato o tamaño de imagen no válido.")
            image.verify()
    except (OSError, ValueError, UnidentifiedImageError) as exc:
        raise HTTPException(422, "La imagen no es válida.") from exc
    return FileResponse(target, media_type=mime, headers={"X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store"})


@router.post("/api/profesor/export-pdf")
def export_profesor_pdf(payload: dict, user: User = Depends(current_user), license_obj: License = Depends(current_license), db: Session = Depends(get_db)):
    if license_obj.product_code != "PROFESOR_PARTICULAR":
        raise HTTPException(403, "Requiere acceso a Profesor Particular.")
    if payload.get("version") not in ("worksheet", "solutions"):
        raise HTTPException(422, "Elige ficha o soluciones.")
    material = payload.get("material")
    if len(json.dumps(material, ensure_ascii=False, default=str)) > 200_000:
        raise HTTPException(413, "El material es demasiado grande.")
    from app.services.teacher_pdf import render_teacher_pdf
    def load_image(value: str) -> bytes:
        try:
            document_id = UUID(value)
        except (TypeError, ValueError) as exc:
            raise ValueError("Referencia de imagen no válida.") from exc
        _, target = _private_profesor_document(document_id, user, license_obj, db)
        if target.suffix.lower() not in {".png", ".jpg", ".jpeg", ".webp"}:
            raise ValueError("El recurso seleccionado no es una imagen.")
        from PIL import Image as PILImage, UnidentifiedImageError
        try:
            with PILImage.open(target) as image:
                if image.width * image.height > 20_000_000:
                    raise ValueError("La imagen es demasiado grande para el PDF.")
                image.verify()
        except (OSError, UnidentifiedImageError) as exc:
            raise ValueError("La imagen no es válida.") from exc
        return target.read_bytes()
    try:
        pdf = render_teacher_pdf(material, payload["version"] == "solutions", load_image)
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc
    filename = "profesor-soluciones.pdf" if payload["version"] == "solutions" else "profesor-ficha.pdf"
    return Response(pdf, media_type="application/pdf", headers={"Content-Disposition": f'attachment; filename="{filename}"', "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff"})


@router.post("/api/profesor/temario/export-pdf")
def export_profesor_topic_pdf(payload: dict, user: User = Depends(current_user), license_obj: License = Depends(current_license), db: Session = Depends(get_db)):
    if license_obj.product_code != "PROFESOR_PARTICULAR":
        raise HTTPException(403, "Requiere acceso a Profesor Particular.")
    from app.services.teacher_temario import RESOURCES, render_topic_pdf, topic_catalog
    resource = payload.get("resource")
    if not isinstance(resource, str) or resource not in RESOURCES:
        raise HTTPException(422, "Elige un recurso del tema.")
    if resource != "scheme" and profesor_account_plan(license_obj) != "premium":
        raise HTTPException(403, "Este recurso está disponible para cuentas Premium.")
    topic_id = payload.get("topic_id")
    if not isinstance(topic_id, str):
        raise HTTPException(422, "Indica el tema.")
    personal = app_state_data(state_row(db, user), "profesor_particular").get("personalTopics", [])
    topic = next((item for item in personal if isinstance(item, dict) and item.get("id") == topic_id), None) if isinstance(personal, list) else None
    if topic is not None:
        from app.services.teacher_support import validate_topic
        try:
            topic = {**topic, **validate_topic(topic)}
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from exc
    else:
        topic = topic_catalog().get(topic_id)
    if topic is None:
        raise HTTPException(404, "Tema no encontrado.")
    pdf = render_topic_pdf(topic, resource)
    return Response(pdf, media_type="application/pdf", headers={
        "Content-Disposition": 'attachment; filename="profesor-tema-' + resource + '.pdf"',
        "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff"})


@router.post("/api/diplomator/export-pdf")
def export_diplomator_pdf(payload: dict, user: User = Depends(current_user), license_obj: License = Depends(current_license)):
    if license_obj.product_code != "DIPLOMATOR":
        raise HTTPException(403, "Requiere acceso a Diplomator.")
    if len(json.dumps(payload, ensure_ascii=False, default=str)) > 180_000:
        raise HTTPException(413, "Los apuntes son demasiado grandes.")
    from app.services.diplomator_pdf import render_diplomator_pdf
    try:
        pdf = render_diplomator_pdf(payload)
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc
    return Response(pdf, media_type="application/pdf", headers={"Content-Disposition": 'attachment; filename="diplomator-apuntes.pdf"', "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff"})


@router.post("/api/drive/upload-document")
async def upload_drive_document(
    payload: dict,
    user: User = Depends(current_user),
    _: License = Depends(current_license),
    db: Session = Depends(get_db),
) -> dict:
    filename = safe_document_name(str(payload.get("filename") or f"Diplomator_{uuid4().hex}.doc"))
    content = str(payload.get("content") or "")
    mime_type = str(payload.get("mime_type") or "application/msword").strip()[:120]
    if not filename:
        filename = f"Diplomator_{uuid4().hex}.doc"
    if not content.strip():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Documento vacio.")

    access_token = await google_drive_access_token(user)
    folder_id = extract_drive_folder_id(str(payload.get("folder_id") or "")) or user.drive_folder_id
    folder_path = safe_drive_path(payload.get("folder_path"))
    if folder_path:
        folder_id = await ensure_drive_path(access_token, folder_id, folder_path)
    metadata: dict[str, object] = {"name": filename}
    if folder_id:
        metadata["parents"] = [folder_id]
    boundary = f"diplomator_{uuid4().hex}"
    body = (
        f"--{boundary}\r\n"
        "Content-Type: application/json; charset=UTF-8\r\n\r\n"
        f"{json.dumps(metadata, ensure_ascii=False)}\r\n"
        f"--{boundary}\r\n"
        f"Content-Type: {mime_type}\r\n\r\n"
        f"{content}\r\n"
        f"--{boundary}--\r\n"
    ).encode("utf-8")

    async with httpx.AsyncClient(timeout=60) as client:
        response = await client.post(
            "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink",
            headers={
                "Authorization": f"Bearer {access_token}",
                "Content-Type": f"multipart/related; boundary={boundary}",
            },
            content=body,
        )
    if response.status_code >= 400:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="No se pudo subir el documento a Drive.")

    data = response.json()
    drive_ref = str(data.get("webViewLink") or data.get("id") or "")
    db.add(Document(organization_id=user.organization_id, user_id=user.id, filename=filename, storage_path=drive_ref))
    db.commit()
    return {"ok": True, "file_id": data.get("id"), "webViewLink": data.get("webViewLink")}


STUDY_APPEARANCES = {"cambridge": ("route", "original", "london", "library"), "eso_adultos": ("original", "courtyard", "observatory")}


def study_appearance_app(request: Request) -> str:
    app_key = request_app_key(request)
    if app_key not in STUDY_APPEARANCES:
        raise HTTPException(404, "Apariencia no disponible para esta aplicación.")
    return app_key


@router.get("/api/study-appearance")
def get_study_appearance(request: Request, user: User = Depends(current_user), _license: License = Depends(current_license), db: Session = Depends(get_db)):
    app_key = study_appearance_app(request)
    look_column = ClientState.data["__apps"][f"{app_key}_appearance"]["look"].as_string()
    look = db.scalar(select(look_column).where(ClientState.organization_id == user.organization_id, ClientState.user_id == user.id))
    available = STUDY_APPEARANCES[app_key]
    return {"look": look if look in available else available[0]}


@router.post("/api/study-appearance")
def save_study_appearance(payload: dict, request: Request, user: User = Depends(current_user), _license: License = Depends(current_license), db: Session = Depends(get_db)):
    app_key = study_appearance_app(request)
    look = payload.get("look")
    if look not in STUDY_APPEARANCES[app_key]:
        raise HTTPException(422, "Elige un estilo disponible para esta aplicación.")
    # Keep appearance outside the academic payload and its revision.
    row = state_row(db, user, for_update=True)
    set_app_state_data(row, f"{app_key}_appearance", {"look": look})
    db.commit()
    return {"look": look}


@router.get("/api/state")
def get_state(request: Request, response: Response, user: User = Depends(current_user), license_obj: License = Depends(current_license), db: Session = Depends(get_db)):
    app_key = request_app_key(request)
    row = state_row(db, user)
    saved = app_state_data(row, app_key)
    if app_key == "eso_adultos":
        response.headers["ETag"] = eso_state_etag(saved)
        response.headers["Cache-Control"] = "private, no-store"
    if app_key == "cambridge":
        response.headers["ETag"] = cambridge_state_etag(saved)
        response.headers["Cache-Control"] = "private, no-store"
    if app_key != "profesor_particular":
        return saved
    response.headers["ETag"] = state_history.etag(row.profesor_revision)
    from app.services.profesor_admin import record_activity
    record_activity(db, user)
    db.commit()
    # Teacher profiles and planning belong to this private, authenticated state.
    # Code-based game sessions remain separate and never expose these records.
    result = dict(saved)
    profile = result.get("teacherProfile")
    result["teacherProfile"] = {**(profile if isinstance(profile, dict) else {}), "plan": profesor_account_plan(license_obj)}
    return result


@router.get("/api/gamification")
def get_gamification(request: Request, user: User = Depends(current_user), _: License = Depends(current_license), db: Session = Depends(get_db)):
    if request_app_key(request) != "eso_adultos":
        raise HTTPException(status_code=404, detail="El progreso de escritorio solo está disponible en ESO Adultos.")
    profile = get_or_create_profile(db, user)
    db.commit()
    db.refresh(profile)
    return {"profile": profile_payload(db, profile), "config": public_config()}


@router.post("/api/gamification/rewards")
def grant_gamification_reward(payload: dict, request: Request, user: User = Depends(current_user), _: License = Depends(current_license), db: Session = Depends(get_db)):
    if request_app_key(request) != "eso_adultos":
        raise HTTPException(status_code=404, detail="El progreso de escritorio solo está disponible en ESO Adultos.")
    metadata = payload.get("metadata") or {}
    if not isinstance(metadata, dict) or len(json.dumps(metadata, ensure_ascii=False)) > 4000:
        raise HTTPException(status_code=422, detail="Metadatos de recompensa no válidos.")
    try:
        from app.services.study_rewards import validate_reward
        validate_reward(db, user, str(payload.get('event_type', '')).strip().upper(), str(payload.get('source_id', '')).strip())
        result = award_event(db, user, payload.get("event_type", ""), payload.get("source_id", ""), metadata)
        db.commit()
        db.refresh(result.profile)
    except ValueError as exc:
        db.rollback()
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except IntegrityError:
        db.rollback()
        profile = get_or_create_profile(db, user)
        db.commit()
        db.refresh(profile)
        return {"awarded": False, "duplicate": True, "profile": profile_payload(db, profile), "unlocked_achievements": []}
    current_level = level_for_xp(result.profile.xp)["level"]
    return {
        "awarded": result.awarded,
        "duplicate": result.duplicate,
        "event_type": result.event_type,
        "source_id": result.source_id,
        "xp_awarded": result.xp_awarded,
        "coins_awarded": result.coins_awarded,
        "level_up": current_level > result.previous_level,
        "unlocked_achievements": list(result.unlocked_achievements),
        "profile": profile_payload(db, result.profile),
    }


@router.post("/api/gamification/purchases")
def buy_gamification_item(payload: dict, request: Request, user: User = Depends(current_user), _: License = Depends(current_license), db: Session = Depends(get_db)):
    if request_app_key(request) != "eso_adultos":
        raise HTTPException(status_code=404, detail="La tienda del escritorio solo está disponible en ESO Adultos.")
    try:
        profile = purchase_item(db, user, payload.get("item_id", ""))
        db.commit()
        db.refresh(profile)
    except ValueError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail="Este objeto ya forma parte de tu inventario.") from exc
    return {"ok": True, "profile": profile_payload(db, profile)}


@router.post("/api/gamification/equipment")
def set_gamification_equipment(payload: dict, request: Request, user: User = Depends(current_user), _: License = Depends(current_license), db: Session = Depends(get_db)):
    if request_app_key(request) != "eso_adultos":
        raise HTTPException(status_code=404, detail="La personalización del escritorio solo está disponible en ESO Adultos.")
    try:
        profile = equip_item(db, user, payload.get("item_id", ""))
        db.commit()
        db.refresh(profile)
    except ValueError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    return {"ok": True, "profile": profile_payload(db, profile)}


@router.post("/api/state")
def save_state(payload: dict, request: Request, response: Response, user: User = Depends(current_user), license_obj: License = Depends(current_license), db: Session = Depends(get_db)):
    app_key = request_app_key(request)
    if app_key == "profesor_particular":
        payload = dict(payload)
        profile = payload.get("teacherProfile")
        payload["teacherProfile"] = {**(profile if isinstance(profile, dict) else {}), "plan": profesor_account_plan(license_obj)}
    row = state_row(db, user, for_update=True)
    if app_key == "eso_adultos":
        previous = app_state_data(row, app_key)
        supplied = request.headers.get("if-match")
        if supplied is None and previous:
            raise HTTPException(428, detail={"code": "state_version_required", "message":
                "Esta pestaña debe recargar el progreso antes de guardar. El progreso del servidor sigue intacto."})
        if supplied is not None and supplied != eso_state_etag(previous):
            raise HTTPException(409, detail={"code": "state_conflict", "message":
                "Otra pestaña o dispositivo ha guardado un progreso más reciente. No se ha sobrescrito."})
    if app_key == "cambridge":
        previous = app_state_data(row, app_key)
        supplied = request.headers.get("if-match")
        if supplied is None and previous:
            raise HTTPException(428, detail="Recarga tu progreso antes de guardar.")
        if supplied is not None and supplied != cambridge_state_etag(previous):
            raise HTTPException(409, detail="Hay cambios más recientes en otra pestaña. Tu borrador sigue en este navegador.")
        if previous and not payload and request.headers.get("x-confirm-empty-state") != "true":
            raise HTTPException(409, detail="Para vaciar el progreso debes confirmar el reinicio desde la aplicación.")
    if app_key in {'eso_adultos', 'cambridge'}:
        from app.services.study_state import validate_study_state
        validate_study_state(app_state_data(row, app_key), payload,
            confirm_empty=request.headers.get('x-confirm-empty-state') == 'true')
    if app_key == "profesor_particular":
        expected = state_history.check_revision(row, request.headers.get("if-match"))
        state_history.validate_transition(app_state_data(row, app_key), payload,
            confirm_empty=request.headers.get("x-confirm-empty-state") == "true")
        entitlements.validate_students(app_state_data(row, app_key), payload, license_obj)
        previous_topics = app_state_data(row, app_key).get("personalTopics", [])
        personal = payload.get("personalTopics", previous_topics)
        if profesor_account_plan(license_obj) != "premium" and personal != previous_topics:
            raise HTTPException(403, "Modificar temas personales requiere Premium.")
        if not isinstance(personal, list) or len(personal) > 300:
            raise HTTPException(422, "Lista de temas personales no válida.")
        from app.services.teacher_support import validate_topic
        clean = []
        seen = set()
        for item in personal:
            try:
                topic = validate_topic(item)
                if not all(isinstance(item.get(key), str) and 0 < len(item[key]) <= limit for key, limit in (("id", 180), ("course", 100), ("subject", 100))):
                    raise ValueError("Datos del tema no válidos.")
                if item["id"] in seen:
                    raise ValueError("Hay temas duplicados.")
                seen.add(item["id"])
                clean.append({**topic, "id": item["id"], "course": item["course"], "subject": item["subject"], "sourceId": item.get("sourceId"), "personal": True, "updatedAt": str(item.get("updatedAt", ""))[:100]})
            except ValueError as exc:
                raise HTTPException(422, str(exc)) from exc
        if personal or "personalTopics" in payload:
            payload["personalTopics"] = clean
    if app_key == "profesor_particular":
        if payload == app_state_data(row, app_key):
            response.headers["ETag"] = state_history.etag(expected)
            return {"ok": True, "revision": expected}
        revision = state_history.save_version(db, row, payload, expected)
        response.headers["ETag"] = state_history.etag(revision)
    else:
        set_app_state_data(row, app_key, payload)
        if app_key == "eso_adultos":
            response.headers["ETag"] = eso_state_etag(payload)
            response.headers["Cache-Control"] = "private, no-store"
        if app_key == "cambridge":
            response.headers["ETag"] = cambridge_state_etag(payload)
            response.headers["Cache-Control"] = "private, no-store"
    db.commit()
    return {"ok": True, **({"revision": revision} if app_key == "profesor_particular" else {})}


@router.get("/api/profesor/state-history")
def profesor_state_versions(user: User = Depends(current_user), license_obj: License = Depends(current_license), db: Session = Depends(get_db)):
    if license_obj.product_code != "PROFESOR_PARTICULAR":
        raise HTTPException(403, "El historial requiere acceso a Profesor Particular.")
    row = state_row(db, user)
    snapshots = db.execute(select(ProfesorStateSnapshot.id, ProfesorStateSnapshot.revision,
        ProfesorStateSnapshot.reason, ProfesorStateSnapshot.counts, ProfesorStateSnapshot.created_at).where(
        ProfesorStateSnapshot.user_id == user.id, ProfesorStateSnapshot.organization_id == user.organization_id,
    ).order_by(ProfesorStateSnapshot.created_at.desc(), ProfesorStateSnapshot.revision.desc(), ProfesorStateSnapshot.id.desc()).limit(state_history.HISTORY_LIMIT)).all()
    return {"revision": row.profesor_revision, "limit": state_history.HISTORY_LIMIT,
        "schedule": "daily", "time_zone": "Europe/Madrid", "next_backup_at": state_history.next_midnight().isoformat(),
        "versions": [{"id": str(item.id), "revision": item.revision, "reason": item.reason,
            "counts": item.counts, "created_at": item.created_at.isoformat() + ("Z" if item.created_at.tzinfo is None else "")} for item in snapshots]}


@router.post("/api/profesor/state-history/{snapshot_id}/restore")
def restore_profesor_state(snapshot_id: UUID, request: Request, response: Response,
        user: User = Depends(current_user), license_obj: License = Depends(current_license), db: Session = Depends(get_db)):
    if license_obj.product_code != "PROFESOR_PARTICULAR":
        raise HTTPException(403, "El historial requiere acceso a Profesor Particular.")
    row = state_row(db, user, for_update=True)
    expected = state_history.check_revision(row, request.headers.get("if-match"))
    snapshot = db.scalar(select(ProfesorStateSnapshot).where(ProfesorStateSnapshot.id == snapshot_id,
        ProfesorStateSnapshot.user_id == user.id, ProfesorStateSnapshot.organization_id == user.organization_id))
    if not snapshot:
        raise HTTPException(404, "Esta versión no está disponible en tu historial.")
    payload = state_history.unpack(snapshot)
    state_history.validate_transition({}, payload, confirm_empty=True)
    profile = payload.get("teacherProfile")
    payload["teacherProfile"] = {**(profile if isinstance(profile, dict) else {}), "plan": profesor_account_plan(license_obj)}
    revision = state_history.save_version(db, row, payload, expected, reason="restore")
    audit(db, actor=user, organization_id=user.organization_id, action="profesor_state_restored",
        entity_type="client_state", entity_id=str(row.id),
        metadata={"snapshot_id": str(snapshot_id), "previous_revision": expected, "revision": revision})
    db.commit()
    response.headers["ETag"] = state_history.etag(revision)
    return {"ok": True, "revision": revision, "state": payload}


@router.get("/api/profesor/entitlements")
def profesor_plan_limits(user: User = Depends(current_user), license_obj: License = Depends(current_license), db: Session = Depends(get_db)):
    if license_obj.product_code != "PROFESOR_PARTICULAR":
        raise HTTPException(403, "Esta función requiere acceso a Profesor Particular.")
    return entitlements.limits(db, user, license_obj)


@router.post("/api/profesor/generate")
async def generate_teacher_material(payload: dict, user: User = Depends(current_user), license_obj: License = Depends(current_license), db: Session = Depends(get_db)):
    # Keep the legacy response contract but use the same persisted admission/lease.
    from fastapi import BackgroundTasks
    from app.api.teacher_generation_jobs import start_job, run_job
    value = start_job(payload, BackgroundTasks(), user, license_obj, db)
    job = db.scalar(select(ProfesorGenerationJob).where(ProfesorGenerationJob.user_id == user.id, ProfesorGenerationJob.request_id == value['request_id']))
    if value['status'] == 'completed':
        return {**value['result'], 'reused': True}
    if job.attempt_count and value['status'] in ('running', 'queued'):
        # start_job grants the lease only once; an existing request is polled instead of run twice.
        if getattr(db, 'info', {}).pop('teacher_admitted_job', None) != str(job.id):
            raise HTTPException(409, 'Este material ya se está generando. Recupera el intento anterior.')
        job_id, lease, bind = job.id, job.lease, db.get_bind()
        db.rollback()
        await run_job(bind, job_id, lease)
        db.expire_all()
        job = db.get(ProfesorGenerationJob, job_id)
    if job.status != 'completed':
        raise HTTPException(job.error_status or 503, job.error or 'La generación se interrumpió. Reintenta el mismo material.')
    return job.result


async def generate_teacher_material_impl(payload, user, license_obj, db, progress=None):
    from app.services.teacher_generation_contract import GenerationAlreadyCompleted
    from app.services.provider_metering import context as meter_context
    meter = meter_context.set({'bind':db.get_bind(),'user_id':user.id,'organization_id':user.organization_id,'request_id':str(payload.get('request_id',''))[:36]})
    def release_reservation():
        try:
            request_id = str(UUID(str(payload.get('request_id', ''))))
        except (ValueError, TypeError):
            return
        entitlements.release(db, user, request_id)
        db.commit()
    try:
        result = await _generate_teacher_material(payload, user, license_obj, db, progress)
    except GenerationAlreadyCompleted as completed:
        db.rollback()
        result = completed.result
    except Exception:
        db.rollback()
        release_reservation()
        raise
    finally:
        meter_context.reset(meter)
    release_reservation()
    return result


async def _generate_teacher_material(payload, user, license_obj, db, progress=None):
    from app.services.teacher_generator import generator_context, parse_material, generation_batches, check_material_quality, generation_system, generation_response_format, generation_post, merge_rosco_parts
    from app.services.teacher_generation_contract import GenerationDraft, GenerationAlreadyCompleted
    if license_obj.product_code != "PROFESOR_PARTICULAR":
        raise HTTPException(403, "Esta función requiere acceso a Profesor Particular.")
    request_id, context = generator_context(payload)
    title = "teacher-generator:" + request_id
    def existing_record():
        records = db.scalars(select(Message).join(Conversation, Message.conversation_id == Conversation.id).where(
            Conversation.user_id == user.id, Conversation.organization_id == user.organization_id,
            Conversation.title == title, Message.role == 'assistant').execution_options(populate_existing=True)).all()
        for record in records:
            value = json.loads(record.content)
            if value['context'] != context:
                raise HTTPException(409, 'Este identificador ya se utilizó con otro contexto.')
            if value.get('complete', True):
                raise GenerationAlreadyCompleted(value['questions'])
        return records[0] if records else None
    existing_record()
    previous = db.scalar(select(Conversation).where(Conversation.user_id == user.id, Conversation.organization_id == user.organization_id, Conversation.title == title))
    saved = None
    message = None
    if previous:
        message = db.scalar(select(Message).where(Message.conversation_id == previous.id, Message.role == "assistant"))
        saved = json.loads(message.content)
        if saved["context"] != context:
            raise HTTPException(409, "Este identificador ya se utilizó con otro contexto.")
        if saved.get("complete", True):
            return {"ok": True, "questions": saved["questions"], "credits": 1, "reused": True}
    ensure_credit_balance(db, user, license_obj, 1)
    entitlements.reserve(db, user, license_obj, context, request_id)
    db.commit()
    candidates = []
    primary_error = None
    try:
        api_key, url, provider = chat_provider_config(db, product="PROFESOR_PARTICULAR")
        model = chat_model_for_purpose(db, provider, "chat", "PROFESOR_PARTICULAR")
        candidates.append((api_key, url, provider, model))
    except HTTPException as exc:
        primary_error = exc
        logger.warning("teacher_generator_primary_unavailable request=%s status=%s", request_id, exc.status_code)
    fallback = app_ai_override(db, "PROFESOR_PARTICULAR", "generator_fallback")
    if fallback and fallback.get("provider") and fallback.get("model"):
        try:
            reserve_key, reserve_url, reserve_provider = chat_provider_config(db, product="", provider_override=fallback["provider"])
            if not any((entry[2], entry[3]) == (reserve_provider, fallback["model"]) for entry in candidates):
                candidates.append((reserve_key, reserve_url, reserve_provider, fallback["model"]))
        except HTTPException as exc:
            logger.warning("teacher_generator_reserve_unavailable request=%s provider=%s status=%s", request_id, fallback["provider"], exc.status_code)
    if not candidates:
        raise HTTPException(503, "No hay una IA configurada y disponible para Profesor Particular. Revisa las claves y los modelos en Administración → IA.") from primary_error
    provider, model = candidates[0][2], candidates[0][3]
    questions = list((saved or {}).get("questions", []))
    input_tokens, output_tokens = (saved or {}).get("input_tokens", 0), (saved or {}).get("output_tokens", 0)
    reading_passages = dict((saved or {}).get("reading_passages", {}))
    classification_categories = dict((saved or {}).get("classification_categories", {}))
    rosco_parts = dict((saved or {}).get("rosco_parts", {}))
    completed_batches = (saved or {}).get("completed_batches", 0)
    batch_version = saved.get('batch_version', 1) if saved else 4
    drafts = dict((saved or {}).get('drafts', {}))
    if type(batch_version) is not int or batch_version < 1:
        raise HTTPException(409, 'El progreso guardado no tiene una versión válida.')
    if batch_version < 4 and context.get('pasapalabra') and 'activitySizes' in context:
        # Reuse old valid clues, but let the new matcher choose appropriate
        # letters. A browser retry must not remain trapped in the old contract.
        old_parts = questions + [part for parts in rosco_parts.values() for part in parts]
        elements = []
        for part in old_parts:
            for option in part.get('options', []):
                pieces = option.split('|')
                if len(pieces) == 3:
                    elements.append({'clue': pieces[1].strip(), 'answer': pieces[2].strip()})
        drafts = {'0': {'elements': elements, 'metadata': {k: old_parts[0].get(k, '') for k in ('prompt', 'explanation')} if old_parts else {}}}
        questions, rosco_parts, completed_batches = [], {}, 0
        batch_version = 4
    batches = generation_batches(context, rosco_max_chunk=6 if batch_version < 3 else 3, content_contract=2)
    if type(completed_batches) is not int or completed_batches < 0:
        raise HTTPException(409, "El progreso guardado no coincide con este material. Crea una generación nueva.")
    if saved and saved.get('batch_version', 1) < 2:
        # Old nine-letter roscos used 5 + 4 letters. Translate completed batch
        # positions; an unfinished five-letter part must be regenerated as 3 + 3 + 3.
        original_completed = completed_batches
        added_batches = 0
        for index, (batch, group) in enumerate(batches):
            if not batch.get('roscoLetters') or batch.get('roscoTotal') != 9 or batch['itemOffset'] != 0:
                continue
            old_first = index - added_batches
            if original_completed == old_first + 1:
                completed_batches = index
                rosco_parts.pop(str(group), None)
                logger.info("teacher_generator_rosco_checkpoint_reset request=%s group=%s", request_id, group)
                break
            if original_completed >= old_first + 2:
                added_batches += 1
        else:
            completed_batches = original_completed + added_batches
    if completed_batches > len(batches):
        raise HTTPException(409, "El progreso guardado no coincide con este material. Crea una generación nueva.")
    checkpoint_start = completed_batches
    used_model = model
    from app.services.teacher_generation_contract import generation_units
    total_units = generation_units(context)
    def report_progress():
        if progress:
            from app.services.teacher_generator import ELEMENT_LIMITS
            done = sum(len(q['options']) if q['type'] in ELEMENT_LIMITS else 1 for q in questions)
            done += sum(len(d.get('elements', [])) or len(d.get('questions', [])) for d in drafts.values())
            progress(db, min(done, total_units), total_units)
    def checkpoint():
        nonlocal message, previous
        value = {'context': context, 'questions': questions, 'complete': False, 'batch_version': 4,
                 'completed_batches': completed_batches, 'rosco_parts': rosco_parts, 'drafts': drafts,
                 'reading_passages': reading_passages, 'classification_categories': classification_categories,
                 'input_tokens': input_tokens, 'output_tokens': output_tokens}
        db.scalar(select(User).where(User.id == user.id).with_for_update())
        current = existing_record()
        if current is not None:
            message = current
        if message is None:
            previous = Conversation(organization_id=user.organization_id, user_id=user.id, title=title)
            db.add(previous); db.flush()
            message = Message(conversation_id=previous.id, organization_id=user.organization_id, user_id=user.id, role='assistant', content='')
            db.add(message)
        message.content = json.dumps(value, ensure_ascii=False)
        report_progress()
        db.commit()
    try:
        async with httpx.AsyncClient(timeout=120) as client:
            for batch_index, (batch, group) in enumerate(batches):
                if batch_index < completed_batches:
                    continue
                group_key = str(group)
                if group_key in reading_passages:
                    batch['readingPassage'] = reading_passages[group_key]
                if group_key in classification_categories:
                    batch['classificationCategories'] = classification_categories[group_key]
                # Only include short previous tasks to avoid repetition across batches.
                if group is not None and not context.get('regeneration'):
                    batch['previousPrompts'] = [q['prompt'][:200] for q in questions if q['type'] in [k for k in batch if k in context and type(batch[k]) is int and batch[k] > 0]][-12:]
                result = None
                draft = GenerationDraft(batch, drafts.get(str(batch_index)), questions) if group is not None else None
                if draft and draft.complete:
                    try:
                        result = draft.result()
                    except (HTTPException, ValueError):
                        draft = GenerationDraft(batch, prior=questions)
                merged_rosco = None
                last_error = None
                attempts = 3 + (batch.get('elementCount', 0) + 5) // 6 if batch.get('pasapalabra') else 4 if group is not None else 1
                for candidate_key, candidate_url, candidate_provider, candidate_model in candidates:
                    if result is not None:
                        break
                    repair_source = ''
                    empty_or_truncated = False
                    schema_rejected = False
                    stalled_attempts = 0
                    batch.pop('repairInstruction', None)
                    for attempt in range(attempts):
                        if progress:
                            report_progress()
                            db.commit()
                        request_batch = draft.request_context() if draft else batch
                        if batch.get('repairInstruction') and 'repairInstruction' not in request_batch:
                            request_batch['repairInstruction'] = batch['repairInstruction']
                        large_board = request_batch.get('elementCount', 0) >= 12 or bool(batch.get('reading') or batch.get('multigaps') or batch.get('pasapalabra'))
                        budget = 6000 if request_batch.get('elementCount', 0) >= 12 or batch.get('multigaps') else 4000 if large_board else 3000
                        if empty_or_truncated:
                            budget = max(budget, 6000)
                        response_format = generation_response_format(request_batch, candidate_provider, candidate_model)
                        if (empty_or_truncated or schema_rejected) and response_format['type'] == 'json_schema':
                            response_format = {'type': 'json_object'}
                        body = {"model": candidate_model, "messages": [{"role": "system", "content": generation_system(request_batch)}, {"role": "user", "content": json.dumps(request_batch, ensure_ascii=False)}], "temperature": 0.3, "max_tokens": budget, "response_format": response_format}
                        if repair_source:
                            body['messages'].extend([{'role': 'assistant', 'content': repair_source}, {'role': 'user', 'content': request_batch.get('repairInstruction', 'Completa los elementos pendientes.') + ' Devuelve SOLO los elementos pendientes según el contrato de este intento.'}])
                        if candidate_provider == 'groq' and candidate_model in ('openai/gpt-oss-120b', 'openai/gpt-oss-20b'):
                            body.update(reasoning_effort='low' if large_board or empty_or_truncated or group is None else 'medium', include_reasoning=False)
                        native_gemini = candidate_provider == 'gemini' and is_gemini_auth_key(candidate_key)
                        headers = {"x-goog-api-key": candidate_key, "Content-Type": "application/json"} if native_gemini else {"Authorization": f"Bearer {candidate_key}", "Content-Type": "application/json"}
                        request_url = gemini_generate_url(candidate_model) if native_gemini else candidate_url
                        request_body = gemini_request_body(body) if native_gemini else body
                        content = ''
                        response = None
                        provider_draft = None
                        attempt_started = time.monotonic()
                        try:
                            response = await generation_post(client, request_url, headers=headers, json=request_body)
                            if not native_gemini and response.status_code == 400 and response_format['type'] == 'json_schema':
                                schema_rejected = True
                                try:
                                    error = response.json().get('error', {})
                                    if error.get('code') == 'json_validate_failed' and isinstance(error.get('failed_generation'), str):
                                        provider_draft = {'choices': [{'message': {'content': error['failed_generation']}}]}
                                except (ValueError, TypeError, AttributeError):
                                    pass
                            if response.status_code >= 400 and provider_draft is None:
                                raise provider_error("No se pudo generar el material. No se han descontado créditos", response)
                            raw_data = provider_draft if provider_draft is not None else response.json()
                            data = gemini_chat_data(raw_data) if native_gemini else raw_data
                            choice = data["choices"][0]
                            content = choice["message"].get("content") or ''
                            sent, received = token_usage(data)
                            input_tokens += sent
                            output_tokens += received
                            truncated = choice.get('finish_reason') == 'length' or native_gemini and raw_data.get('candidates', [{}])[0].get('finishReason') == 'MAX_TOKENS'
                            if not isinstance(content, str) or not content.strip() or truncated:
                                empty_or_truncated = True
                                raise HTTPException(502, 'La IA devolvió una respuesta vacía o incompleta. No se han descontado créditos.')
                            if draft:
                                gained = draft.ingest(content)
                                drafts[str(batch_index)] = draft.snapshot()
                                if gained:
                                    stalled_attempts = 0
                                    checkpoint()
                                if not draft.complete:
                                    issue = ' '.join(draft.issues[:3]) or f'Faltan {draft.target - draft.completed} elementos válidos.'
                                    last_error = HTTPException(502, issue)
                                    if gained:
                                        logger.info('teacher_generator_progress request=%s type=%s batch=%s completed=%s target=%s', request_id, draft.kind, batch_index + 1, draft.completed, draft.target)
                                        repair_source = ''
                                        continue
                                    raise last_error
                                result = draft.result()
                            else:
                                result = parse_material(content, batch)
                            for item in result:
                                if group is not None:
                                    item['activityGroup'] = group
                            if batch.get('roscoLetters'):
                                candidate_parts = rosco_parts.get(group_key, []) + result
                                if batch['itemOffset'] + batch['elementCount'] == batch['roscoTotal']:
                                    merged_rosco = merge_rosco_parts(candidate_parts, context)
                                    check_material_quality(questions + [merged_rosco], context)
                                else:
                                    check_material_quality(result, context)
                            else:
                                check_material_quality(questions + result, context)
                            used_model = candidate_model
                            logger.info("teacher_generator_batch_success request=%s type=%s provider=%s model=%s batch=%s attempt=%s accepted=%s target=%s reserve=%s seconds=%.2f", request_id, draft.kind if draft else 'legacy', candidate_provider, candidate_model, batch_index + 1, attempt + 1, draft.completed if draft else len(result), draft.target if draft else batch.get('batchQuestionCount', len(result)), candidate_provider != provider or candidate_model != model, time.monotonic() - attempt_started)
                            break
                        except (ValueError, KeyError, TypeError, IndexError, HTTPException, httpx.RequestError) as exc:
                            last_error = exc
                            if isinstance(exc, httpx.RequestError):
                                failure_category = 'network'
                            elif response is not None and response.status_code in (408, 429, 500, 502, 503, 504):
                                failure_category = 'load'
                            elif response is not None and response.status_code >= 400 and provider_draft is None:
                                failure_category = 'provider'
                            else:
                                failure_category = 'content'
                            setattr(exc, 'generation_failure_category', failure_category)
                            safe_reason = re.sub(r'«[^»]*»', '«…»', str(exc.detail) if isinstance(exc, HTTPException) else str(exc))[:240]
                            logger.warning("teacher_generator_batch_failure request=%s provider=%s model=%s type=%s batch=%s attempt=%s accepted=%s target=%s error=%s cause=%s validation=%s status=%s provider_status=%s seconds=%.2f reason=%s", request_id, candidate_provider, candidate_model, draft.kind if draft else 'legacy', batch_index + 1, attempt + 1, draft.completed if draft else 0, draft.target if draft else batch.get('batchQuestionCount', 0), type(exc).__name__, type(exc.__cause__).__name__ if exc.__cause__ else None, getattr(exc, 'validation_code', 'provider' if response is not None and response.status_code >= 400 else 'content'), exc.status_code if isinstance(exc, HTTPException) else None, response.status_code if response is not None else None, time.monotonic() - attempt_started, safe_reason)
                            result = None
                            if isinstance(exc, HTTPException) and exc.status_code == 502 and content:
                                schema_rejected = True  # Retry the playable core as plain JSON.
                            if isinstance(exc, httpx.RequestError) or isinstance(exc, HTTPException) and exc.status_code in (429, 503, 504) or response is not None and response.status_code >= 400 and provider_draft is None and not schema_rejected:
                                break
                            batch['repairInstruction'] = 'Regenera este lote completo cumpliendo el contrato. Revisa cantidades, soluciones, naturalidad y pistas. ' + str(getattr(exc, 'detail', 'JSON no válido.'))[:350]
                            repair_source = content[:6000] if isinstance(content, str) else ''
                            stalled_attempts += 1
                            if stalled_attempts >= (3 if group is not None else 1):
                                break
                    if result is not None:
                        break
                if result is None:
                    if isinstance(last_error, HTTPException):
                        raise last_error
                    if isinstance(last_error, httpx.RequestError):
                        raise last_error
                    error = HTTPException(502, "Respuesta del proveedor no válida. No se han descontado créditos.")
                    error.generation_failure_category = getattr(last_error, 'generation_failure_category', 'content')
                    raise error from last_error
                if group is not None:
                    if batch.get('roscoLetters'):
                        rosco_parts[group_key] = rosco_parts.get(group_key, []) + result
                        if merged_rosco is not None:
                            questions.append(merged_rosco)
                            del rosco_parts[group_key]
                    else:
                        if result[0]['type'] == 'reading':
                            passage = reading_passages.setdefault(group_key, result[0]['text'])
                            for item in result:
                                item['text'] = passage
                        if result[0]['type'] == 'classify':
                            classification_categories.setdefault(group_key, result[0]['options'])
                        questions.extend(result)
                else:
                    questions.extend(result)
                completed_batches = batch_index + 1
                drafts.pop(str(batch_index), None)
                checkpoint()
    except (HTTPException, httpx.RequestError) as exc:
        if completed_batches > checkpoint_start or any(d.get('questions') or d.get('elements') for d in drafts.values()):
            checkpoint()
        category = getattr(exc, 'generation_failure_category', 'network' if isinstance(exc, httpx.RequestError) else 'load' if exc.status_code in (429, 503, 504) else 'content')
        if isinstance(exc, httpx.TimeoutException):
            error = HTTPException(504, "La IA ha tardado demasiado. El progreso válido está guardado y no se han descontado créditos.")
            error.generation_failure_category = category
            raise error from exc
        if isinstance(exc, httpx.RequestError):
            error = HTTPException(502, "No se pudo conectar con la IA. El progreso válido está guardado y no se han descontado créditos.")
            error.generation_failure_category = category
            raise error from exc
        if completed_batches and exc.status_code >= 500:
            error = HTTPException(exc.status_code, str(exc.detail) + ' Las actividades completadas están guardadas: puedes reintentar sin empezar de cero. Código de incidencia: ' + request_id[:8] + '.')
            error.generation_failure_category = category
            raise error from exc
        if exc.status_code >= 500:
            error = HTTPException(exc.status_code, str(exc.detail) + ' Código de incidencia: ' + request_id[:8] + '.')
            error.generation_failure_category = category
            raise error from exc
        raise
    from app.services.teacher_generator import TYPES, BUNDLE_TYPES
    for kind in TYPES:
        expected = context[kind] * (context.get('activitySizes', {}).get(kind, 1) if kind in BUNDLE_TYPES and not context.get('regeneration') else 1)
        if len([q for q in questions if q['type'] == kind]) != expected:
            raise HTTPException(502, 'El material quedó incompleto. El progreso está guardado y no se han descontado créditos. Código de incidencia: ' + request_id[:8] + '.')
    # Serialize only the final charge, rather than blocking the account during
    # all network calls. Repeated deliveries return the already-paid result.
    db.scalar(select(User).where(User.id == user.id).with_for_update())
    existing_record()
    ensure_credit_balance(db, user, license_obj, 1)
    entitlements.complete(db, user, license_obj, context, request_id)
    record_usage(db, user, used_model, input_tokens, output_tokens, "PROFESOR_PARTICULAR", 1)
    final_content = json.dumps({"context": context, "questions": questions, "complete": True, "batch_version": max(2, batch_version)}, ensure_ascii=False)
    if message is not None:
        message.content = final_content
    else:
        conv = Conversation(organization_id=user.organization_id, user_id=user.id, title=title)
        db.add(conv)
        db.flush()
        db.add(Message(conversation_id=conv.id, organization_id=user.organization_id, user_id=user.id, role="assistant", content=final_content))
    db.commit()
    return {"ok": True, "questions": questions, "credits": 1, "reused": False}


@router.post("/api/profesor/support")
async def teacher_support(payload: dict, user: User = Depends(current_user), license_obj: License = Depends(current_license), db: Session = Depends(get_db)):
    from app.services.teacher_support import SYSTEM, generation_context, parse_topic, support_post, validate_topic
    if license_obj.product_code != "PROFESOR_PARTICULAR" or profesor_account_plan(license_obj) != "premium":
        raise HTTPException(403, "El Profesor de apoyo está disponible para cuentas Premium.")
    question = payload.get("question")
    course, subject = payload.get("course"), payload.get("subject")
    if not all(isinstance(v, str) and 0 < len(v.strip()) <= limit for v, limit in [(question, 3000), (course, 100), (subject, 100)]):
        raise HTTPException(422, "Indica el curso, la asignatura y tu petición.")
    try:
        request_id = str(UUID(payload.get("request_id", "")))
    except (ValueError, TypeError, AttributeError):
        raise HTTPException(422, "Identificador de petición no válido.")
    context = {"course": course, "subject": subject, "question": question, "mode": payload.get("mode", "new")}
    if subject == "Español":
        from app.services.teacher_generator import spanish_guidance
        context["levelGuidance"] = spanish_guidance(course)
    if context["mode"] not in ("new", "improve", "exercises"):
        raise HTTPException(422, "Acción no válida.")
    if payload.get("topic"):
        try:
            context["topic"] = validate_topic(payload["topic"])
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from exc
    if context["mode"] != "new" and "topic" not in context:
        raise HTTPException(422, "Selecciona un tema para mejorarlo.")
    db.scalar(select(User).where(User.id == user.id).with_for_update())
    title = "teacher-support:" + request_id
    previous = db.scalar(select(Conversation).where(Conversation.user_id == user.id, Conversation.organization_id == user.organization_id, Conversation.title == title))
    if previous:
        message = db.scalar(select(Message).where(Message.conversation_id == previous.id, Message.role == "assistant"))
        stored = json.loads(message.content)
        if stored["context"] != context:
            raise HTTPException(409, "La petición ya se utilizó con otro contenido.")
        return {"topic": stored["topic"], "credits": 1, "reused": True}
    ensure_credit_balance(db, user, license_obj, 1)
    api_key, url, provider = chat_provider_config(db, product="PROFESOR_PARTICULAR")
    model = chat_model_for_purpose(db, provider, "chat", "PROFESOR_PARTICULAR")
    body = {"model": model, "messages": [{"role": "system", "content": SYSTEM}, {"role": "user", "content": generation_context(context)}], "max_tokens": 3000, "temperature": 0.25, "response_format": {"type": "json_object"}}
    if provider == "groq" and model in ("openai/gpt-oss-120b", "openai/gpt-oss-20b"):
        body["reasoning_effort"] = "low"
        body["include_reasoning"] = False
    retry_state = {"used": False}
    input_tokens = output_tokens = 0
    native_gemini = provider == "gemini" and is_gemini_auth_key(api_key)
    try:
        async with httpx.AsyncClient(timeout=120) as client:
            for attempt in range(2):
                if native_gemini:
                    native_body = gemini_request_body(body)
                    if model.startswith("gemini-3"):
                        native_body.setdefault("generationConfig", {})["thinkingConfig"] = {"thinkingLevel": "low"}
                    response = await gemini_post_with_retry(client, gemini_generate_url(model), headers={"x-goog-api-key": api_key}, json=native_body)
                else:
                    response = await support_post(client, url, headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}, json=body, retry_state=retry_state)
                    if response.status_code == 400 and "response_format" in body and any(term in response.text.lower() for term in ("response_format", "json_object", "json mode")):
                        # Some configured models don't support JSON mode; keep the same schema prompt.
                        body.pop("response_format")
                        response = await support_post(client, url, headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}, json=body, retry_state=retry_state)
                if response.status_code >= 400:
                    raise provider_error("No se pudo generar el tema. No se han descontado créditos", response)
                content = ""
                try:
                    data = gemini_chat_data(response.json()) if native_gemini else response.json()
                    usage_in, usage_out = token_usage(data)
                    input_tokens += usage_in
                    output_tokens += usage_out
                    content = data["choices"][0]["message"]["content"]
                    topic = parse_topic(content)
                    break
                except (HTTPException, ValueError, KeyError, IndexError, TypeError) as exc:
                    if attempt:
                        raise HTTPException(502, "No se pudo completar el tema tras revisar la respuesta de la IA. No se han descontado créditos. Puedes reintentar sin perder tu petición.") from exc
                    reason = str(exc.__cause__ or exc)[:500]
                    body["messages"] = body["messages"][:2] + [{"role": "user", "content": "Repara el JSON: la respuesta anterior no fue válida. Genera de nuevo y devuelve el tema COMPLETO conforme al esquema del sistema. Error: " + reason + ". Incluye todos los campos didactic, mínimo 3 conceptos, 3 pasos, 2 ejemplos y 3 ejercicios con answer. Sé conciso y no omitas apartados; respeta el presupuesto de 700-900 palabras. Escapa correctamente los saltos de línea en JSON y usa notación matemática sin barras invertidas. Devuelve solo el objeto JSON."}]
    except httpx.RequestError as exc:
        raise HTTPException(502, "No se pudo completar la petición. No se han descontado créditos.") from exc
    record_usage(db, user, model, input_tokens, output_tokens, "PROFESOR_PARTICULAR", 1)
    conv = Conversation(organization_id=user.organization_id, user_id=user.id, title=title)
    db.add(conv)
    db.flush()
    db.add(Message(conversation_id=conv.id, organization_id=user.organization_id, user_id=user.id, role="assistant", content=json.dumps({"context": context, "topic": topic}, ensure_ascii=False)))
    db.commit()
    return {"topic": topic, "credits": 1, "reused": False}


@router.post("/api/chat")
@reliable_ai
async def chat(payload: dict, request: Request, user: User = Depends(current_user), license_obj: License = Depends(current_license), db: Session = Depends(get_db), app_key_override: str | None = None):
    settings = get_settings()
    points_model_choice = payload.pop("points_model_choice", "auto")
    if len(str(payload)) > settings.max_prompt_chars:
        raise HTTPException(status_code=413, detail="Peticion demasiado grande.")
    purpose = str(payload.pop("purpose", "") or "").strip().lower()
    requested_credit_cost = requested_credit_cost_from_payload(payload, purpose)
    ensure_credit_balance(db, user, license_obj, requested_credit_cost)
    provider_key = "points_provider" if purpose == "points" else "chat_provider"
    chosen = None
    if purpose == "points" and points_model_choice != "auto":
        if license_obj.product_code != "DIPLOMATOR":
            raise HTTPException(status_code=403, detail="Función exclusiva de Diplomator.")
        chosen = next((item for item in diplomator_point_options(db) if item["id"] == points_model_choice), None)
        if not chosen:
            raise HTTPException(status_code=400, detail="Ese modelo no está disponible. Elige uno de los modelos configurados.")
    api_key, chat_url, chat_provider = chat_provider_config(db, provider_key, license_obj.product_code, chosen["provider"] if chosen else "")
    payload["model"] = chosen["model"] if chosen else chat_model_for_purpose(db, chat_provider, purpose, license_obj.product_code)
    if purpose == "points":
        add_points_focus_instruction(payload)
    fallback_model = ""
    fallback_reason = ""
    legacy_model_replaced = False
    native_gemini = chat_provider == "gemini" and is_gemini_auth_key(api_key)
    async with httpx.AsyncClient(timeout=60 if chat_provider == "gemini" else 120) as client:
        async def send_gemini():
            try:
                if native_gemini:
                    native_payload = gemini_request_body(payload)
                    if purpose == "points":
                        native_payload.setdefault("generationConfig", {})["thinkingConfig"] = {"thinkingLevel": "low"}
                    return await gemini_post_with_retry(client, gemini_generate_url(payload["model"]), headers={"x-goog-api-key": api_key, "Content-Type": "application/json"}, json=native_payload)
                return await gemini_post_with_retry(client, chat_url, headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}, json=payload)
            except httpx.ReadTimeout:
                return httpx.Response(503, json={"error": {"message": "El modelo tardó demasiado en responder."}})
            except httpx.RequestError as exc:
                raise HTTPException(status_code=502, detail="El servidor no pudo conectar con Gemini. Comprueba la conexión de Hostinger.") from exc

        if chat_provider == "gemini":
            res = await send_gemini()
        else:
            res = await provider_post(client, chat_url, headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}, json=payload)
        if purpose == "points" and chat_provider == "gemini" and res.status_code == 404 and payload["model"].startswith("gemini-2.5-"):
            fallback_model = payload["model"]
            fallback_reason = "legacy_model"
            legacy_model_replaced = True
            payload["model"] = GEMINI_CHAT_DEFAULT
            res = await send_gemini()
    if res.status_code >= 400:
        if native_gemini and purpose == 'points':
            raise HTTPException(status_code=502, detail=gemini_failure_message(res, api_key))
        raise provider_error("Error del proveedor IA", res)
    data = gemini_chat_data(res.json()) if native_gemini else res.json()
    choices = data.get("choices") or []
    content = choices[0].get("message", {}).get("content", "") if choices else ""
    if not isinstance(content, str) or not content.strip():
        raise HTTPException(502, 'La IA ha devuelto una respuesta vacía. No se han descontado créditos. Puedes reintentar sin perder tu trabajo.')
    input_tokens, output_tokens = token_usage(data)
    if purpose == "points":
        try:
            body = json.loads(content)
        except (TypeError, ValueError):
            body = None
        points = body.get("points") if isinstance(body, dict) else None
        usable_points = [point for point in points if isinstance(point, dict) and str(point.get("text") or "").strip()] if isinstance(points, list) else []
        if not usable_points:
            raise HTTPException(status_code=502, detail="El modelo no generó puntos utilizables. No se han descontado créditos.")
        actual_credit_cost = min(requested_credit_cost, len(usable_points))
    else:
        actual_credit_cost = requested_credit_cost
    record_usage(db, user, payload["model"], input_tokens, output_tokens, product_code_for_app(app_key_override or request_app_key(request)), actual_credit_cost)
    conv = Conversation(organization_id=user.organization_id, user_id=user.id, title="AI request")
    db.add(conv)
    db.flush()
    db.add(Message(conversation_id=conv.id, organization_id=user.organization_id, user_id=user.id, role="assistant", content=content[:20000]))
    return {"ok": True, "content": content, "provider": chat_provider, "model": payload["model"], "replaced_model": fallback_model, "fallback_reason": fallback_reason, "legacy_model_replaced": legacy_model_replaced}


@router.post("/api/ocr")
@reliable_ai
async def ocr(payload: dict, request: Request, user: User = Depends(current_user), _: License = Depends(current_license), db: Session = Depends(get_db), app_key_override: str | None = None):
    ensure_credit_balance(db, user, _, 1)
    product = _.product_code
    data_url, _ = image_data_url_from_payload(payload)
    api_key, chat_url, provider, model = vision_provider_config(db, product)
    target = str(payload.get("target") or "answer").strip().lower()
    label = "enunciado" if target == "prompt" else "respuesta del alumno"
    request_payload = {
        "model": model,
        "messages": [
            {
                "role": "user",
                "content": [
                    {
                        "type": "text",
                        "text": (
                            "Extrae todo el texto legible de esta imagen para una practica escrita o examen educativo. "
                            f"El texto pertenece a: {label}. Devuelve solo el texto detectado, manteniendo saltos de linea utiles. "
                            "No expliques el proceso y no inventes contenido si alguna zona no se lee."
                        ),
                    },
                    {"type": "image_url", "image_url": {"url": data_url}},
                ],
            }
        ],
        "max_tokens": 1800,
        "temperature": 0,
    }
    async with httpx.AsyncClient(timeout=120) as client:
        res = await provider_post(client, chat_url, headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}, json=request_payload)
    if res.status_code >= 400:
        raise provider_error("Error del proveedor OCR", res)
    body = res.json()
    text = body.get("choices", [{}])[0].get("message", {}).get("content", "").strip()
    if not text:
        raise HTTPException(502, 'No se ha detectado texto legible. No se han descontado créditos. Prueba con una imagen más clara.')
    input_tokens, output_tokens = token_usage(body)
    record_usage(db, user, model, input_tokens, output_tokens, product_code_for_app(app_key_override or request_app_key(request)))
    return {"ok": True, "text": text, "provider": provider, "model": model}


@router.post("/api/transcribe")
@reliable_ai
async def transcribe(payload: dict, request: Request, user: User = Depends(current_user), _: License = Depends(current_license), db: Session = Depends(get_db), app_key_override: str | None = None):
    ensure_credit_balance(db, user, _, 1)
    settings = get_settings()
    api_key, transcribe_url, transcribe_provider = transcribe_provider_config(db, _.product_code)
    audio_b64 = str(payload.get("audio", ""))
    if "," in audio_b64:
        audio_b64 = audio_b64.split(",", 1)[1]
    try:
        audio = base64.b64decode(audio_b64, validate=True)
    except (ValueError, __import__('binascii').Error) as exc:
        raise HTTPException(422, 'El audio no es válido. Vuelve a grabarlo o selecciona otro archivo.') from exc
    if len(audio) > 25 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Audio demasiado grande.")
    files = {"file": (payload.get("filename") or "audio.webm", audio, payload.get("contentType") or "audio/webm")}
    transcribe_model = normalize_transcribe_model(transcribe_provider, app_ai_override(db, _.product_code, "transcribe").get("model") or setting_value(db, "transcribe_model") or settings.transcribe_model or GROQ_TRANSCRIBE_DEFAULT)
    data = {"model": transcribe_model, "language": payload.get("language") or "en"}
    async with httpx.AsyncClient(timeout=180) as client:
        res = await provider_post(client, transcribe_url, headers={"Authorization": f"Bearer {api_key}"}, data=data, files=files)
    if res.status_code >= 400:
        raise provider_error("Error del proveedor de transcripcion", res)
    body = res.json()
    if not str(body.get('text') or '').strip():
        raise HTTPException(422, 'No se ha detectado voz en el audio. No se han descontado créditos. Puedes volver a grabarlo.')
    record_usage(db, user, transcribe_model, 0, 0, product_code_for_app(app_key_override or request_app_key(request)))
    return {"ok": True, "text": body.get("text", "")}


@router.post("/validate")
def legacy_validate(payload: dict, db: Session = Depends(get_db)):
    decision = check_legacy_license(db, str(payload.get("license_key") or ""))
    if not decision.ok:
        audit(db, actor=None, organization_id=decision.license.organization_id if decision.license else None, action="access_blocked", entity_type="license", entity_id=str(decision.license.id) if decision.license else "", metadata={"reason": decision.message})
        db.commit()
    return {"ok": decision.ok, "message": decision.message}


def legacy_app_key(payload: dict) -> str:
    raw = str(payload.get("client_app") or payload.get("app") or "").strip().lower()
    return APP_ALIASES.get(raw, "diplomator")


@router.post("/chat")
async def legacy_chat(payload: dict, request: Request, db: Session = Depends(get_db)):
    decision = check_legacy_license(db, str(payload.get("license_key") or ""))
    if not decision.ok or not decision.license:
        raise HTTPException(status_code=status.HTTP_402_PAYMENT_REQUIRED, detail=decision.message)
    user = db.scalar(select(User).where(User.organization_id == decision.license.organization_id, User.is_active.is_(True)))
    return await chat(dict(payload.get("payload") or {}), request=request, user=user, license_obj=decision.license, db=db, app_key_override=legacy_app_key(payload))


@router.post("/ocr")
async def legacy_ocr(payload: dict, request: Request, db: Session = Depends(get_db)):
    decision = check_legacy_license(db, str(payload.get("license_key") or ""))
    if not decision.ok or not decision.license:
        raise HTTPException(status_code=status.HTTP_402_PAYMENT_REQUIRED, detail=decision.message)
    user = db.scalar(select(User).where(User.organization_id == decision.license.organization_id, User.is_active.is_(True)))
    return await ocr(dict(payload.get("payload") or {}), request=request, user=user, _=decision.license, db=db, app_key_override=legacy_app_key(payload))


@router.post("/transcribe")
async def legacy_transcribe(payload: dict, request: Request, db: Session = Depends(get_db)):
    decision = check_legacy_license(db, str(payload.get("license_key") or ""))
    if not decision.ok or not decision.license:
        raise HTTPException(status_code=status.HTTP_402_PAYMENT_REQUIRED, detail=decision.message)
    user = db.scalar(select(User).where(User.organization_id == decision.license.organization_id, User.is_active.is_(True)))
    return await transcribe(dict(payload.get("payload") or {}), request=request, user=user, _=decision.license, db=db, app_key_override=legacy_app_key(payload))
