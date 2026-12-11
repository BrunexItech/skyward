"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookUser, Send, Users } from "lucide-react";
import toast from "react-hot-toast";
import { messagingApi, phoneBookApi } from "@/lib/api";
import { MessagingSegmentBuilder, type Segment } from "./MessagingSegmentBuilder";

const MAX_SMS_CHARS = 459; // 3 concatenated 153-char GSM-7 segments — a sane cap, not a hard provider limit

export function BulkComposer({ channel }: { channel: "whatsapp" | "sms" }) {
  const qc = useQueryClient();
  const { data: config } = useQuery({ queryKey: ["messaging-config"], queryFn: messagingApi.config });

  const [source, setSource] = useState<"crm" | "phonebook">("crm");
  const [segment, setSegment] = useState<Segment>({});
  const [phoneBookIds, setPhoneBookIds] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [body, setBody] = useState("");

  const { data: phoneBooks } = useQuery({
    queryKey: ["phone-books"], queryFn: phoneBookApi.list, enabled: channel === "whatsapp" && source === "phonebook",
  });

  const ready = channel === "whatsapp" ? true : config?.sms_ready;
  const providerLabel = channel === "whatsapp"
    ? (config?.whatsapp_cloud_ready ? "WhatsApp Cloud API" : "self-hosted WhatsApp session")
    : (config?.sms_provider_name === "simulated" ? "simulated send (no SMS provider configured yet)" : config?.sms_provider_name);

  const usingPhoneBook = channel === "whatsapp" && source === "phonebook";
  const selectedContactCount = (phoneBooks || [])
    .filter((b: any) => phoneBookIds.includes(b.id))
    .reduce((sum: number, b: any) => sum + b.contact_count, 0);

  const togglePhoneBook = (id: string) =>
    setPhoneBookIds((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  const send = useMutation({
    mutationFn: () =>
      messagingApi.createCampaign({
        channel, name: name || `${channel.toUpperCase()} campaign`, body,
        segment: usingPhoneBook ? {} : segment,
        phone_book_ids: usingPhoneBook ? phoneBookIds : [],
      }),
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

      {channel === "whatsapp" && (
        <div className="sw-card p-5">
          <h3 className="text-[0.95rem] font-semibold">Recipient source</h3>
          <div className="mt-3 flex rounded-lg border border-white/10 p-1 text-[12.5px] w-fit">
            <button
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-colors ${source === "crm" ? "bg-[color:var(--sw-red)]/15 text-[color:var(--sw-red)]" : "text-[color:var(--sw-muted)]"}`}
              onClick={() => setSource("crm")}
            >
              <Users size={13} /> CRM segment
            </button>
            <button
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-colors ${source === "phonebook" ? "bg-[color:var(--sw-red)]/15 text-[color:var(--sw-red)]" : "text-[color:var(--sw-muted)]"}`}
              onClick={() => setSource("phonebook")}
            >
              <BookUser size={13} /> Phone book
            </button>
          </div>
        </div>
      )}

      {usingPhoneBook ? (
        <div className="sw-card p-5">
          <h3 className="flex items-center gap-2 text-[0.95rem] font-semibold">
            <BookUser size={16} className="text-[color:var(--sw-red)]" /> Choose phone book(s)
          </h3>
          <p className="mt-1 text-[12.5px] text-[color:var(--sw-muted)]">
            Select one or more. Numbers that appear in more than one are only messaged once.
          </p>
          {!phoneBooks?.length ? (
            <p className="mt-3 text-[13px] text-[color:var(--sw-muted)]">
              No phone books yet — create one from the Phone Book page first.
            </p>
          ) : (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {phoneBooks.map((b: any) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => togglePhoneBook(b.id)}
                  className={`rounded-lg border px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
                    phoneBookIds.includes(b.id)
                      ? "border-[color:var(--sw-red)]/40 bg-[color:var(--sw-red)]/15 text-[color:var(--sw-red)]"
                      : "border-white/10 text-[color:var(--sw-muted)] hover:text-[color:var(--sw-text)]"
                  }`}
                >
                  {b.name} ({b.contact_count})
                </button>
              ))}
            </div>
          )}
          {phoneBookIds.length > 0 && (
            <p className="mt-3 text-[12.5px]">
              <span className="font-semibold text-emerald-400">{selectedContactCount}</span>{" "}
              <span className="text-[color:var(--sw-muted)]">contact{selectedContactCount === 1 ? "" : "s"} selected (before de-duplication)</span>
            </p>
          )}
        </div>
      ) : (
        <MessagingSegmentBuilder segment={segment} onChange={setSegment} />
      )}

      <div className="flex justify-end">
        <button
          className="sw-btn-primary flex items-center gap-2"
          disabled={!body.trim() || send.isPending || (usingPhoneBook && phoneBookIds.length === 0)}
          onClick={() => send.mutate()}
        >
          <Send size={14} /> {send.isPending ? "Sending..." : `Send ${channel === "whatsapp" ? "WhatsApp" : "SMS"} campaign`}
        </button>
      </div>
    </div>
  );
}
