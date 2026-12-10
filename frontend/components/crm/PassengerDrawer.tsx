"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import toast from "react-hot-toast";
import { X, Phone, Mail, MessageCircle, MessagesSquare, Users2, StickyNote, PlaneTakeoff, Sparkles } from "lucide-react";
import { crmApi } from "@/lib/api";
import { Spinner, SpinnerBlock } from "@/components/ui/Spinner";

const KIND_ICON: Record<string, any> = {
  call: Phone, email: Mail, whatsapp: MessageCircle, sms: MessagesSquare,
  meeting: Users2, social_reply: MessageCircle, note: StickyNote,
};

export function PassengerDrawer({ passengerId, onClose }: { passengerId: string | null; onClose: () => void }) {
  const qc = useQueryClient();
  const { data: passenger, isLoading: passengerLoading } = useQuery({
    queryKey: ["passenger", passengerId],
    queryFn: () => crmApi.getPassenger(passengerId!),
    enabled: !!passengerId,
  });
  const { data: interactions, isLoading: interactionsLoading } = useQuery({
    queryKey: ["interactions", passengerId],
    queryFn: () => crmApi.listInteractions(passengerId!),
    enabled: !!passengerId,
  });
  const [note, setNote] = useState("");
  const [kind, setKind] = useState("note");

  if (!passengerId) return null;

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["interactions", passengerId] });
    qc.invalidateQueries({ queryKey: ["recent-activity"] });
  };

  const addNote = async () => {
    if (!note.trim()) return;
    try {
      await crmApi.addInteraction(passengerId, { kind, note });
      setNote("");
      refresh();
      toast.success("Logged");
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  /** Opens the real contact channel (phone dialer / mail client / WhatsApp
   * chat) AND silently records it on the passenger's timeline in the same
   * click: the "trail" that proves outreach actually happened. */
  const contact = async (channel: "call" | "email" | "whatsapp") => {
    const logPromise = crmApi.addInteraction(passengerId, {
      kind: channel,
      direction: "out",
      note: `${channel === "call" ? "Called" : channel === "email" ? "Emailed" : "Messaged on WhatsApp"} ${passenger?.name}`,
    }).then(refresh).catch(() => toast.error("Opened, but couldn't log it to the timeline"));

    if (channel === "call" && passenger?.phone) window.location.href = `tel:${passenger.phone}`;
    if (channel === "email" && passenger?.email) window.location.href = `mailto:${passenger.email}`;
    if (channel === "whatsapp" && passenger?.phone) {
      window.open(`https://wa.me/${passenger.phone.replace(/[^\d]/g, "")}`, "_blank");
    }
    await logPromise;
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/55" onClick={onClose}>
      <div
        className="flex h-full w-full max-w-[480px] flex-col overflow-y-auto border-l border-white/10 bg-[color:var(--sw-card)] p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div className="min-w-0">
            {passengerLoading ? (
              <div className="flex items-center gap-2 text-[color:var(--sw-muted)]">
                <Spinner size="sm" /> <span className="text-[13px]">Loading passenger…</span>
              </div>
            ) : (
              <>
                <h2 className="font-[family-name:var(--font-display)] text-[1.25rem] font-bold">{passenger?.name}</h2>
                <p className="mt-0.5 text-[13px] text-[color:var(--sw-muted)]">{passenger?.email || passenger?.phone || "No contact on file"}</p>
              </>
            )}
          </div>
          <button onClick={onClose} className="sw-btn-secondary shrink-0 p-2!"><X size={16} /></button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <span className="sw-badge">Stage: {passenger?.stage}</span>
          <span className="sw-badge capitalize">Loyalty: {passenger?.loyalty_tier}</span>
          {passenger?.preferred_route && <span className="sw-badge">{passenger.preferred_route}</span>}
        </div>

        {passenger?.ai_summary && (
          <div className="mt-3 flex items-start gap-2 rounded-lg bg-white/[0.03] px-3 py-2.5">
            <Sparkles size={13} className="mt-0.5 shrink-0 text-[color:var(--sw-red)]" />
            <p className="text-[12.5px] text-[color:var(--sw-muted)]">{passenger.ai_summary}</p>
          </div>
        )}

        {/* ---- direct contact, with trail ---- */}
        <div className="mt-5 grid grid-cols-3 gap-2">
          <button
            onClick={() => contact("call")}
            disabled={!passenger?.phone}
            className="flex flex-col items-center gap-1.5 rounded-xl border border-white/10 py-3 text-[12px] font-medium text-[color:var(--sw-muted)] hover:bg-white/[0.04] hover:text-[color:var(--sw-text)] disabled:cursor-not-allowed disabled:opacity-35"
          >
            <Phone size={16} /> Call
          </button>
          <button
            onClick={() => contact("whatsapp")}
            disabled={!passenger?.phone}
            className="flex flex-col items-center gap-1.5 rounded-xl border border-white/10 py-3 text-[12px] font-medium text-[color:var(--sw-muted)] hover:bg-white/[0.04] hover:text-[color:var(--sw-text)] disabled:cursor-not-allowed disabled:opacity-35"
          >
            <MessageCircle size={16} /> WhatsApp
          </button>
          <button
            onClick={() => contact("email")}
            disabled={!passenger?.email}
            className="flex flex-col items-center gap-1.5 rounded-xl border border-white/10 py-3 text-[12px] font-medium text-[color:var(--sw-muted)] hover:bg-white/[0.04] hover:text-[color:var(--sw-text)] disabled:cursor-not-allowed disabled:opacity-35"
          >
            <Mail size={16} /> Email
          </button>
        </div>
        <p className="mt-2 text-[11px] text-[color:var(--sw-muted)]">
          Each of these opens the real app and logs the touchpoint below automatically.
        </p>

        <h3 className="mt-7 flex items-center gap-1.5 text-[13px] font-semibold">
          <PlaneTakeoff size={14} /> Bookings
        </h3>
        <div className="mt-2.5 flex flex-col gap-2">
          {(passenger?.bookings || []).map((b: any) => (
            <div key={b.id} className="rounded-lg border border-white/10 px-3.5 py-2.5 text-[13px]">
              <strong>{b.origin} → {b.destination}</strong>
              <div className="text-[12px] text-[color:var(--sw-muted)]">{b.travel_date || "No date"} · {b.pax_count} pax · {b.status}</div>
            </div>
          ))}
          {!passenger?.bookings?.length && <p className="text-[13px] text-[color:var(--sw-muted)]">No bookings logged yet.</p>}
        </div>

        <h3 className="mt-7 text-[13px] font-semibold">Timeline</h3>
        <div className="mt-2.5 flex gap-2">
          <select className="sw-input w-auto!" value={kind} onChange={(e) => setKind(e.target.value)}>
            {["note", "call", "email", "whatsapp", "sms", "meeting", "social_reply"].map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
          <input className="sw-input" placeholder="Log a touchpoint…" value={note} onChange={(e) => setNote(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addNote()} />
          <button className="sw-btn-primary shrink-0" onClick={addNote}>Log</button>
        </div>

        <div className="mt-3 divide-y divide-white/[0.06]">
          {interactionsLoading && <SpinnerBlock label="Loading timeline…" minHeight={80} />}
          {!interactionsLoading && (interactions || []).map((i: any) => {
            const Icon = KIND_ICON[i.kind] || StickyNote;
            return (
              <div key={i.id} className="flex items-start gap-2.5 py-3 first:pt-0">
                <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-white/[0.06]">
                  <Icon size={12} className="text-[color:var(--sw-muted)]" />
                </span>
                <div className="min-w-0 flex-1 text-[13px]">
                  <span className="font-medium capitalize">{i.kind.replace("_", " ")}</span>{i.note ? `: ${i.note}` : ""}
                  <div className="text-[11px] text-[color:var(--sw-muted)]">
                    {formatDistanceToNow(new Date(i.occurred_at), { addSuffix: true })}
                  </div>
                </div>
              </div>
            );
          })}
          {!interactionsLoading && !interactions?.length && <p className="py-4 text-[13px] text-[color:var(--sw-muted)]">No touchpoints logged yet.</p>}
        </div>
      </div>
    </div>
  );
}
