"use client";

import { useQuery } from "@tanstack/react-query";
import { crmApi, type CustomerFilters } from "@/lib/api";
import { SpinnerBlock } from "@/components/ui/Spinner";

const STAGE_COLORS: Record<string, string> = {
  lead: "var(--sw-muted)", inquiry: "#38bdf8", quoted: "#facc15",
  booked: "#4ade80", flown: "#4ade80", repeat: "#a78bfa", lapsed: "var(--sw-red)",
};

export function PassengersTable({
  filters,
  onChange,
  onSelect,
}: {
  filters: CustomerFilters;
  onChange: (p: Partial<CustomerFilters>) => void;
  onSelect: (p: any) => void;
}) {
  const { data, isLoading } = useQuery({ queryKey: ["passengers", filters], queryFn: () => crmApi.listPassengers(filters) });

  if (isLoading) {
    return (
      <div className="sw-card overflow-hidden">
        <SpinnerBlock label="Loading passengers…" />
      </div>
    );
  }

  return (
    <div className="sw-card overflow-hidden">
      <div className="max-w-full overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-[13.5px]">
          <thead>
            <tr className="border-b border-white/10 text-left text-[12px] uppercase tracking-wide text-[color:var(--sw-muted)]">
              <th className="px-5 py-3.5 font-medium">Passenger</th>
              <th className="px-5 py-3.5 font-medium">Contact</th>
              <th className="px-5 py-3.5 font-medium">Preferred Route</th>
              <th className="px-5 py-3.5 font-medium">Loyalty</th>
              <th className="px-5 py-3.5 font-medium">Stage</th>
              <th className="px-5 py-3.5 font-medium">Source</th>
            </tr>
          </thead>
          <tbody>
            {(data || []).map((p: any) => (
              <tr
                key={p.id}
                onClick={() => onSelect(p)}
                className="cursor-pointer border-b border-white/[0.05] transition-colors last:border-0 hover:bg-white/[0.035]"
              >
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[color:var(--sw-red)]/15 text-[12px] font-bold text-[color:var(--sw-red)]">
                      {p.name?.[0]?.toUpperCase() || "?"}
                    </span>
                    <span className="font-semibold">{p.name}</span>
                  </div>
                </td>
                <td className="px-5 py-3.5 text-[color:var(--sw-muted)]">{p.email || p.phone || "Not provided"}</td>
                <td className="px-5 py-3.5">{p.preferred_route || "Not set"}</td>
                <td className="px-5 py-3.5 capitalize">{p.loyalty_tier}</td>
                <td className="px-5 py-3.5">
                  <span className="sw-badge" style={{ color: STAGE_COLORS[p.stage] }}>{p.stage}</span>
                </td>
                <td className="px-5 py-3.5 capitalize text-[color:var(--sw-muted)]">{p.source}</td>
              </tr>
            ))}
            {!data?.length && (
              <tr>
                <td colSpan={6} className="px-5 py-10 text-center text-[color:var(--sw-muted)]">
                  No passengers match yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
