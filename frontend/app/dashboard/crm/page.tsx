"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Contact, Users, Radar } from "lucide-react";
import { CrmStats } from "@/components/crm/CrmStats";
import { CrmPipeline } from "@/components/crm/CrmPipeline";
import { CrmToolbar } from "@/components/crm/CrmToolbar";
import { PassengersTable } from "@/components/crm/PassengersTable";
import { AddPassengerDialog } from "@/components/crm/AddPassengerDialog";
import { ImportPassengersDialog } from "@/components/crm/ImportPassengersDialog";
import { PassengerDrawer } from "@/components/crm/PassengerDrawer";
import { SocialLeadsPanel } from "@/components/crm/SocialLeadsPanel";
import { crmApi, type CustomerFilters } from "@/lib/api";

type Tab = "passengers" | "social";

export default function CrmPage() {
  return (
    <Suspense fallback={null}>
      <CrmPageInner />
    </Suspense>
  );
}

function CrmPageInner() {
  const deepLinkId = useSearchParams().get("passenger");
  const [tab, setTab] = useState<Tab>("passengers");
  const [filters, setFilters] = useState<CustomerFilters>({ limit: 25, offset: 0 });
  const [addOpen, setAddOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(deepLinkId);
  const { data: summary } = useQuery({ queryKey: ["social-leads-summary"], queryFn: crmApi.socialLeadsSummary });

  useEffect(() => {
    if (deepLinkId) {
      setTab("passengers");
      setSelectedId(deepLinkId);
    }
  }, [deepLinkId]);

  const patch = (p: Partial<CustomerFilters>) => setFilters((f) => ({ ...f, ...p }));

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-[1.5rem] font-bold">
          <Contact size={20} className="text-[color:var(--sw-red)]" /> CRM
        </h1>
        <p className="mt-1 text-[13px] text-[color:var(--sw-muted)]">
          Passengers, bookings, and the leads coming in from Skyward's social pages.
        </p>
      </div>

      <div className="flex w-fit gap-1 rounded-xl border border-white/10 p-1">
        <button
          onClick={() => setTab("passengers")}
          className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[13px] font-medium transition-colors ${
            tab === "passengers" ? "bg-white/[0.07] text-[color:var(--sw-text)]" : "text-[color:var(--sw-muted)] hover:text-[color:var(--sw-text)]"
          }`}
        >
          <Users size={14} /> Passengers
        </button>
        <button
          onClick={() => setTab("social")}
          className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[13px] font-medium transition-colors ${
            tab === "social" ? "bg-white/[0.07] text-[color:var(--sw-text)]" : "text-[color:var(--sw-muted)] hover:text-[color:var(--sw-text)]"
          }`}
        >
          <Radar size={14} /> Social Leads
          {!!summary?.new && (
            <span className="flex min-w-[18px] items-center justify-center rounded-full bg-[color:var(--sw-red)] px-1 text-[10px] font-bold text-white">
              {summary.new}
            </span>
          )}
        </button>
      </div>

      {tab === "passengers" ? (
        <>
          <CrmStats />
          <CrmPipeline active={filters.stage} onPick={(stage) => patch({ stage, offset: 0 })} />
          <CrmToolbar filters={filters} onChange={patch} onAdd={() => setAddOpen(true)} onImport={() => setImportOpen(true)} />
          <PassengersTable filters={filters} onChange={patch} onSelect={(p) => setSelectedId(p.id)} />
          <AddPassengerDialog open={addOpen} onClose={() => setAddOpen(false)} />
          <ImportPassengersDialog open={importOpen} onClose={() => setImportOpen(false)} />
          <PassengerDrawer passengerId={selectedId} onClose={() => setSelectedId(null)} />
        </>
      ) : (
        <SocialLeadsPanel />
      )}
    </div>
  );
}
