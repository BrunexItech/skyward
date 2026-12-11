"use client";

import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FileSpreadsheet, UploadCloud, X } from "lucide-react";
import toast from "react-hot-toast";
import { crmApi } from "@/lib/api";

const TEMPLATE_CSV =
  "name,email,phone,preferred_route,loyalty_tier,stage,nationality,tags\n" +
  "Jane Mwangi,jane@example.com,+254712345678,Nairobi - Mombasa,silver,lead,Kenyan,corporate;frequent\n";

type ImportResult = {
  total_rows: number;
  created: number;
  skipped_duplicates: number;
  errors: { row: number; reason: string }[];
};

export function ImportPassengersDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);

  const importMutation = useMutation({
    mutationFn: () => crmApi.importPassengers(file as File),
    onSuccess: (data) => {
      setResult(data);
      qc.invalidateQueries({ queryKey: ["passengers"] });
      qc.invalidateQueries({ queryKey: ["crm-stats"] });
      toast.success(`Imported ${data.created} passenger${data.created === 1 ? "" : "s"}`);
    },
    onError: (err: any) => toast.error(err.message || "Import failed"),
  });

  const downloadTemplate = () => {
    const blob = new Blob([TEMPLATE_CSV], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "skyward-passengers-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const reset = () => {
    setFile(null);
    setResult(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-4 sm:p-8" onClick={onClose}>
      <div className="sw-card relative w-full max-w-lg p-6" onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} className="absolute right-4 top-4 text-[color:var(--sw-muted)] hover:text-white">
          <X size={16} />
        </button>

        <div className="flex items-center gap-2.5">
          <span className="sw-icon-chip size-9">
            <FileSpreadsheet size={16} />
          </span>
          <div>
            <h3 className="text-[0.95rem] font-semibold">Import passengers from CSV</h3>
            <p className="text-[12px] text-[color:var(--sw-muted)]">Bring in an existing list instead of adding people one at a time</p>
          </div>
        </div>

        <button onClick={downloadTemplate} className="mt-4 text-[12.5px] font-medium text-[color:var(--sw-red)] hover:underline">
          Download a CSV template
        </button>

        <p className="mt-2 text-[11.5px] text-[color:var(--sw-muted)]">
          Only a <strong>name</strong> column is required — email, phone, preferred_route, loyalty_tier, stage, nationality,
          passport_number, frequent_flyer_number, location, country, notes and tags (separated by <code>;</code>) are all
          optional. Header spelling is forgiving (e.g. "Phone Number" works). Rows matching an existing email or phone are
          skipped as duplicates.
        </p>

        <div className="mt-4">
          <input ref={fileInputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-white/15 py-5 text-[13px] font-medium text-[color:var(--sw-muted)] transition-colors hover:border-[color:var(--sw-red)]/40 hover:text-[color:var(--sw-text)]"
          >
            <UploadCloud size={16} /> {file ? file.name : "Choose a CSV file"}
          </button>
        </div>

        {result && (
          <div className="mt-4 rounded-lg border border-white/10 bg-white/[0.02] p-3 text-[12.5px]">
            <p>
              <strong>{result.created}</strong> created · <strong>{result.skipped_duplicates}</strong> duplicates skipped ·{" "}
              <strong>{result.errors.length}</strong> row error{result.errors.length === 1 ? "" : "s"} (of {result.total_rows} rows)
            </p>
            {result.errors.length > 0 && (
              <ul className="mt-2 max-h-28 space-y-0.5 overflow-y-auto text-[11.5px] text-[color:var(--sw-muted)]">
                {result.errors.map((e, i) => (
                  <li key={i}>Row {e.row}: {e.reason}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="mt-5 flex items-center gap-2">
          <button
            className="sw-btn-primary"
            onClick={() => importMutation.mutate()}
            disabled={!file || importMutation.isPending}
          >
            {importMutation.isPending ? "Importing…" : "Import"}
          </button>
          {(file || result) && (
            <button className="sw-btn-secondary" onClick={reset}>
              {result ? "Import another file" : "Clear"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
