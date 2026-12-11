import csv
import io

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import CurrentUser, require_permission
from app.db import get_db
from app.models.phone_book import PhoneBook, PhoneBookContact
from app.schemas.phone_book import (
    AddContactsIn, AddContactsResult, ImportCsvResult, PhoneBookCreate, PhoneBookDetailOut, PhoneBookOut,
    PhoneBookUpdate,
)
from app.services.provider import normalize_phone

router = APIRouter(prefix="/messaging/phonebooks", tags=["phonebook"])


async def _contact_count(db: AsyncSession, phone_book_id: str) -> int:
    return (
        await db.execute(select(func.count()).select_from(PhoneBookContact).where(PhoneBookContact.phone_book_id == phone_book_id))
    ).scalar_one()


async def _get_or_404(db: AsyncSession, phone_book_id: str) -> PhoneBook:
    row = (await db.execute(select(PhoneBook).where(PhoneBook.id == phone_book_id))).scalar_one_or_none()
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Phone book not found")
    return row


@router.get("", response_model=list[PhoneBookOut])
async def list_phone_books(
    db: AsyncSession = Depends(get_db), user: CurrentUser = Depends(require_permission("messaging:read")),
):
    rows = (await db.execute(select(PhoneBook).order_by(PhoneBook.created_at.desc()))).scalars().all()
    return [PhoneBookOut(id=r.id, name=r.name, description=r.description, contact_count=await _contact_count(db, r.id), created_at=r.created_at) for r in rows]


@router.post("", response_model=PhoneBookOut)
async def create_phone_book(
    body: PhoneBookCreate, db: AsyncSession = Depends(get_db), user: CurrentUser = Depends(require_permission("messaging:write")),
):
    row = PhoneBook(name=body.name, description=body.description, created_by_id=user.id)
    db.add(row)
    await db.commit()
    await db.refresh(row)
    return PhoneBookOut(id=row.id, name=row.name, description=row.description, contact_count=0, created_at=row.created_at)


@router.get("/{phone_book_id}", response_model=PhoneBookDetailOut)
async def get_phone_book(
    phone_book_id: str, db: AsyncSession = Depends(get_db), user: CurrentUser = Depends(require_permission("messaging:read")),
):
    row = await _get_or_404(db, phone_book_id)
    contacts = (
        await db.execute(select(PhoneBookContact).where(PhoneBookContact.phone_book_id == phone_book_id).order_by(PhoneBookContact.created_at.desc()))
    ).scalars().all()
    return PhoneBookDetailOut(id=row.id, name=row.name, description=row.description, contact_count=len(contacts), created_at=row.created_at, contacts=contacts)


@router.patch("/{phone_book_id}", response_model=PhoneBookOut)
async def update_phone_book(
    phone_book_id: str, body: PhoneBookUpdate, db: AsyncSession = Depends(get_db), user: CurrentUser = Depends(require_permission("messaging:write")),
):
    row = await _get_or_404(db, phone_book_id)
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(row, field, value)
    await db.commit()
    await db.refresh(row)
    return PhoneBookOut(id=row.id, name=row.name, description=row.description, contact_count=await _contact_count(db, row.id), created_at=row.created_at)


@router.delete("/{phone_book_id}")
async def delete_phone_book(
    phone_book_id: str, db: AsyncSession = Depends(get_db), user: CurrentUser = Depends(require_permission("messaging:write")),
):
    row = await _get_or_404(db, phone_book_id)
    await db.delete(row)
    await db.commit()
    return {"ok": True}


@router.post("/{phone_book_id}/contacts", response_model=AddContactsResult)
async def add_contacts(
    phone_book_id: str, body: AddContactsIn, db: AsyncSession = Depends(get_db), user: CurrentUser = Depends(require_permission("messaging:write")),
):
    await _get_or_404(db, phone_book_id)
    existing = {
        row[0] for row in (await db.execute(select(PhoneBookContact.phone).where(PhoneBookContact.phone_book_id == phone_book_id))).all()
    }
    added, dup, invalid = 0, 0, 0
    for c in body.contacts:
        phone = normalize_phone(c.phone)
        if not phone:
            invalid += 1
            continue
        if phone in existing:
            dup += 1
            continue
        db.add(PhoneBookContact(phone_book_id=phone_book_id, phone=phone, name=c.name, source="manual"))
        existing.add(phone)
        added += 1
    await db.commit()
    return AddContactsResult(added=added, skipped_duplicates=dup, skipped_invalid=invalid)


@router.post("/{phone_book_id}/import", response_model=ImportCsvResult)
async def import_csv(
    phone_book_id: str, file: UploadFile = File(...), db: AsyncSession = Depends(get_db),
    user: CurrentUser = Depends(require_permission("messaging:write")),
):
    """Expects columns `phone` (required) and `name` (optional) — header
    spelling is forgiving ("Phone Number", "Mobile", etc.)."""
    await _get_or_404(db, phone_book_id)
    raw = await file.read()
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "File must be UTF-8 encoded CSV")

    reader = csv.DictReader(io.StringIO(text))
    if not reader.fieldnames:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "CSV has no header row")

    aliases = {"phone": "phone", "phone number": "phone", "mobile": "phone", "number": "phone", "name": "name", "full name": "name"}
    field_map = {f: aliases.get((f or "").strip().lower()) for f in reader.fieldnames}

    existing = {
        row[0] for row in (await db.execute(select(PhoneBookContact.phone).where(PhoneBookContact.phone_book_id == phone_book_id))).all()
    }
    errors: list[str] = []
    added, dup, total = 0, 0, 0
    for i, raw_row in enumerate(reader, start=2):
        total += 1
        row = {field_map[k]: (v or "").strip() for k, v in raw_row.items() if field_map.get(k)}
        phone = normalize_phone(row.get("phone", ""))
        if not phone:
            errors.append(f"Row {i}: invalid or missing phone number")
            continue
        if phone in existing:
            dup += 1
            continue
        db.add(PhoneBookContact(phone_book_id=phone_book_id, phone=phone, name=row.get("name") or None, source="csv"))
        existing.add(phone)
        added += 1
    await db.commit()
    return ImportCsvResult(total_rows=total, added=added, skipped_duplicates=dup, errors=errors[:50])


@router.delete("/{phone_book_id}/contacts/{contact_id}")
async def remove_contact(
    phone_book_id: str, contact_id: str, db: AsyncSession = Depends(get_db),
    user: CurrentUser = Depends(require_permission("messaging:write")),
):
    row = (
        await db.execute(select(PhoneBookContact).where(PhoneBookContact.id == contact_id, PhoneBookContact.phone_book_id == phone_book_id))
    ).scalar_one_or_none()
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Contact not found")
    await db.delete(row)
    await db.commit()
    return {"ok": True}
