"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Sparkles } from "lucide-react";
import toast from "react-hot-toast";
import { crmApi } from "@/lib/api";
import { SpinnerBlock } from "@/components/ui/Spinner";

const INTENT_COLORS: Record<string, string> = { hot: "var(--sw-red)", warm: "#facc15", cold: "#38bdf8", none: "var(--sw-muted)" };

export function SocialLeadsPanel() {
  const qc = useQueryClient();
  const { data: leads, isLoading } = useQuery({ queryKey: ["social-leads"], queryFn: () => crmApi.listSocialLeads() });

  const convert = async (leadId: string, authorName: string) => {
    try {
      await crmApi.convertLead(leadId, { name: authorName });
      toast.success("Converted to passenger");
      qc.invalidateQueries({ queryKey: ["social-leads"] });
      qc.invalidateQueries({ queryKey: ["passengers"] });
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const dismiss = async (leadId: string) => {
    try {
      await crmApi.setLeadStatus(leadId, "dismissed");
      qc.invalidateQueries({ queryKey: ["social-leads"] });
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
      {isLoading && (
        <div className="sw-card">
          <SpinnerBlock label="Loading social leads…" />
        </div>
      )}
      {!isLoading && !leads?.length && (
        <div className="sw-card" style={{ padding: "2rem", textAlign: "center", color: "var(--sw-muted)", fontSize: "0.85rem" }}>
          No social leads yet. These appear here once Skyward's social pages start getting booking-intent comments or DMs.
        </div>
      )}
      {(leads || []).map((l: any) => (
        <div key={l.id} className="sw-card" style={{ padding: "1rem 1.1rem" }}>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "start", gap: "0.5rem" }}>
            <div style={{ minWidth: 0, flex: "1 1 240px" }}>
              <strong style={{ fontSize: "0.9rem" }}>{l.author_name}</strong>{" "}
              <span style={{ color: "var(--sw-muted)", fontSize: "0.8rem" }}>@{l.author_handle} · {l.platform}</span>
              <p style={{ margin: "0.4rem 0", fontSize: "0.85rem", wordBreak: "break-word" }}>{l.message}</p>
              {l.route_interest && <span className="sw-badge" style={{ marginRight: "0.4rem" }}>{l.route_interest}</span>}
              <span className="sw-badge" style={{ color: INTENT_COLORS[l.intent] }}>{l.intent} intent</span>
            </div>
            <span className="sw-badge shrink-0">{l.status}</span>
          </div>
          {l.ai_summary && (
            <div
              style={{ marginTop: "0.65rem", display: "flex", gap: "0.5rem", alignItems: "flex-start", borderRadius: "0.6rem", background: "rgba(255,255,255,0.03)", padding: "0.55rem 0.7rem" }}
            >
              <Sparkles size={13} className="mt-0.5 shrink-0 text-[color:var(--sw-red)]" />
              <div style={{ minWidth: 0 }}>
                <p style={{ fontSize: "0.8rem", color: "var(--sw-text)" }}>{l.ai_summary}</p>
                {l.suggested_reply && (
                  <p style={{ marginTop: "0.3rem", fontSize: "0.78rem", color: "var(--sw-muted)" }}>
                    Suggested reply: <span style={{ color: "var(--sw-text)" }}>{l.suggested_reply}</span>
                  </p>
                )}
              </div>
            </div>
          )}
          {l.status === "new" && (
            <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.75rem" }}>
              <button className="sw-btn-primary" style={{ padding: "0.35rem 0.8rem", fontSize: "0.75rem" }} onClick={() => convert(l.id, l.author_name)}>
                Convert to passenger
              </button>
              <button className="sw-btn-secondary" style={{ padding: "0.35rem 0.8rem", fontSize: "0.75rem" }} onClick={() => dismiss(l.id)}>
                Dismiss
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
