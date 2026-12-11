"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { OverviewKpis } from "@/components/dashboard/OverviewKpis";
import { PipelineChart } from "@/components/dashboard/PipelineChart";
import { RecentActivity } from "@/components/dashboard/RecentActivity";
import { SocialReachChart } from "@/components/dashboard/SocialReachChart";
import { UpcomingPosts } from "@/components/dashboard/UpcomingPosts";
import { AddPassengerDialog } from "@/components/crm/AddPassengerDialog";

export default function DashboardOverview() {
  const { user, has } = useAuth();
  const [addOpen, setAddOpen] = useState(false);
  const firstName = user?.name?.split(" ")[0];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-[1.5rem] font-bold">
            {firstName ? `Welcome back, ${firstName}` : "Dashboard"}
          </h1>
          <p className="mt-1 text-[13px] text-[color:var(--sw-muted)]">
            Here's how Skyward's passenger pipeline looks today.
          </p>
        </div>
        <button onClick={() => setAddOpen(true)} className="sw-btn-primary flex items-center gap-2">
          <Plus size={15} /> Add Passenger
        </button>
      </div>

      <OverviewKpis />

      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <PipelineChart />
        </div>
        <div className="lg:col-span-3">
          <RecentActivity />
        </div>
      </div>

      {has("social:read") && (
        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
          <SocialReachChart />
          <UpcomingPosts />
        </div>
      )}

      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[12.5px] text-[color:var(--sw-muted)]">
          Looking for passenger records or the leads coming in from social?
        </p>
        <Link href="/dashboard/crm" className="sw-btn-secondary">
          Open the CRM
        </Link>
      </div>

      <AddPassengerDialog open={addOpen} onClose={() => setAddOpen(false)} />
    </div>
  );
}
