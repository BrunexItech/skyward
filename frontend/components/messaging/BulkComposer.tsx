"use client";

import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookUser, Keyboard, Send, Upload, Users } from "lucide-react";
import toast from "react-hot-toast";
import { messagingApi, phoneBookApi } from "@/lib/api";
import { MessagingSegmentBuilder, type Segment } from "./MessagingSegmentBuilder";

const MAX_SMS_CHARS = 459; // 3 concatenated 153-char GSM-7 segments — a sane cap, not a hard provider limit

type Source = "crm" | "phonebook" | "manual";

function extractNumbersFromText(text: string): string[] {
  const matches = text.match(/\+?\d[\d\s-]{6,}\d/g) || [];
  return Array.from(new Set(matches.map((m) => m.trim())));
}

export function BulkComposer({ channel }: { channel: "whatsapp" | "sms" }) {
  const qc = useQueryClient();
  const { data: config } = useQuery({ queryKey: ["messaging-config"], queryFn: messagingApi.config });

  const [source, setSource] = useState<Source>("crm");
  const [segment, setSegment] = useState<Segment>({});
  const [phoneBookIds, setPhoneBookIds] = useState<string[]>([]);
  const [manualText, setManualText] = useState("");
  const [name, setName] = useState("");
  const [body, setBody] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: phoneBooks } = useQuery({
    queryKey: ["phone-books"], queryFn: phoneBookApi.list, enabled: source === "phonebook",
  });

  const ready = channel === "whatsapp" ? true : config?.sms_ready;
  const providerLabel = channel === "whatsapp"
    ? (config?.whatsapp_cloud_ready ? "WhatsApp Cloud API" : "self-hosted WhatsApp session")
    : (config?.sms_provider_name === "simulated" ? "simulated send (no SMS provider configured yet)" : config?.sms_provider_name);

  const usingPhoneBook = source === "phonebook";
  const usingManual = source === "manual";
  const manualNumbers = extractNumbersFromText(manualText);
  const selectedContactCount = (phoneBooks || [])
    .filter((b: any) => phoneBookIds.includes(b.id))
    .reduce((sum: number, b: any) => sum + b.contact_count, 0);

  const togglePhoneBook = (id: string) =>
    setPhoneBookIds((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  const onCsvFile = async (file: File) => {
    const text = await file.text();
    const found = extractNumbersFromText(text);
    setManualText((cur) => (cur ? `${cur}\n${found.join("\n")}` : found.join("\n")));
    toast.success(`${found.length} number(s) found in the file`);
  };

  const send = useMutation({
    mutationFn: () =>
      messagingApi.createCampaign({
        channel, name: name || `${channel.toUpperCase()} campaign`, body,
        segment: usingPhoneBook || usingManual ? {} : segment,
        phone_book_ids: usingPhoneBook ? phoneBookIds : [],
        extra_numbers: usingManual ? manualNumbers : [],
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["messaging-campaigns", channel] });
      toast.success("Campaign queued for sending");
      setName("");
      setBody("");
      setManualText("");
    },
    onError: (e: any) => toast.error(e.message || "Failed to create campaign"),
  });

  const canSend = !!body.trim() && !send.isPending &&
    (usingPhoneBook ? phoneBookIds.length > 0 : usingManual ? manualNumbers.length > 0 : true);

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

      <div className="sw-card p-5">
        <h3 className="text-[0.95rem] font-semibold">Recipients</h3>
        <div className="mt-3 flex flex-wrap rounded-lg border border-white/10 p-1 text-[12.5px] w-fit">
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
          <button
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-colors ${source === "manual" ? "bg-[color:var(--sw-red)]/15 text-[color:var(--sw-red)]" : "text-[color:var(--sw-muted)]"}`}
            onClick={() => setSource("manual")}
          >
            <Keyboard size={13} /> Type in / CSV
          </button>
        </div>

        {usingPhoneBook && (
          <div className="mt-4">
            <p className="text-[12.5px] text-[color:var(--sw-muted)]">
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
        )}

        {usingManual && (
          <div className="mt-4">
            <p className="text-[12.5px] text-[color:var(--sw-muted)]">
              Type or paste phone numbers (one per line, or comma/space separated), or upload a CSV/text file.
            </p>
            <textarea
              className="sw-input mt-2 min-h-[100px] resize-y font-mono text-[12.5px]"
              placeholder={"+254712345678\n+254798765432"}
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
            />
            <input ref={fileInputRef} type="file" accept=".csv,.txt" className="hidden" onChange={(e) => e.target.files?.[0] && onCsvFile(e.target.files[0])} />
            <div className="mt-2 flex items-center justify-between">
              <button type="button" className="sw-btn-secondary flex items-center gap-1.5 px-3! py-1.5!" onClick={() => fileInputRef.current?.click()}>
                <Upload size={13} /> Import CSV / text file
              </button>
              <span className="text-[12px] text-[color:var(--sw-muted)]">
                <span className="font-semibold text-emerald-400">{manualNumbers.length}</span> valid number{manualNumbers.length === 1 ? "" : "s"} detected
              </span>
            </div>
          </div>
        )}

        {source === "crm" && <div className="mt-4"><MessagingSegmentBuilder segment={segment} onChange={setSegment} /></div>}
      </div>

      <div className="flex justify-end">
        <button
          className="sw-btn-primary flex items-center gap-2"
          disabled={!canSend}
          onClick={() => send.mutate()}
        >
          <Send size={14} /> {send.isPending ? "Sending..." : `Send ${channel === "whatsapp" ? "WhatsApp" : "SMS"} campaign`}
        </button>
      </div>
    </div>
  );
}
