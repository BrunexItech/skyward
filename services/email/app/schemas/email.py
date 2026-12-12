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
    with_email: int
    with_phone: int
    sample: list[SegmentRecipientOut]


class ExtraRecipientIn(BaseModel):
    name: str | None = None
    email: str


class CsvRecipientError(BaseModel):
    row: int
    reason: str


class CsvParseResult(BaseModel):
    total_rows: int
    recipients: list[ExtraRecipientIn]
    errors: list[CsvRecipientError]


class CampaignCreate(BaseModel):
    name: str
    subject: str
    preheader: str | None = None
    banner_image_url: str | None = None
    headline: str
    subheading: str | None = None
    body_html: str | None = None
    promo_route: str | None = None
    promo_price: str | None = None
    travel_window: str | None = None
    cta_label: str = "Book Now"
    cta_url: str = "https://skywardairlines.com"
    source: str = "segment"  # segment|manual — manual uses extra_recipients instead of resolving a CRM segment
    segment: SegmentFilter = SegmentFilter()
    extra_recipients: list[ExtraRecipientIn] = []
    cc_emails: list[str] = []
    reply_to: str | None = None


class CampaignOut(BaseModel):
    id: str
    name: str
    subject: str
    preheader: str | None = None
    banner_image_url: str | None = None
    headline: str
    subheading: str | None = None
    body_html: str | None = None
    promo_route: str | None = None
    promo_price: str | None = None
    travel_window: str | None = None
    cta_label: str
    cta_url: str
    cc_emails: list[str] = []
    reply_to: str | None = None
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
    recipient_email: str
    status: str
    error: str | None = None
    sent_at: datetime | None = None


class UploadOut(BaseModel):
    url: str


class EmailSettingsOut(BaseModel):
    smtp_host: str | None = None
    smtp_port: int | None = None
    smtp_user: str | None = None
    smtp_password_set: bool
    smtp_use_tls: bool
    from_email: str | None = None
    from_name: str | None = None
    logo_url: str | None = None
    brand_color: str | None = None
    signature: str | None = None
    smtp_configured: bool


class EmailSettingsUpdate(BaseModel):
    smtp_host: str | None = None
    smtp_port: int | None = None
    smtp_user: str | None = None
    smtp_password: str | None = None
    smtp_use_tls: bool | None = None
    from_email: str | None = None
    from_name: str | None = None
    logo_url: str | None = None
    brand_color: str | None = None
    signature: str | None = None


class AnalyticsSection(BaseModel):
    title: str
    rows: list[tuple[str, str]]


class AnalyticsReportIn(BaseModel):
    recipient_email: str
    period_label: str
    sections: list[AnalyticsSection]
