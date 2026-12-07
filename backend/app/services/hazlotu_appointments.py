import json
import re
from datetime import datetime, timedelta
from typing import Literal
from uuid import UUID
from zoneinfo import ZoneInfo

from fastapi import HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import AppSetting


PREFIX = "hazlotu_appointment:"
MADRID = ZoneInfo("Europe/Madrid")
HOURS = ("10:00", "11:00", "12:00", "16:00", "17:00", "18:00")


class AppointmentRequest(BaseModel):
    request_id: UUID
    date: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    time: str = Field(min_length=5, max_length=5)
    mode: Literal["phone", "video"]
    contact: str = Field(min_length=1, max_length=254)


def appointment_window():
    tomorrow = datetime.now(MADRID).date() + timedelta(days=1)
    return tomorrow, tomorrow + timedelta(days=29)


def save_appointment(db: Session, request: AppointmentRequest):
    if request.time not in HOURS:
        raise HTTPException(422, "Elige una hora del calendario.")
    contact = request.contact.strip()
    if request.mode == "phone":
        valid = re.fullmatch(r"\+?[0-9][0-9 ()-]{6,24}", contact) and 7 <= sum(c.isdigit() for c in contact) <= 15
    else:
        valid = re.fullmatch(r"[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+", contact) and contact.isprintable()
    if not valid:
        raise HTTPException(422, "Revisa el teléfono o el correo de contacto.")

    key = PREFIX + str(request.request_id)
    value = json.dumps({**request.model_dump(exclude={"request_id"}), "contact": contact})
    existing = db.get(AppSetting, key)
    if existing is None:
        first, last = appointment_window()
        try:
            day = datetime.strptime(request.date, "%Y-%m-%d").date()
        except ValueError:
            raise HTTPException(422, "Elige una fecha válida.")
        if not first <= day <= last or day.weekday() >= 5:
            raise HTTPException(422, "Elige un día de lunes a viernes dentro del calendario.")
        db.add(AppSetting(key=key, value=value))
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            existing = db.get(AppSetting, key)
            if existing is None:
                raise
    if existing is not None and existing.value != value:
        raise HTTPException(409, "Esta solicitud ya se envió con otros datos. Recarga para enviar otra.")


def list_appointments(db: Session):
    rows = db.scalars(
        select(AppSetting)
        .where(AppSetting.key.startswith(PREFIX, autoescape=True))
        .order_by(AppSetting.created_at.desc(), AppSetting.key.desc())
    )
    return [json.loads(row.value) for row in rows]
