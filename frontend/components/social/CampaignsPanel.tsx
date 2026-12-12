"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Facebook, Instagram, Linkedin, Megaphone, MessageCircle, Music2, Pause, Play, Plus, Target, X, Youtube } from "lucide-react";
import toast from "react-hot-toast";
import { socialApi } from "@/lib/api";
import { Spinner } from "@/components/ui/Spinner";

const PLATFORM_META: Record<string, { label: string; icon: any; bg: string }> = {
  facebook: { label: "Facebook", icon: Facebook, bg: "#1877F2" },
  instagram: { label: "Instagram", icon: Instagram, bg: "linear-gradient(135deg,#f58529,#dd2a7b,#8134af)" },
  x: { label: "X", icon: null, bg: "#000000" },
  tiktok: { label: "TikTok", icon: Music2, bg: "#000000" },
  linkedin: { label: "LinkedIn", icon: Linkedin, bg: "#0A66C2" },
  youtube: { label: "YouTube", icon: Youtube, bg: "#FF0000" },
  whatsapp: { label: "WhatsApp", icon: MessageCircle, bg: "#25D366" },
};

const OBJECTIVES = ["awareness", "engagement", "conversions", "traffic"];
const GOAL_METRICS = ["reach", "engagement", "posts", "followers"];

function PlatformDot({ platform }: { platform: string }) {
  const meta = PLATFORM_META[platform];
  const Icon = meta?.icon;
  return (
    <span className="flex size-5 items-center justify-center rounded-full" style={{ background: meta?.bg || "var(--sw-muted)" }}>
      {Icon ? <Icon size={10} color="#fff" /> : <span className="text-[8px] font-bold text-white">X</span>}
    </span>
  );
}

function NewCampaignModal({ platforms, onClose }: { platforms: string[]; onClose: () => void }) {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [objective, setObjective] = useState("awareness");
  const [channels, setChannels] = useState<string[]>([]);
  const [areaInput, setAreaInput] = useState("");
  const [targetAreas, setTargetAreas] = useState<string[]>([]);
  const [brief, setBrief] = useState("");
  const [budget, setBudget] = useState("0");
  const [goalMetric, setGoalMetric] = useState("reach");
  const [target, setTarget] = useState("100000");

  const toggleChannel = (p: string) => setChannels((cur) => (cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p]));
  const addArea = () => {
    const v = areaInput.trim();
    if (!v || targetAreas.includes(v)) return;
    setTargetAreas((cur) => [...cur, v]);
    setAreaInput("");
  };

  const create = useMutation({
    mutationFn: () =>
      socialApi.createCampaign({
        name, objective, channels, target_areas: targetAreas, brief: brief || undefined,
        budget: Number(budget) || 0, goal_metric: goalMetric, target: Number(target) || undefined,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["social-campaigns"] });
      toast.success("Campaign created");
      onClose();
    },
    onError: (e: any) => toast.error(e.message || "Could not create campaign"),
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-white/10 bg-[color:var(--sw-navy)] p-5" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-[0.95rem] font-semibold">New campaign</h3>
            <p className="mt-0.5 text-[12px] text-[color:var(--sw-muted)]">Group posts under a goal and track results in one place.</p>
          </div>
          <button onClick={onClose} className="text-[color:var(--sw-muted)] hover:text-[color:var(--sw-text)]"><X size={18} /></button>
        </div>

        <div className="mt-4 grid gap-3.5">
          <div>
            <label className="sw-label">Name</label>
            <input className="sw-input" placeholder="Spring Launch" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="sw-label">Objective</label>
            <select className="sw-input" value={objective} onChange={(e) => setObjective(e.target.value)}>
              {OBJECTIVES.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>
          <div>
            <label className="sw-label">Channels</label>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {(platforms.length ? platforms : Object.keys(PLATFORM_META)).map((p) => {
                const meta = PLATFORM_META[p];
                const active = channels.includes(p);
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => toggleChannel(p)}
                    className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] font-medium capitalize transition-colors ${
                      active ? "border-[color:var(--sw-red)]/40 bg-[color:var(--sw-red)]/15 text-[color:var(--sw-red)]" : "border-white/10 text-[color:var(--sw-muted)]"
                    }`}
                  >
                    <PlatformDot platform={p} /> {meta?.label || p}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <label className="sw-label">Target areas (optional)</label>
            <div className="flex gap-1.5">
              <input
                className="sw-input flex-1"
                placeholder="Mombasa"
                value={areaInput}
                onChange={(e) => setAreaInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addArea())}
              />
              <button type="button" className="sw-btn-secondary px-2.5!" onClick={addArea}>Add</button>
            </div>
            {targetAreas.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {targetAreas.map((a) => (
                  <span key={a} className="flex items-center gap-1 rounded-full border border-white/10 px-2 py-0.5 text-[11px] text-[color:var(--sw-muted)]">
                    {a}
                    <button onClick={() => setTargetAreas((cur) => cur.filter((x) => x !== a))}><X size={10} /></button>
                  </span>
                ))}
              </div>
            )}
            <p className="mt-1 text-[11px] text-[color:var(--sw-muted)]">Ties this campaign to the areas it's aimed at for reference.</p>
          </div>
          <div>
            <label className="sw-label">Brief</label>
            <textarea className="sw-input min-h-[70px]" placeholder="What's this campaign about?" value={brief} onChange={(e) => setBrief(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div>
              <label className="sw-label">Budget</label>
              <input className="sw-input" type="number" min={0} value={budget} onChange={(e) => setBudget(e.target.value)} />
            </div>
            <div>
              <label className="sw-label">Goal metric</label>
              <select className="sw-input" value={goalMetric} onChange={(e) => setGoalMetric(e.target.value)}>
                {GOAL_METRICS.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div>
              <label className="sw-label">Target</label>
              <input className="sw-input" type="number" min={0} value={target} onChange={(e) => setTarget(e.target.value)} />
            </div>
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button className="sw-btn-secondary" onClick={onClose}>Cancel</button>
          <button className="sw-btn-primary" disabled={!name.trim() || create.isPending} onClick={() => create.mutate()}>
            {create.isPending ? "Creating..." : "Create"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function CampaignsPanel() {
  const qc = useQueryClient();
  const { data: campaigns, isLoading } = useQuery({ queryKey: ["social-campaigns"], queryFn: socialApi.listCampaigns });
  const { data: connections } = useQuery({ queryKey: ["social-connections"], queryFn: socialApi.listConnections });
  const connectedPlatforms = Array.from(new Set((connections || []).filter((c: any) => c.status === "connected").map((c: any) => c.platform))) as string[];
  const [modalOpen, setModalOpen] = useState(false);

  const toggleStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => socialApi.updateCampaign(id, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["social-campaigns"] }),
    onError: (e: any) => toast.error(e.message || "Could not update campaign"),
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <p className="text-[12.5px] text-[color:var(--sw-muted)]">
          Group related posts under a shared goal — awareness, engagement, conversions or traffic.
        </p>
        <button className="sw-btn-primary flex items-center gap-1.5 px-3! py-1.5!" onClick={() => setModalOpen(true)}>
          <Plus size={14} /> New campaign
        </button>
      </div>

      {isLoading && <div className="flex justify-center py-8"><Spinner size="sm" /></div>}
      {!isLoading && !campaigns?.length && (
        <div className="sw-card p-8 text-center">
          <Megaphone size={24} className="mx-auto text-[color:var(--sw-muted)]" />
          <p className="mt-2 text-[13px] font-medium">No campaigns yet</p>
          <p className="mt-1 text-[12px] text-[color:var(--sw-muted)]">Create one to group posts under a goal and track progress.</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {campaigns?.map((c: any) => {
          const progress = c.goal_metric === "posts" && c.target ? Math.min(100, Math.round((c.posts_count / c.target) * 100)) : null;
          return (
            <div key={c.id} className="sw-card p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="text-[13.5px] font-semibold">{c.name}</h4>
                  <span className="mt-1 inline-block rounded-full bg-white/10 px-2 py-0.5 text-[10.5px] font-medium capitalize text-[color:var(--sw-muted)]">
                    {c.objective}
                  </span>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-[10.5px] font-medium capitalize ${
                  c.status === "active" ? "bg-emerald-500/15 text-emerald-400" : c.status === "paused" ? "bg-amber-500/15 text-amber-400" : "bg-white/10 text-[color:var(--sw-muted)]"
                }`}>
                  {c.status}
                </span>
              </div>

              {c.channels?.length > 0 && (
                <div className="mt-2.5 flex gap-1.5">
                  {c.channels.map((p: string) => <PlatformDot key={p} platform={p} />)}
                </div>
              )}

              {c.brief && <p className="mt-2.5 line-clamp-2 text-[12px] text-[color:var(--sw-muted)]">{c.brief}</p>}

              <div className="mt-3 flex items-center gap-1.5 text-[11.5px] text-[color:var(--sw-muted)]">
                <Target size={12} /> Goal: {c.target ? c.target.toLocaleString() : "—"} {c.goal_metric}
              </div>
              {progress !== null && (
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-[color:var(--sw-red)]" style={{ width: `${progress}%` }} />
                </div>
              )}

              <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3">
                <span className="text-[11.5px] text-[color:var(--sw-muted)]">{c.posts_count} post{c.posts_count === 1 ? "" : "s"} linked</span>
                {c.status !== "completed" && (
                  <button
                    className="flex items-center gap-1 text-[11.5px] font-medium text-[color:var(--sw-muted)] hover:text-[color:var(--sw-text)]"
                    onClick={() => toggleStatus.mutate({ id: c.id, status: c.status === "active" ? "paused" : "active" })}
                  >
                    {c.status === "active" ? <><Pause size={12} /> Pause</> : <><Play size={12} /> Resume</>}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {modalOpen && <NewCampaignModal platforms={connectedPlatforms} onClose={() => setModalOpen(false)} />}
    </div>
  );
}
