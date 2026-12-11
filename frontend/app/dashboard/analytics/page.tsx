"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { BarChart3, Download, Mail, Send } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "@/lib/auth";
import { crmApi, emailApi, messagingApi, socialApi } from "@/lib/api";
import { SpinnerBlock } from "@/components/ui/Spinner";

type Section = { title: string; rows: [string, string][] };

function sumCampaigns(campaigns: any[] | undefined) {
  const list = campaigns || [];
  return {
    campaigns: list.length,
    sent: list.reduce((n, c) => n + (c.sent_count || 0), 0),
    failed: list.reduce((n, c) => n + (c.failed_count || 0), 0),
  };
}

function Tile({ label, value, color }: { label: string; value: string | number; color: string }) {
  return (
    <div className="relative min-w-0 overflow-hidden rounded-xl border border-white/10 bg-white/[0.02] p-3">
      <span className="pointer-events-none absolute -right-3 -top-3 size-14 rounded-full opacity-[0.14] blur-2xl" style={{ background: color }} />
      <div className="relative z-10 text-[10.5px] font-medium text-[color:var(--sw-muted)]">{label}</div>
      <div className="relative z-10 mt-1 text-[19px] font-bold leading-none" style={{ color }}>{value}</div>
    </div>
  );
}

export default function AnalyticsPage() {
  const { user, has } = useAuth();
  const [recipient, setRecipient] = useState(user?.email || "");

  const { data: crmStats, isLoading: crmLoading } = useQuery({ queryKey: ["crm-stats"], queryFn: crmApi.stats, enabled: has("crm:read") });
  const { data: connections, isLoading: socialLoading } = useQuery({ queryKey: ["social-connections"], queryFn: socialApi.listConnections, enabled: has("social:read") });
  const { data: posts } = useQuery({ queryKey: ["social-posts"], queryFn: socialApi.listPosts, enabled: has("social:read") });
  const { data: emailCampaigns, isLoading: emailLoading } = useQuery({ queryKey: ["email-campaigns"], queryFn: emailApi.listCampaigns, enabled: has("email:write") });
  const { data: waCampaigns, isLoading: waLoading } = useQuery({ queryKey: ["messaging-campaigns", "whatsapp"], queryFn: () => messagingApi.listCampaigns("whatsapp"), enabled: has("messaging:read") });
  const { data: smsCampaigns, isLoading: smsLoading } = useQuery({ queryKey: ["messaging-campaigns", "sms"], queryFn: () => messagingApi.listCampaigns("sms"), enabled: has("messaging:read") });

  const loading = crmLoading || socialLoading || emailLoading || waLoading || smsLoading;

  const emailAgg = sumCampaigns(emailCampaigns);
  const waAgg = sumCampaigns(waCampaigns);
  const smsAgg = sumCampaigns(smsCampaigns);
  const totalFollowers = (connections || []).filter((c: any) => c.status === "connected").reduce((n: number, c: any) => n + (c.followers || 0), 0);
  const connectedPlatforms = (connections || []).filter((c: any) => c.status === "connected").length;
  const totalPosts = posts?.length ?? 0;

  const sections: Section[] = useMemo(() => {
    const out: Section[] = [];
    if (has("crm:read") && crmStats) {
      out.push({
        title: "CRM",
        rows: [
          ["Total passengers", String(crmStats.total_passengers ?? 0)],
          ["New leads (7d)", String(crmStats.new_leads_7d ?? 0)],
          ["Booked this month", String(crmStats.booked_this_month ?? 0)],
        ],
      });
    }
    if (has("social:read")) {
      out.push({
        title: "Social",
        rows: [
          ["Connected platforms", String(connectedPlatforms)],
          ["Total audience", totalFollowers.toLocaleString()],
          ["Posts created", String(totalPosts)],
        ],
      });
    }
    if (has("email:write")) {
      out.push({
        title: "Bulk Email",
        rows: [
          ["Campaigns sent", String(emailAgg.campaigns)],
          ["Delivered", String(emailAgg.sent)],
          ["Failed", String(emailAgg.failed)],
        ],
      });
    }
    if (has("messaging:read")) {
      out.push({
        title: "WhatsApp",
        rows: [
          ["Campaigns sent", String(waAgg.campaigns)],
          ["Delivered", String(waAgg.sent)],
          ["Failed", String(waAgg.failed)],
        ],
      });
      out.push({
        title: "Bulk SMS",
        rows: [
          ["Campaigns sent", String(smsAgg.campaigns)],
          ["Delivered", String(smsAgg.sent)],
          ["Failed", String(smsAgg.failed)],
        ],
      });
    }
    return out;
  }, [has, crmStats, connectedPlatforms, totalFollowers, totalPosts, emailAgg, waAgg, smsAgg]);

  const periodLabel = `Generated ${new Date().toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short" })}`;

  const downloadCsv = () => {
    const lines = ["Section,Metric,Value"];
    for (const s of sections) {
      for (const [metric, value] of s.rows) {
        lines.push(`"${s.title}","${metric}","${value}"`);
      }
    }
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `skyward-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const emailReport = useMutation({
    mutationFn: () => emailApi.sendAnalyticsReport({ recipient_email: recipient.trim(), period_label: periodLabel, sections }),
    onSuccess: () => toast.success(`Report emailed to ${recipient}`),
    onError: (e: any) => toast.error(e.message || "Could not send the report"),
  });

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-[1.5rem] font-bold">
          <BarChart3 size={20} className="text-[color:var(--sw-red)]" /> Analytics
        </h1>
        <p className="mt-1 text-[13px] text-[color:var(--sw-muted)]">
          Everything sent or published across the platform, in one view.
        </p>
      </div>

      {loading ? (
        <SpinnerBlock label="Gathering analytics…" minHeight={200} />
      ) : (
        <>
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
            <div className="flex flex-wrap items-center gap-2">
              <input
                className="sw-input min-w-[220px] flex-1"
                placeholder="you@skywardairlines.co.ke"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
              />
              <button className="sw-btn-secondary flex items-center gap-1.5" onClick={downloadCsv}>
                <Download size={14} /> Download CSV
              </button>
              <button
                className="sw-btn-primary flex items-center gap-1.5"
                onClick={() => emailReport.mutate()}
                disabled={!recipient.trim() || emailReport.isPending}
              >
                {emailReport.isPending ? <Send size={14} className="animate-pulse" /> : <Mail size={14} />} Email me this report
              </button>
            </div>
          </div>

          {sections.map((section) => (
            <div key={section.title}>
              <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-[color:var(--sw-muted)]">{section.title}</p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {section.rows.map(([label, value]) => (
                  <Tile key={label} label={label} value={value} color="#38bdf8" />
                ))}
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
