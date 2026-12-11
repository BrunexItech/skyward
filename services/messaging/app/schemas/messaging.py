from datetime import datetime

from pydantic import BaseModel


class SegmentFilter(BaseModel):
    stage: str | None = None
    loyalty_tier: str | None = None
    preferred_route: str | None = None
    source: str | None = None


class SegmentRecipientOut(BaseModel):
    id: str
    name: str
    email: str | None = None
    phone: str | None = None
    loyalty_tier: str
    preferred_route: str | None = None
    stage: str


class SegmentPreviewOut(BaseModel):
    total_matched: int
    with_phone: int
    sample: list[SegmentRecipientOut]


class CampaignCreate(BaseModel):
    channel: str  # "whatsapp" | "sms"
    name: str
    body: str
    segment: SegmentFilter = SegmentFilter()
    # Alternative recipient source to a CRM segment: send straight to saved
    # phone book contacts instead. WhatsApp only — these contacts aren't
    # necessarily tracked CRM passengers, so there's no "stop texting them"
    # consent trail the way there is for CRM-sourced SMS.
    phone_book_ids: list[str] = []
    # Ad-hoc numbers typed in, pasted, or parsed from an uploaded CSV — no
    # CRM/phone-book record backs these, so sends track by phone only.
    extra_numbers: list[str] = []


class CampaignOut(BaseModel):
    id: str
    channel: str
    name: str
    body: str
    segment_filters: dict
    status: str
    recipient_count: int
    sent_count: int
    failed_count: int
    created_by_name: str | None = None
    created_at: datetime
    sent_at: datetime | None = None
    last_error: str | None = None


class CampaignSendOut(BaseModel):
    id: str
    recipient_name: str | None = None
    recipient_phone: str
    provider: str | None = None
    status: str
    error: str | None = None
    sent_at: datetime | None = None


class MessagingSettingsOut(BaseModel):
    mobilesasa_token_set: bool
    mobilesasa_sender_id: str | None = None
    twilio_account_sid: str | None = None
    twilio_auth_token_set: bool
    twilio_sms_from: str | None = None
    whatsapp_cloud_token_set: bool
    whatsapp_cloud_phone_number_id: str | None = None
    sms_ready: bool
    sms_provider_name: str
    whatsapp_cloud_ready: bool


class MessagingSettingsUpdate(BaseModel):
    mobilesasa_token: str | None = None
    mobilesasa_sender_id: str | None = None
    twilio_account_sid: str | None = None
    twilio_auth_token: str | None = None
    twilio_sms_from: str | None = None
    whatsapp_cloud_token: str | None = None
    whatsapp_cloud_phone_number_id: str | None = None


class WhatsAppStatusOut(BaseModel):
    status: str
    qr: str | None = None
    phone: str | None = None


class WhatsAppMessageOut(BaseModel):
    id: str
    contact_jid: str
    contact_phone: str | None = None
    contact_name: str | None = None
    direction: str
    body: str
    occurred_at: datetime | None = None


class WhatsAppReplyIn(BaseModel):
    contact_jid: str
    body: str
