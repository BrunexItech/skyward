"use client";

import { useEffect, useState } from "react";
import { Settings as SettingsIcon, Mail, MessageCircle, Palette, CheckCircle2, XCircle } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import Image from "next/image";
import { emailApi, messagingApi } from "@/lib/api";

type FormState = {
  smtp_host: string;
  smtp_port: string;
  smtp_user: string;
  smtp_password: string;
  smtp_use_tls: boolean;
  from_email: string;
  from_name: string;
  logo_url: string;
  brand_color: string;
  signature: string;
};

const EMPTY: FormState = {
  smtp_host: "",
  smtp_port: "587",
  smtp_user: "",
  smtp_password: "",
  smtp_use_tls: true,
  from_email: "",
  from_name: "",
  logo_url: "",
  brand_color: "#023f57",
  signature: "",
};

type MessagingFormState = {
  mobilesasa_token: string;
  mobilesasa_sender_id: string;
  twilio_account_sid: string;
  twilio_auth_token: string;
  twilio_sms_from: string;
  whatsapp_cloud_token: string;
  whatsapp_cloud_phone_number_id: string;
};

const MESSAGING_EMPTY: MessagingFormState = {
  mobilesasa_token: "",
  mobilesasa_sender_id: "",
  twilio_account_sid: "",
  twilio_auth_token: "",
  twilio_sms_from: "",
  whatsapp_cloud_token: "",
  whatsapp_cloud_phone_number_id: "",
};

export default function AdminSettingsPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["email-settings"], queryFn: emailApi.getSettings });
  const [form, setForm] = useState<FormState>(EMPTY);
  const [saving, setSaving] = useState(false);

  const { data: msgData, isLoading: msgLoading } = useQuery({ queryKey: ["messaging-settings-admin"], queryFn: messagingApi.getSettings });
  const [msgForm, setMsgForm] = useState<MessagingFormState>(MESSAGING_EMPTY);
  const [savingMsg, setSavingMsg] = useState(false);

  useEffect(() => {
    if (!msgData) return;
    setMsgForm({
      mobilesasa_token: "",
      mobilesasa_sender_id: msgData.mobilesasa_sender_id || "",
      twilio_account_sid: msgData.twilio_account_sid || "",
      twilio_auth_token: "",
      twilio_sms_from: msgData.twilio_sms_from || "",
      whatsapp_cloud_token: "",
      whatsapp_cloud_phone_number_id: msgData.whatsapp_cloud_phone_number_id || "",
    });
  }, [msgData]);

  const setMsg = (key: keyof MessagingFormState, value: string) => setMsgForm((prev) => ({ ...prev, [key]: value }));

  const saveMsg = async () => {
    setSavingMsg(true);
    try {
      const body: Record<string, unknown> = { mobilesasa_sender_id: msgForm.mobilesasa_sender_id, twilio_account_sid: msgForm.twilio_account_sid, twilio_sms_from: msgForm.twilio_sms_from, whatsapp_cloud_phone_number_id: msgForm.whatsapp_cloud_phone_number_id };
      if (msgForm.mobilesasa_token) body.mobilesasa_token = msgForm.mobilesasa_token;
      if (msgForm.twilio_auth_token) body.twilio_auth_token = msgForm.twilio_auth_token;
      if (msgForm.whatsapp_cloud_token) body.whatsapp_cloud_token = msgForm.whatsapp_cloud_token;
      await messagingApi.updateSettings(body);
      toast.success("Messaging settings saved");
      setMsgForm((prev) => ({ ...prev, mobilesasa_token: "", twilio_auth_token: "", whatsapp_cloud_token: "" }));
      qc.invalidateQueries({ queryKey: ["messaging-settings-admin"] });
    } catch (e: any) {
      toast.error(e.message || "Failed to save messaging settings");
    } finally {
      setSavingMsg(false);
    }
  };

  useEffect(() => {
    if (!data) return;
    setForm({
      smtp_host: data.smtp_host || "",
      smtp_port: data.smtp_port ? String(data.smtp_port) : "587",
      smtp_user: data.smtp_user || "",
      smtp_password: "",
      smtp_use_tls: data.smtp_use_tls ?? true,
      from_email: data.from_email || "",
      from_name: data.from_name || "",
      logo_url: data.logo_url || "",
      brand_color: data.brand_color || "#023f57",
      signature: data.signature ?? "Warm regards,\nThe Skyward Airlines Team",
    });
  }, [data]);

  const set = (key: keyof FormState, value: string | boolean) => setForm((prev) => ({ ...prev, [key]: value }));

  const save = async () => {
    setSaving(true);
    try {
      const body: Record<string, unknown> = {
        smtp_host: form.smtp_host,
        smtp_port: Number(form.smtp_port) || 587,
        smtp_user: form.smtp_user,
        smtp_use_tls: form.smtp_use_tls,
        from_email: form.from_email,
        from_name: form.from_name,
        logo_url: form.logo_url,
        brand_color: form.brand_color,
        signature: form.signature,
      };
      if (form.smtp_password) body.smtp_password = form.smtp_password;
      await emailApi.updateSettings(body);
      toast.success("Settings saved");
      setForm((prev) => ({ ...prev, smtp_password: "" }));
      qc.invalidateQueries({ queryKey: ["email-settings"] });
    } catch (e: any) {
      toast.error(e.message || "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-[1.5rem] font-bold">
          <SettingsIcon size={20} className="text-[color:var(--sw-red)]" /> Settings
        </h1>
        <p className="mt-1 text-[13px] text-[color:var(--sw-muted)]">
          Configure email delivery credentials and branding. Changes apply immediately, no deploy needed.
        </p>
      </div>

      {/* Logo — always shown, never editable away, so the brand stays visible on every page */}
      <div className="sw-card flex items-center gap-4 p-5">
        <span className="sw-icon-chip">
          <Palette size={16} />
        </span>
        <div className="flex items-center gap-4">
          <div className="flex size-14 items-center justify-center rounded-xl border border-white/10 bg-[color:var(--sw-navy)] p-2">
            <Image src="/brand/skyward-logo.png" alt="Skyward" width={64} height={28} className="object-contain" />
          </div>
          <div>
            <h3 className="text-sm font-bold">Skyward wordmark</h3>
            <p className="text-[12.5px] text-[color:var(--sw-muted)]">
              Always visible in the sidebar (full or icon mark), the mobile header, and every outgoing email.
            </p>
          </div>
        </div>
      </div>

      <div className="sw-card p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-bold">
            <span className="sw-icon-chip">
              <Mail size={16} />
            </span>
            Email delivery (SMTP)
          </h2>
          {!isLoading && data && (
            <span className={`sw-badge flex items-center gap-1 ${data.smtp_configured ? "" : ""}`}>
              {data.smtp_configured ? (
                <>
                  <CheckCircle2 size={12} className="text-[color:var(--sw-red)]" /> Configured
                </>
              ) : (
                <>
                  <XCircle size={12} /> Not configured
                </>
              )}
            </span>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-[12.5px] text-[color:var(--sw-muted)]">
            SMTP host
            <input className="sw-input" placeholder="smtp.gmail.com" value={form.smtp_host} onChange={(e) => set("smtp_host", e.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-[12.5px] text-[color:var(--sw-muted)]">
            SMTP port
            <input className="sw-input" placeholder="587" value={form.smtp_port} onChange={(e) => set("smtp_port", e.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-[12.5px] text-[color:var(--sw-muted)]">
            SMTP username
            <input className="sw-input" placeholder="you@skywardairlines.co.ke" value={form.smtp_user} onChange={(e) => set("smtp_user", e.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-[12.5px] text-[color:var(--sw-muted)]">
            SMTP password
            <input
              className="sw-input"
              type="password"
              placeholder={data?.smtp_password_set ? "••••••••  (unchanged)" : "App password or SMTP secret"}
              value={form.smtp_password}
              onChange={(e) => set("smtp_password", e.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 text-[12.5px] text-[color:var(--sw-muted)]">
            From name
            <input className="sw-input" placeholder="Skyward Airlines" value={form.from_name} onChange={(e) => set("from_name", e.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-[12.5px] text-[color:var(--sw-muted)]">
            From email
            <input className="sw-input" placeholder="noreply@skywardairlines.co.ke" value={form.from_email} onChange={(e) => set("from_email", e.target.value)} />
          </label>
          <label className="flex items-center gap-2 text-[12.5px] text-[color:var(--sw-muted)] sm:col-span-2">
            <input type="checkbox" checked={form.smtp_use_tls} onChange={(e) => set("smtp_use_tls", e.target.checked)} />
            Use STARTTLS (recommended, leave on unless your provider says otherwise)
          </label>
        </div>
      </div>

      <div className="sw-card p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-bold">
            <span className="sw-icon-chip">
              <MessageCircle size={16} />
            </span>
            WhatsApp &amp; SMS
          </h2>
          {!msgLoading && msgData && (
            <span className="sw-badge flex items-center gap-1">
              {msgData.sms_ready ? (
                <>
                  <CheckCircle2 size={12} className="text-[color:var(--sw-red)]" /> SMS: {msgData.sms_provider_name}
                </>
              ) : (
                <>
                  <XCircle size={12} /> SMS: simulated
                </>
              )}
            </span>
          )}
        </div>

        <p className="mb-3 text-[12.5px] text-[color:var(--sw-muted)]">
          Bulk SMS routes through Mobile Sasa first, then Twilio. WhatsApp routes through the Cloud API when set
          here, otherwise through the self-hosted session connected from the Messaging page.
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-[12.5px] text-[color:var(--sw-muted)]">
            Mobile Sasa API token
            <input
              className="sw-input"
              type="password"
              placeholder={msgData?.mobilesasa_token_set ? "••••••••  (unchanged)" : "Mobile Sasa token"}
              value={msgForm.mobilesasa_token}
              onChange={(e) => setMsg("mobilesasa_token", e.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 text-[12.5px] text-[color:var(--sw-muted)]">
            Mobile Sasa sender ID
            <input className="sw-input" placeholder="SKYWARD" value={msgForm.mobilesasa_sender_id} onChange={(e) => setMsg("mobilesasa_sender_id", e.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-[12.5px] text-[color:var(--sw-muted)]">
            Twilio account SID (fallback)
            <input className="sw-input" placeholder="ACxxxxxxxx" value={msgForm.twilio_account_sid} onChange={(e) => setMsg("twilio_account_sid", e.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-[12.5px] text-[color:var(--sw-muted)]">
            Twilio auth token
            <input
              className="sw-input"
              type="password"
              placeholder={msgData?.twilio_auth_token_set ? "••••••••  (unchanged)" : "Twilio auth token"}
              value={msgForm.twilio_auth_token}
              onChange={(e) => setMsg("twilio_auth_token", e.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 text-[12.5px] text-[color:var(--sw-muted)]">
            Twilio "from" number or Messaging Service SID
            <input className="sw-input" placeholder="+1..., or MGxxxxxxxx" value={msgForm.twilio_sms_from} onChange={(e) => setMsg("twilio_sms_from", e.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-[12.5px] text-[color:var(--sw-muted)]">
            WhatsApp Cloud API phone number ID (optional)
            <input className="sw-input" placeholder="Leave blank to use the self-hosted session" value={msgForm.whatsapp_cloud_phone_number_id} onChange={(e) => setMsg("whatsapp_cloud_phone_number_id", e.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-[12.5px] text-[color:var(--sw-muted)]">
            WhatsApp Cloud API access token
            <input
              className="sw-input"
              type="password"
              placeholder={msgData?.whatsapp_cloud_token_set ? "••••••••  (unchanged)" : "Cloud API token"}
              value={msgForm.whatsapp_cloud_token}
              onChange={(e) => setMsg("whatsapp_cloud_token", e.target.value)}
            />
          </label>
        </div>

        <div className="mt-4 flex justify-end">
          <button className="sw-btn-primary" onClick={saveMsg} disabled={savingMsg}>
            {savingMsg ? "Saving..." : "Save messaging settings"}
          </button>
        </div>
      </div>

      <div className="sw-card p-5">
        <h2 className="mb-4 flex items-center gap-2 text-sm font-bold">
          <span className="sw-icon-chip">
            <Palette size={16} />
          </span>
          Branding
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-[12.5px] text-[color:var(--sw-muted)]">
            Flyer logo URL (optional override)
            <input
              className="sw-input"
              placeholder="Leave blank to use the Skyward wordmark above"
              value={form.logo_url}
              onChange={(e) => set("logo_url", e.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 text-[12.5px] text-[color:var(--sw-muted)]">
            Brand accent color
            <div className="flex items-center gap-2">
              <input type="color" value={form.brand_color} onChange={(e) => set("brand_color", e.target.value)} className="h-9 w-12 cursor-pointer rounded border border-white/10 bg-transparent" />
              <input className="sw-input flex-1" value={form.brand_color} onChange={(e) => set("brand_color", e.target.value)} />
            </div>
          </label>
        </div>
        <label className="mt-3 flex flex-col gap-1 text-[12.5px] text-[color:var(--sw-muted)]">
          Email sign-off (added automatically at the end of every campaign)
          <textarea
            className="sw-input min-h-[70px] resize-y"
            placeholder={"Warm regards,\nThe Skyward Airlines Team"}
            value={form.signature}
            onChange={(e) => set("signature", e.target.value)}
          />
          <span className="text-[11px] text-[color:var(--sw-muted)]/70">Leave blank to send with no sign-off.</span>
        </label>
      </div>

      <div className="flex justify-end">
        <button className="sw-btn-primary" onClick={save} disabled={saving}>
          {saving ? "Saving..." : "Save settings"}
        </button>
      </div>
    </div>
  );
}
