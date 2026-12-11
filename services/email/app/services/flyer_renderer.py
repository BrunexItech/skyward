"""Renders a campaign into the branded flyer/poster HTML airlines actually
send: banner image, bold headline, a route/price/travel-window promo block,
a red CTA button, and a navy footer — built from Skyward's own brand colors
so every campaign looks like official Skyward correspondence, not a plain
text email."""

SW_NAVY = "#023f57"
SW_RED = "#e8262c"
SW_RED_DARK = "#b81822"
SW_INK = "#0f2630"
SW_MUTED = "#5b7480"
SW_BORDER = "#e2e8ec"


def _promo_block(promo_route: str | None, promo_price: str | None, travel_window: str | None) -> str:
    if not (promo_route or promo_price or travel_window):
        return ""
    rows = []
    if promo_route:
        rows.append(f'<tr><td style="padding:4px 0;color:{SW_MUTED};font-size:13px;">Route</td>'
                     f'<td style="padding:4px 0;color:{SW_INK};font-size:14px;font-weight:600;text-align:right;">{promo_route}</td></tr>')
    if promo_price:
        rows.append(f'<tr><td style="padding:4px 0;color:{SW_MUTED};font-size:13px;">Fare from</td>'
                     f'<td style="padding:4px 0;color:{SW_RED};font-size:16px;font-weight:700;text-align:right;">{promo_price}</td></tr>')
    if travel_window:
        rows.append(f'<tr><td style="padding:4px 0;color:{SW_MUTED};font-size:13px;">Travel window</td>'
                     f'<td style="padding:4px 0;color:{SW_INK};font-size:14px;font-weight:600;text-align:right;">{travel_window}</td></tr>')
    return f"""
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
      style="margin:20px 0;border:1px solid {SW_BORDER};border-radius:12px;padding:16px 18px;background:#f8fafb;">
      {''.join(rows)}
    </table>"""


def render_campaign_html(
    *,
    recipient_name: str,
    headline: str,
    subheading: str | None,
    body_html: str | None,
    banner_image_url: str | None,
    promo_route: str | None,
    promo_price: str | None,
    travel_window: str | None,
    cta_label: str,
    cta_url: str,
    logo_url: str,
    unsubscribe_url: str | None = None,
    signature: str | None = None,
) -> str:
    banner = (
        f'<img src="{banner_image_url}" alt="" width="600" '
        f'style="width:100%;max-width:600px;display:block;border-radius:12px 12px 0 0;" />'
        if banner_image_url else ""
    )
    greeting = f"Hi {recipient_name}," if recipient_name else "Hi there,"
    body = body_html or ""

    return f"""<!DOCTYPE html>
<html>
  <body style="margin:0;padding:0;background:#eef2f4;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef2f4;padding:28px 0;">
      <tr>
        <td align="center">
          <table role="presentation" width="600" cellpadding="0" cellspacing="0"
            style="width:600px;max-width:94%;background:#ffffff;border-radius:14px;overflow:hidden;box-shadow:0 8px 28px rgba(2,63,87,0.12);">
            <tr>
              <td style="background:{SW_NAVY};padding:18px 28px;">
                <img src="{logo_url}" alt="Skyward Airlines" height="34" style="display:block;" />
              </td>
            </tr>
            {f'<tr><td>{banner}</td></tr>' if banner else ''}
            <tr>
              <td style="padding:28px 28px 8px;">
                <p style="margin:0 0 14px;color:{SW_MUTED};font-size:14px;">{greeting}</p>
                <h1 style="margin:0 0 8px;color:{SW_INK};font-size:24px;line-height:1.3;font-weight:800;">{headline}</h1>
                {f'<p style="margin:0 0 14px;color:{SW_MUTED};font-size:15px;line-height:1.5;">{subheading}</p>' if subheading else ''}
                <div style="color:{SW_INK};font-size:14.5px;line-height:1.6;">{body}</div>
                {_promo_block(promo_route, promo_price, travel_window)}
                <table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0 8px;">
                  <tr>
                    <td style="border-radius:10px;background:{SW_RED};">
                      <a href="{cta_url}" style="display:inline-block;padding:13px 26px;color:#ffffff;
                        font-size:15px;font-weight:700;text-decoration:none;border-radius:10px;">{cta_label}</a>
                    </td>
                  </tr>
                </table>
                {f'<p style="margin:18px 0 0;color:{SW_MUTED};font-size:13.5px;line-height:1.6;white-space:pre-line;">{signature}</p>' if signature else ''}
              </td>
            </tr>
            <tr>
              <td style="padding:18px 28px 26px;border-top:1px solid {SW_BORDER};">
                <p style="margin:0;color:{SW_MUTED};font-size:12px;line-height:1.6;">
                  Skyward Airlines &middot; Wilson Airport, Nairobi &middot; skywardairlines.com<br />
                  You're receiving this because of your relationship with Skyward Airlines.
                  {f' <a href="{unsubscribe_url}" style="color:{SW_MUTED};text-decoration:underline;">Unsubscribe</a>' if unsubscribe_url else ''}
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>"""
