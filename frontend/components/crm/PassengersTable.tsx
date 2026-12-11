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
      <div className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.02]">
        <SpinnerBlock label="Loading passengers…" />
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.02]">
      <div className="max-w-full overflow-x-auto">
        <table className="w-full min-w-[680px] border-collapse text-[12px]">
          <thead>
            <tr className="border-b border-white/10 text-left text-[9.5px] font-semibold uppercase tracking-[0.06em] text-[color:var(--sw-muted)]">
              <th className="px-3 py-2">Passenger</th>
              <th className="px-3 py-2">Contact</th>
              <th className="px-3 py-2">Preferred Route</th>
              <th className="px-3 py-2">Loyalty</th>
              <th className="px-3 py-2">Stage</th>
              <th className="px-3 py-2">Source</th>
            </tr>
          </thead>
          <tbody>
            {(data || []).map((p: any) => (
              <tr
                key={p.id}
                onClick={() => onSelect(p)}
                className="cursor-pointer border-b border-white/[0.05] transition-colors last:border-0 hover:bg-white/[0.035]"
              >
                <td className="px-3 py-2">
                  <div className="flex items-center gap-2">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[color:var(--sw-red)]/15 text-[10.5px] font-bold text-[color:var(--sw-red)]">
                      {p.name?.[0]?.toUpperCase() || "?"}
                    </span>
                    <span className="font-medium">{p.name}</span>
                  </div>
                </td>
                <td className="px-3 py-2 text-[color:var(--sw-muted)]">{p.email || p.phone || "Not provided"}</td>
                <td className="px-3 py-2">{p.preferred_route || "Not set"}</td>
                <td className="px-3 py-2 capitalize">{p.loyalty_tier}</td>
                <td className="px-3 py-2">
                  <span className="rounded-md border px-1.5 py-0.5 text-[10.5px] font-medium" style={{ color: STAGE_COLORS[p.stage], borderColor: `${STAGE_COLORS[p.stage]}40` }}>
                    {p.stage}
                  </span>
                </td>
                <td className="px-3 py-2 capitalize text-[color:var(--sw-muted)]">{p.source}</td>
              </tr>
            ))}
            {!data?.length && (
              <tr>
                <td colSpan={6} className="px-3 py-8 text-center text-[color:var(--sw-muted)]">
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
