"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import { QrCode, CheckCircle2, LogOut, Smartphone } from "lucide-react";
import toast from "react-hot-toast";
import { messagingApi } from "@/lib/api";
import { Spinner } from "@/components/ui/Spinner";

export function WhatsAppConnect() {
  const qc = useQueryClient();
  const [polling, setPolling] = useState(false);

  const { data: status, isLoading } = useQuery({
    queryKey: ["wa-status"],
    queryFn: messagingApi.waStatus,
    refetchInterval: polling ? 2500 : 15000,
  });

  useEffect(() => {
    setPolling(status?.status === "qr" || status?.status === "linking" || status?.status === "connecting");
  }, [status?.status]);

  const connect = useMutation({
    mutationFn: messagingApi.waConnect,
    onSuccess: () => {
      setPolling(true);
      qc.invalidateQueries({ queryKey: ["wa-status"] });
    },
    onError: (e: any) => toast.error(e.message || "Could not start a WhatsApp connection"),
  });

  const disconnect = useMutation({
    mutationFn: messagingApi.waDisconnect,
    onSuccess: () => {
      toast.success("WhatsApp disconnected");
      qc.invalidateQueries({ queryKey: ["wa-status"] });
      // The backend wipes cached conversation history on disconnect too —
      // drop it from the client cache now instead of waiting on the next poll.
      qc.invalidateQueries({ queryKey: ["wa-inbox"] });
    },
    onError: (e: any) => toast.error(e.message || "Failed to disconnect"),
  });

  const connected = status?.status === "connected";

  return (
    <div className="sw-card p-5">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-[0.95rem] font-semibold">
          <QrCode size={16} className="text-[color:var(--sw-red)]" /> WhatsApp connection
        </h3>
        {connected ? (
          <span className="sw-badge flex items-center gap-1">
            <CheckCircle2 size={12} className="text-emerald-400" /> {status?.phone || "Connected"}
          </span>
        ) : (
          <span className="sw-badge capitalize">{isLoading ? "Checking..." : status?.status || "Disconnected"}</span>
        )}
      </div>

      <p className="mt-1 text-[12.5px] text-[color:var(--sw-muted)]">
        Self-hosted WhatsApp session for bulk sends and replies. Used automatically when the official WhatsApp
        Cloud API isn't configured in Settings.
      </p>

      <div className="mt-4">
        {connected ? (
          <div className="flex items-center justify-between rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span className="flex size-7 items-center justify-center rounded-full bg-emerald-500/15">
                <CheckCircle2 size={14} className="text-emerald-400" />
              </span>
              <div>
                <div className="text-[13px] font-medium text-emerald-300">Connected</div>
                <div className="text-[12px] text-[color:var(--sw-muted)]">{status?.phone}</div>
              </div>
            </div>
            <button className="flex items-center gap-1.5 text-[12px] font-medium text-[color:var(--sw-muted)] hover:text-[color:var(--sw-red)]" onClick={() => disconnect.mutate()} disabled={disconnect.isPending}>
              <LogOut size={13} /> Disconnect
            </button>
          </div>
        ) : status?.status === "qr" && status.qr ? (
          <div className="flex flex-col items-center gap-5 rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.04] to-transparent p-6 sm:flex-row sm:items-start sm:gap-6">
            <div className="relative shrink-0">
              <div className="relative rounded-2xl bg-white p-4 shadow-[0_8px_30px_-8px_rgba(0,0,0,0.5)]">
                <img src={status.qr} alt="Scan with WhatsApp" className="size-44 rounded-lg" />
                <span className="absolute left-1/2 top-1/2 flex size-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[color:var(--sw-navy)] shadow-md">
                  <Image src="/brand/icon-512.png" alt="" width={20} height={20} className="rounded-sm object-contain" />
                </span>
              </div>
              <div className="mt-3 flex items-center justify-center gap-1.5 text-[11.5px] font-medium text-[color:var(--sw-red)]">
                <span className="relative flex size-1.5">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-[color:var(--sw-red)] opacity-75" />
                  <span className="relative inline-flex size-1.5 rounded-full bg-[color:var(--sw-red)]" />
                </span>
                Waiting for scan
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-[color:var(--sw-text)]">Link the airline's WhatsApp number</p>
              <ol className="mt-2.5 flex flex-col gap-2 text-[12.5px] text-[color:var(--sw-muted)]">
                {[
                  "Open WhatsApp on the airline's phone",
                  "Tap Settings, then Linked Devices",
                  "Tap \"Link a Device\" and scan this code",
                ].map((step, i) => (
                  <li key={step} className="flex items-start gap-2">
                    <span className="mt-0.5 flex size-4.5 shrink-0 items-center justify-center rounded-full bg-[color:var(--sw-red)]/15 text-[10px] font-bold text-[color:var(--sw-red)]">
                      {i + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
              <p className="mt-3 flex items-center gap-1.5 text-[11px] text-[color:var(--sw-muted)]/80">
                <Smartphone size={12} /> This code refreshes automatically — no need to reload.
              </p>
            </div>
          </div>
        ) : status?.status === "linking" || status?.status === "connecting" ? (
          <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3.5 text-[13px] text-[color:var(--sw-muted)]">
            <Spinner size="sm" /> Linking, hold on...
          </div>
        ) : (
          <button className="sw-btn-primary flex items-center gap-2" onClick={() => connect.mutate()} disabled={connect.isPending}>
            <QrCode size={14} /> {connect.isPending ? "Starting..." : "Connect WhatsApp"}
          </button>
        )}
      </div>
    </div>
  );
}
