"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { BarChart3, Download, Mail, Megaphone, Radio, Send, Users } from "lucide-react";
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

function Tile({ label, value, color, icon: Icon }: { label: string; value: string | number; color: string; icon?: any }) {
  return (
    <div className="relative min-w-0 overflow-hidden rounded-xl border border-white/10 bg-white/[0.02] p-3">
      <span className="pointer-events-none absolute -right-3 -top-3 size-14 rounded-full opacity-[0.14] blur-2xl" style={{ background: color }} />
      <div className="relative z-10 flex items-center gap-1.5 text-[10.5px] font-medium text-[color:var(--sw-muted)]">
        {Icon && <Icon size={12} />} {label}
      </div>
      <div className="relative z-10 mt-1 text-[19px] font-bold leading-none" style={{ color }}>{value}</div>
    </div>
  );
}

function isoDay(d: Date) {
  return d.toISOString().slice(0, 10);
}

function dayRange(from: string, to: string): string[] {
  const out: string[] = [];
  const start = new Date(from);
  const end = new Date(to);
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) out.push(isoDay(d));
  return out;
}

function ActivityChart({ days, published, sent }: { days: string[]; published: number[]; sent: number[] }) {
  const w = 760, h = 160, pad = 24;
  const maxVal = Math.max(1, ...published, ...sent);
  const stepX = days.length > 1 ? (w - pad * 2) / (days.length - 1) : 0;
  const y = (v: number) => h - pad - (v / maxVal) * (h - pad * 2);
  const line = (vals: number[]) => vals.map((v, i) => `${pad + i * stepX},${y(v)}`).join(" ");
  const showEvery = Math.max(1, Math.ceil(days.length / 8));

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full" preserveAspectRatio="none">
      {[0, 0.5, 1].map((f) => (
        <line key={f} x1={pad} x2={w - pad} y1={pad + f * (h - pad * 2)} y2={pad + f * (h - pad * 2)} stroke="rgba(255,255,255,0.06)" />
      ))}
      <polyline points={line(sent)} fill="none" stroke="#f59e0b" strokeWidth={2} />
      <polyline points={line(published)} fill="none" stroke="#f43f5e" strokeWidth={2} />
      {days.map((d, i) =>
        i % showEvery === 0 ? (
          <text key={d} x={pad + i * stepX} y={h - 4} fontSize={9} fill="var(--sw-muted)" textAnchor="middle">
            {d.slice(5)}
          </text>
        ) : null
      )}
    </svg>
  );
}

export default function AnalyticsPage() {
  const { user, has } = useAuth();
  const [recipient, setRecipient] = useState(user?.email || "");
  const [from, setFrom] = useState(isoDay(new Date(Date.now() - 29 * 86400000)));
  const [to, setTo] = useState(isoDay(new Date()));

  const { data: crmStats, isLoading: crmLoading } = useQuery({ queryKey: ["crm-stats"], queryFn: crmApi.stats, enabled: has("crm:read") });
  const { data: connections, isLoading: socialLoading } = useQuery({ queryKey: ["social-connections"], queryFn: socialApi.listConnections, enabled: has("social:read") });
  const { data: posts } = useQuery({ queryKey: ["social-posts"], queryFn: socialApi.listPosts, enabled: has("social:read") });
  const { data: inbox } = useQuery({ queryKey: ["social-inbox"], queryFn: () => socialApi.listInbox(500), enabled: has("social:read") });
  const { data: emailCampaigns, isLoading: emailLoading } = useQuery({ queryKey: ["email-campaigns"], queryFn: emailApi.listCampaigns, enabled: has("email:write") });
  const { data: waCampaigns, isLoading: waLoading } = useQuery({ queryKey: ["messaging-campaigns", "whatsapp"], queryFn: () => messagingApi.listCampaigns("whatsapp"), enabled: has("messaging:read") });
  const { data: smsCampaigns, isLoading: smsLoading } = useQuery({ queryKey: ["messaging-campaigns", "sms"], queryFn: () => messagingApi.listCampaigns("sms"), enabled: has("messaging:read") });

  const loading = crmLoading || socialLoading || emailLoading || waLoading || smsLoading;

  const inRange = (iso: string | undefined) => !!iso && iso.slice(0, 10) >= from && iso.slice(0, 10) <= to;

  const postsInRange = (posts || []).filter((p: any) => inRange(p.created_at));
  const emailInRange = (emailCampaigns || []).filter((c: any) => inRange(c.created_at));
  const waInRange = (waCampaigns || []).filter((c: any) => inRange(c.created_at));
  const smsInRange = (smsCampaigns || []).filter((c: any) => inRange(c.created_at));

  const emailAgg = sumCampaigns(emailInRange);
  const waAgg = sumCampaigns(waInRange);
  const smsAgg = sumCampaigns(smsInRange);
  const connectedAccounts = (connections || []).filter((c: any) => c.status === "connected");
  const totalFollowers = connectedAccounts.reduce((n: number, c: any) => n + (c.followers || 0), 0);
  const totalPosts = postsInRange.length;
  const inboxReplied = (inbox || []).filter((m: any) => m.replied).length;

  const days = dayRange(from, to);
  const publishedPerDay = days.map((d) => postsInRange.filter((p: any) => (p.created_at || "").slice(0, 10) === d).length);
  const sentPerDay = days.map((d) =>
    [...emailInRange, ...waInRange, ...smsInRange].filter((c: any) => (c.created_at || "").slice(0, 10) === d).length
  );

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
  }, [has, crmStats, emailAgg, waAgg, smsAgg]);

  const periodLabel = `${from} to ${to}`;

  const downloadCsv = () => {
    const lines = ["Section,Metric,Value"];
    lines.push(`"Social","Audience reach","${totalFollowers}"`);
    lines.push(`"Social","Posts published","${totalPosts}"`);
    lines.push(`"Social","Connected accounts","${connectedAccounts.length}"`);
    for (const s of sections) {
      for (const [metric, value] of s.rows) {
        lines.push(`"${s.title}","${metric}","${value}"`);
      }
    }
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `skyward-analytics-${from}-to-${to}.csv`;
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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-[1.5rem] font-bold">
            <BarChart3 size={20} className="text-[color:var(--sw-red)]" /> Analytics
          </h1>
          <p className="mt-1 text-[13px] text-[color:var(--sw-muted)]">
            Reach, engagement and activity across every module, in one view.
          </p>
        </div>
        <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-400">
          <span className="size-1.5 rounded-full bg-emerald-400" /> Live data
        </span>
      </div>

      {loading ? (
        <SpinnerBlock label="Gathering analytics…" minHeight={200} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Tile label="Audience reach" value={totalFollowers.toLocaleString()} color="#60a5fa" icon={Users} />
            <Tile label="Inbox engagement" value={inboxReplied} color="#f472b6" icon={Radio} />
            <Tile label="Connected accounts" value={connectedAccounts.length} color="#a78bfa" icon={Megaphone} />
            <Tile label="Posts published" value={totalPosts} color="#34d399" icon={Send} />
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
            <h3 className="text-[13px] font-semibold">Performance report</h3>
            <p className="mt-1 text-[12px] text-[color:var(--sw-muted)]">
              A CSV covering content/social posts, messaging (SMS, WhatsApp, Email) and reach for a date range you pick.
            </p>
            <div className="mt-3 flex flex-wrap items-end gap-2.5">
              <div>
                <label className="sw-label">From</label>
                <input type="date" className="sw-input" value={from} onChange={(e) => setFrom(e.target.value)} />
              </div>
              <div>
                <label className="sw-label">To</label>
                <input type="date" className="sw-input" value={to} onChange={(e) => setTo(e.target.value)} />
              </div>
              <button className="sw-btn-secondary flex items-center gap-1.5" onClick={downloadCsv}>
                <Download size={14} /> Download CSV
              </button>
              <input
                className="sw-input min-w-[200px] flex-1"
                placeholder="you@skywardairlines.co.ke"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
              />
              <button
                className="sw-btn-primary flex items-center gap-1.5"
                onClick={() => emailReport.mutate()}
                disabled={!recipient.trim() || emailReport.isPending}
              >
                {emailReport.isPending ? <Send size={14} className="animate-pulse" /> : <Mail size={14} />} Email it to me
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[13px] font-semibold">Activity over time</h3>
              <div className="flex items-center gap-3 text-[11px] text-[color:var(--sw-muted)]">
                <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-[#f43f5e]" /> Posts published</span>
                <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-[#f59e0b]" /> Campaigns sent</span>
              </div>
            </div>
            <div className="mt-2">
              <ActivityChart days={days} published={publishedPerDay} sent={sentPerDay} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
              <h3 className="text-[13px] font-semibold">By platform</h3>
              <table className="mt-3 w-full text-[12px]">
                <thead>
                  <tr className="text-left text-[9.5px] uppercase tracking-wide text-[color:var(--sw-muted)]">
                    <th className="pb-2">Platform</th>
                    <th className="pb-2">Followers</th>
                    <th className="pb-2">Posts</th>
                    <th className="pb-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {connectedAccounts.map((c: any) => (
                    <tr key={c.id} className="border-t border-white/5">
                      <td className="py-2 capitalize">{c.platform}</td>
                      <td className="py-2">{(c.followers || 0).toLocaleString()}</td>
                      <td className="py-2">{postsInRange.filter((p: any) => p.platforms?.includes(c.platform)).length}</td>
                      <td className="py-2"><span className="text-emerald-400">Connected</span></td>
                    </tr>
                  ))}
                  {!connectedAccounts.length && (
                    <tr><td colSpan={4} className="py-4 text-center text-[color:var(--sw-muted)]">No connected accounts yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-[13px] font-semibold">Recent posts</h3>
                <span className="text-[10.5px] text-[color:var(--sw-muted)]">{postsInRange.length} in range</span>
              </div>
              {!postsInRange.length ? (
                <p className="mt-3 py-4 text-center text-[12px] text-[color:var(--sw-muted)]">No posts in this range.</p>
              ) : (
                <div className="mt-3 flex gap-2.5 overflow-x-auto pb-1">
                  {postsInRange.slice(0, 8).map((p: any) => {
                    const statusDot = p.status === "published" ? "bg-emerald-400" : p.status === "failed" ? "bg-[color:var(--sw-red)]" : "bg-amber-400";
                    const thumb = p.media_urls?.[0];
                    return (
                      <div key={p.id} className="group relative w-20 shrink-0">
                        <div className="relative size-20 overflow-hidden rounded-lg border border-white/10 bg-gradient-to-br from-white/[0.08] to-white/[0.02]">
                          {thumb ? (
                            p.kind === "video"
                              ? <video src={thumb} className="size-full object-cover" muted />
                              : <img src={thumb} alt="" className="size-full object-cover" />
                          ) : (
                            <div className="flex size-full items-center justify-center text-[10px] font-medium capitalize text-[color:var(--sw-muted)]">
                              {p.platforms?.[0] || "post"}
                            </div>
                          )}
                          <span className={`absolute right-1 top-1 size-2 rounded-full ring-2 ring-[color:var(--sw-navy)] ${statusDot}`} />
                        </div>
                        <p className="mt-1 line-clamp-2 text-[10.5px] leading-tight text-[color:var(--sw-muted)]">
                          {p.caption || "No caption"}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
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
