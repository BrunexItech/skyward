"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { QrCode, CheckCircle2, LogOut, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";
import { messagingApi } from "@/lib/api";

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
          <button className="sw-btn-secondary flex items-center gap-2" onClick={() => disconnect.mutate()} disabled={disconnect.isPending}>
            <LogOut size={14} /> Disconnect
          </button>
        ) : status?.status === "qr" && status.qr ? (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-white/10 bg-white p-4">
            <img src={status.qr} alt="Scan with WhatsApp" className="size-48" />
            <p className="text-[12px] text-[color:var(--sw-ink)]">Open WhatsApp on the airline's phone, then Linked Devices &gt; Link a Device.</p>
          </div>
        ) : status?.status === "linking" || status?.status === "connecting" ? (
          <div className="flex items-center gap-2 text-[13px] text-[color:var(--sw-muted)]">
            <RefreshCw size={14} className="animate-spin" /> Linking, hold on...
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
