"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Send } from "lucide-react";
import toast from "react-hot-toast";
import { messagingApi } from "@/lib/api";
import { MessagingSegmentBuilder, type Segment } from "./MessagingSegmentBuilder";

const MAX_SMS_CHARS = 459; // 3 concatenated 153-char GSM-7 segments — a sane cap, not a hard provider limit

export function BulkComposer({ channel }: { channel: "whatsapp" | "sms" }) {
  const qc = useQueryClient();
  const { data: config } = useQuery({ queryKey: ["messaging-config"], queryFn: messagingApi.config });

  const [segment, setSegment] = useState<Segment>({});
  const [name, setName] = useState("");
  const [body, setBody] = useState("");

  const ready = channel === "whatsapp" ? true : config?.sms_ready;
  const providerLabel = channel === "whatsapp"
    ? (config?.whatsapp_cloud_ready ? "WhatsApp Cloud API" : "self-hosted WhatsApp session")
    : (config?.sms_provider_name === "simulated" ? "simulated send (no SMS provider configured yet)" : config?.sms_provider_name);

  const send = useMutation({
    mutationFn: () => messagingApi.createCampaign({ channel, name: name || `${channel.toUpperCase()} campaign`, body, segment }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["messaging-campaigns", channel] });
      toast.success("Campaign queued for sending");
      setName("");
      setBody("");
    },
    onError: (e: any) => toast.error(e.message || "Failed to create campaign"),
  });

  return (
    <div className="flex flex-col gap-4">
      {config && !ready && channel === "sms" && (
        <div className="sw-card border-[color:var(--sw-red)]/30 bg-[color:var(--sw-red)]/5 p-4 text-[13px]">
          No SMS provider is configured yet. Sends will run in simulated mode until Mobile Sasa or Twilio credentials
          are added in Settings.
        </div>
      )}

      <div className="sw-card p-5">
        <h3 className="text-[0.95rem] font-semibold">Message</h3>
        <p className="mt-1 text-[12.5px] text-[color:var(--sw-muted)]">
          Sends through {providerLabel || "..."}.
        </p>
        <div className="mt-4 grid gap-3">
          <div>
            <label className="sw-label">Campaign name</label>
            <input className="sw-input" placeholder="e.g. Mombasa fare drop" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="sw-label">Message text</label>
            <textarea
              className="sw-input min-h-[120px] resize-y"
              placeholder={channel === "whatsapp" ? "Hi {name}, Skyward Airlines has a new fare to Mombasa..." : "Skyward Airlines: fare drop to Mombasa this week. Book at skywardairlines.co.ke"}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              maxLength={channel === "sms" ? MAX_SMS_CHARS : 2000}
            />
            {channel === "sms" && (
              <div className="mt-1 text-right text-[11.5px] text-[color:var(--sw-muted)]">{body.length}/{MAX_SMS_CHARS}</div>
            )}
          </div>
        </div>
      </div>

      <MessagingSegmentBuilder segment={segment} onChange={setSegment} />

      <div className="flex justify-end">
        <button
          className="sw-btn-primary flex items-center gap-2"
          disabled={!body.trim() || send.isPending}
          onClick={() => send.mutate()}
        >
          <Send size={14} /> {send.isPending ? "Sending..." : `Send ${channel === "whatsapp" ? "WhatsApp" : "SMS"} campaign`}
        </button>
      </div>
    </div>
  );
}
