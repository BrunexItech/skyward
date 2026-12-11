from datetime import datetime

from pydantic import BaseModel


class PhoneBookCreate(BaseModel):
    name: str
    description: str | None = None


class PhoneBookUpdate(BaseModel):
    name: str | None = None
    description: str | None = None


class PhoneBookContactOut(BaseModel):
    id: str
    phone: str
    name: str | None = None
    source: str
    created_at: datetime


class PhoneBookOut(BaseModel):
    id: str
    name: str
    description: str | None = None
    contact_count: int
    created_at: datetime


class PhoneBookDetailOut(PhoneBookOut):
    contacts: list[PhoneBookContactOut]


class ContactIn(BaseModel):
    phone: str
    name: str | None = None


class AddContactsIn(BaseModel):
    contacts: list[ContactIn]


class AddContactsResult(BaseModel):
    added: int
    skipped_duplicates: int
    skipped_invalid: int


class ImportCsvResult(BaseModel):
    total_rows: int
    added: int
    skipped_duplicates: int
    errors: list[str]
