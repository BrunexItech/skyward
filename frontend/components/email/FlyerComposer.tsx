"use client";

import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Send, SlidersHorizontal } from "lucide-react";
import toast from "react-hot-toast";
import { crmApi, emailApi } from "@/lib/api";
import { CampaignHistory } from "./CampaignHistory";
import { FlyerPreview } from "./FlyerPreview";
import { ManualRecipients, type ManualRecipient } from "./ManualRecipients";
import { RecipientsPreview } from "./RecipientsPreview";
import { SegmentBuilder, type Segment } from "./SegmentBuilder";

export function FlyerComposer() {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const { data: config } = useQuery({ queryKey: ["email-config"], queryFn: emailApi.config });
  const { data: routes } = useQuery({ queryKey: ["crm-routes"], queryFn: crmApi.routes });

  const [recipientSource, setRecipientSource] = useState<"segment" | "manual">("segment");
  const [segment, setSegment] = useState<Segment>({});
  const [manualRecipients, setManualRecipients] = useState<ManualRecipient[]>([]);
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [headline, setHeadline] = useState("");
  const [subheading, setSubheading] = useState("");
  const [bodyText, setBodyText] = useState("");
  const [bannerUrl, setBannerUrl] = useState("");
  const [promoRoute, setPromoRoute] = useState("");
  const [promoPrice, setPromoPrice] = useState("");
  const [travelWindow, setTravelWindow] = useState("");
  const [ctaLabel, setCtaLabel] = useState("Book Now");
  const [ctaUrl, setCtaUrl] = useState("https://skywardairlines.com");
  const [ccEmails, setCcEmails] = useState("");
  const [replyTo, setReplyTo] = useState("");
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      const { url } = await emailApi.uploadBanner(file);
      setBannerUrl(url);
    } catch (err: any) {
      toast.error(err.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const send = useMutation({
    mutationFn: () =>
      emailApi.createCampaign({
        name: name || subject,
        subject,
        headline,
        subheading: subheading || undefined,
        body_html: bodyText ? bodyText.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br/>") : undefined,
        banner_image_url: bannerUrl || undefined,
        promo_route: promoRoute || undefined,
        promo_price: promoPrice || undefined,
        travel_window: travelWindow || undefined,
        cta_label: ctaLabel,
        cta_url: ctaUrl,
        source: recipientSource,
        cc_emails: ccEmails.split(",").map((e) => e.trim()).filter(Boolean),
        reply_to: replyTo.trim() || undefined,
        segment,
        extra_recipients: manualRecipients,
      }),
    onSuccess: (campaign) => {
      qc.invalidateQueries({ queryKey: ["email-campaigns"] });
      toast.success(`Sending to ${campaign.recipient_count} recipient(s)`);
      setSubject("");
      setHeadline("");
      setSubheading("");
      setBodyText("");
      setManualRecipients([]);
      setCcEmails("");
    },
    onError: (err: any) => toast.error(err.message || "Could not send campaign"),
  });

  const canSend = recipientSource === "segment" || manualRecipients.length > 0;

  return (
    <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
      <div className="flex flex-col gap-5">
        {config && !config.smtp_configured && (
          <div className="sw-card border-[color:var(--sw-red)]/30! p-4 text-[13px] text-[color:var(--sw-red)]">
            SMTP isn't configured yet. Campaigns can be built and recipients resolved, but delivery will fail until SMTP_HOST/SMTP_USER/SMTP_PASSWORD are set.
          </div>
        )}

        <div className="sw-card p-5">
          <h3 className="text-[0.95rem] font-semibold">Compose</h3>

          <div className="mt-4">
            <label className="sw-label">Send to</label>
            <select
              className="sw-input"
              value={recipientSource}
              onChange={(e) => setRecipientSource(e.target.value as "segment" | "manual")}
            >
              <option value="segment">People already in the system (CRM segment)</option>
              <option value="manual">CSV upload / type in a list</option>
            </select>
            <div className="mt-2.5">
              {recipientSource === "segment" ? (
                <SegmentBuilder segment={segment} onChange={setSegment} />
              ) : (
                <ManualRecipients recipients={manualRecipients} onChange={setManualRecipients} />
              )}
            </div>
          </div>

          <div className="mt-3">
            <label className="sw-label">From</label>
            <div className="sw-input flex items-center text-[color:var(--sw-muted)]">
              {config?.from_name || "Skyward Airlines"} · {config?.from_email || "not configured yet"}
            </div>
          </div>

          <div className="mt-3">
            <label className="sw-label">Replies go to (optional)</label>
            <input
              className="sw-input"
              value={replyTo}
              onChange={(e) => setReplyTo(e.target.value)}
              placeholder="sales@skywardairlines.co.ke"
            />
            <p className="mt-1 text-[11.5px] text-[color:var(--sw-muted)]">
              Every reply a passenger sends lands here. Leave blank to use the From address above.
            </p>
          </div>

          <div className="mt-3">
            <label className="sw-label">Cc (optional, comma-separated — gets a copy of every email sent)</label>
            <input className="sw-input" value={ccEmails} onChange={(e) => setCcEmails(e.target.value)} placeholder="manager@skywardairlines.com, sales@skywardairlines.com" />
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="sw-label">Email subject</label>
              <input className="sw-input" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Fly to Mombasa from KES 6,500" />
            </div>
            <div>
              <label className="sw-label">Campaign name (internal)</label>
              <input className="sw-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="December Mombasa push" />
            </div>
          </div>
        </div>

        <div className="sw-card p-5">
          <h3 className="flex items-center gap-2 text-[0.95rem] font-semibold">
            <SlidersHorizontal size={15} className="text-[color:var(--sw-red)]" /> Message
          </h3>

          <div className="mt-4">
            <label className="sw-label">Banner image</label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                className="sw-btn-secondary flex items-center gap-1.5"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
              >
                <ImagePlus size={14} /> {uploading ? "Uploading..." : bannerUrl ? "Replace image" : "Upload image"}
              </button>
              {bannerUrl && <span className="text-[12px] text-[color:var(--sw-muted)]">Uploaded</span>}
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0])}
              />
            </div>
          </div>

          <div className="mt-3">
            <label className="sw-label">Headline</label>
            <input className="sw-input" value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="Mombasa fares just dropped" />
          </div>
          <div className="mt-3">
            <label className="sw-label">Subheading</label>
            <input className="sw-input" value={subheading} onChange={(e) => setSubheading(e.target.value)} placeholder="Beat the crowds, book your beach escape today." />
          </div>
          <div className="mt-3">
            <label className="sw-label">Body copy</label>
            <textarea className="sw-input min-h-[80px]" value={bodyText} onChange={(e) => setBodyText(e.target.value)} />
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div>
              <label className="sw-label">Promo route</label>
              <select className="sw-input" value={promoRoute} onChange={(e) => setPromoRoute(e.target.value)}>
                <option value="">None</option>
                {(routes?.destinations || []).map((d: string) => (
                  <option key={d} value={`Nairobi - ${d}`}>{`Nairobi - ${d}`}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="sw-label">Fare from</label>
              <input className="sw-input" value={promoPrice} onChange={(e) => setPromoPrice(e.target.value)} placeholder="KES 6,500" />
            </div>
            <div>
              <label className="sw-label">Travel window</label>
              <input className="sw-input" value={travelWindow} onChange={(e) => setTravelWindow(e.target.value)} placeholder="Valid until 31 Jan" />
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="sw-label">Button label</label>
              <input className="sw-input" value={ctaLabel} onChange={(e) => setCtaLabel(e.target.value)} />
            </div>
            <div>
              <label className="sw-label">Button link</label>
              <input className="sw-input" value={ctaUrl} onChange={(e) => setCtaUrl(e.target.value)} />
            </div>
          </div>
        </div>

        <button
          className="sw-btn-primary flex w-fit items-center gap-2 px-6! py-3!"
          onClick={() => send.mutate()}
          disabled={send.isPending || !subject || !headline || !canSend}
        >
          <Send size={16} /> {send.isPending ? "Sending..." : "Send campaign"}
        </button>
      </div>

      <div className="flex flex-col gap-4 lg:sticky lg:top-5 lg:max-h-[calc(100vh-2.5rem)] lg:self-start lg:overflow-y-auto">
        <div>
          <p className="sw-label">Live preview</p>
          <FlyerPreview
            data={{
              headline, subheading, bodyText, bannerImageUrl: bannerUrl,
              promoRoute, promoPrice, travelWindow, ctaLabel,
            }}
          />
        </div>
        <RecipientsPreview source={recipientSource} segment={segment} manualRecipients={manualRecipients} />
        <CampaignHistory />
      </div>
    </div>
  );
}
